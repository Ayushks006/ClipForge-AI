import logging
import httpx
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from app.core.config import settings

logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer(auto_error=False)

# Optional Firebase Admin SDK initialization
_firebase_admin_initialized = False

def init_firebase_admin():
    global _firebase_admin_initialized
    if _firebase_admin_initialized:
        return
    try:
        import firebase_admin
        from firebase_admin import credentials

        if not firebase_admin._apps:
            if settings.FIREBASE_CREDENTIALS_PATH:
                cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
                firebase_admin.initialize_app(cred, {"projectId": settings.FIREBASE_PROJECT_ID})
            else:
                firebase_admin.initialize_app(options={"projectId": settings.FIREBASE_PROJECT_ID})
            logger.info("[Security] Firebase Admin SDK initialized successfully.")
        _firebase_admin_initialized = True
    except Exception as e:
        logger.warning(f"[Security] Firebase Admin SDK initialization fallback: {e}")

class AuthenticatedUser(BaseModel):
    uid: str
    email: Optional[str] = None
    name: Optional[str] = None

async def verify_firebase_id_token(token: str) -> AuthenticatedUser:
    """
    Verify Firebase ID Token using Firebase Admin SDK with fallback to Google Tokeninfo endpoint.
    Extracts authenticated user UID reliably without trusting frontend input.
    """
    # 1. Attempt verification with Firebase Admin SDK if available
    init_firebase_admin()
    try:
        import firebase_admin
        from firebase_admin import auth

        decoded_token = auth.verify_id_token(token, check_revoked=False)
        uid = decoded_token.get("uid") or decoded_token.get("sub")
        if not uid:
            raise ValueError("Token does not contain a valid user ID (uid).")
        return AuthenticatedUser(
            uid=uid,
            email=decoded_token.get("email"),
            name=decoded_token.get("name"),
        )
    except Exception as admin_err:
        logger.debug(f"[Security] Admin SDK verify notice: {admin_err}. Trying Google Tokeninfo...")

    # 2. Resilient fallback: Verify directly against Google's public OAuth/Tokeninfo endpoint
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": token},
            )
            if resp.status_code == 200:
                data = resp.json()
                # Verify audience corresponds to Firebase project
                aud = data.get("aud")
                if aud and aud != settings.FIREBASE_PROJECT_ID:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Token audience does not match project.",
                    )
                uid = data.get("user_id") or data.get("sub")
                if uid:
                    return AuthenticatedUser(
                        uid=uid,
                        email=data.get("email"),
                        name=data.get("name"),
                    )
    except HTTPException:
        raise
    except Exception as http_err:
        logger.error(f"[Security] Token validation failed: {http_err}")

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired Firebase ID token. Please re-authenticate.",
        headers={"WWW-Authenticate": "Bearer"},
    )

async def get_current_user(
    auth_header: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> AuthenticatedUser:
    """FastAPI dependency to extract and verify the authenticated Firebase user."""
    if not auth_header or not auth_header.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header with Firebase Bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return await verify_firebase_id_token(auth_header.credentials)
