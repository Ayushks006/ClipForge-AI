import logging
from urllib.parse import quote_plus
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from app.core.config import settings
from app.core.security import get_current_user, AuthenticatedUser
from app.services.youtube_oauth_service import (
    get_authorization_url,
    process_oauth_callback,
    refresh_user_youtube_token,
)
from app.services.firestore_backend import (
    delete_youtube_secret,
    mark_youtube_disconnected,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth/youtube", tags=["YouTube OAuth"])

@router.get("/url")
async def get_youtube_auth_url(user: AuthenticatedUser = Depends(get_current_user)):
    """
    Generate official Google OAuth 2.0 authorization URL bound to the authenticated user's Firebase UID.
    Requires Authorization: Bearer <firebase_id_token>.
    """
    try:
        auth_url = get_authorization_url(user.uid)
        return {
            "auth_url": auth_url,
            "uid": user.uid,
            "status": "ready",
        }
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

@router.get("/callback")
async def youtube_oauth_callback(
    code: str = Query(None),
    state: str = Query(None),
    error: str = Query(None),
):
    """
    OAuth 2.0 redirect callback endpoint invoked by Google.
    Exchanges code for access & refresh tokens, encrypts refresh token,
    verifies channel info, and redirects back to the frontend accounts page.
    """
    frontend_base = settings.FRONTEND_ACCOUNTS_URL.rstrip("/")

    if error:
        logger.warning(f"[YouTubeOAuth] Consent denied or error returned by Google: {error}")
        return RedirectResponse(
            url=f"{frontend_base}?youtube_error={quote_plus(error)}",
            status_code=status.HTTP_302_FOUND,
        )

    if not code or not state:
        logger.error("[YouTubeOAuth] Callback received without code or state parameter.")
        return RedirectResponse(
            url=f"{frontend_base}?youtube_error={quote_plus('Missing authorization code or state parameter.')}",
            status_code=status.HTTP_302_FOUND,
        )

    try:
        uid, channel_info = await process_oauth_callback(code, state)
        logger.info(f"[YouTubeOAuth] Channel '{channel_info.get('channel_name')}' connected for uid={uid}")
        return RedirectResponse(
            url=f"{frontend_base}?youtube_connected=true&channel={quote_plus(channel_info.get('channel_name', 'YouTube'))}",
            status_code=status.HTTP_302_FOUND,
        )
    except Exception as e:
        logger.error(f"[YouTubeOAuth] Callback processing failed: {e}")
        err_msg = str(e) or "Failed to complete YouTube authorization."
        return RedirectResponse(
            url=f"{frontend_base}?youtube_error={quote_plus(err_msg)}",
            status_code=status.HTTP_302_FOUND,
        )

@router.post("/refresh")
async def refresh_youtube_token(user: AuthenticatedUser = Depends(get_current_user)):
    """
    Explicitly test / refresh YouTube access token using stored encrypted refresh token.
    Never exposes raw tokens in the response.
    """
    try:
        await refresh_user_youtube_token(user.uid)
        return {
            "status": "success",
            "message": "YouTube access token successfully refreshed on backend.",
        }
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

@router.delete("")
async def disconnect_youtube_channel(user: AuthenticatedUser = Depends(get_current_user)):
    """
    Disconnect YouTube integration for authenticated user.
    Purges encrypted refresh token and updates Firestore status to disconnected.
    """
    try:
        await delete_youtube_secret(user.uid)
        await mark_youtube_disconnected(user.uid)
        return {
            "status": "disconnected",
            "message": "YouTube channel integration successfully disconnected.",
        }
    except Exception as e:
        logger.error(f"[YouTubeOAuth] Error disconnecting channel for uid={user.uid}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to disconnect YouTube channel.",
        )
