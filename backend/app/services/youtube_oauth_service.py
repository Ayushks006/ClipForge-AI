import time
import json
import secrets
import logging
import threading
import httpx
from urllib.parse import urlencode
from typing import Dict, Any, Tuple, Optional
from app.core.config import settings
from app.core.encryption import encrypt_token, decrypt_token
from app.services.firestore_backend import (
    save_youtube_secret,
    get_youtube_secret,
    save_youtube_public_metadata,
    mark_youtube_disconnected,
)

logger = logging.getLogger(__name__)

GOOGLE_AUTH_BASE = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
YOUTUBE_CHANNELS_URL = "https://www.googleapis.com/youtube/v3/channels"

YOUTUBE_SCOPES = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/youtube.upload",
]

# Thread-safe in-memory registry of consumed nonces mapping nonce -> expiration_timestamp
# Provides genuine single-use replay protection for OAuth state.
# Limitation: In-memory registry is process-bound. In multi-instance / clustered production,
# a shared distributed store (such as Redis or atomic Firestore document write) must be used.
_consumed_nonces: Dict[str, int] = {}
_nonces_lock = threading.Lock()

def _prune_expired_nonces(current_time: int) -> None:
    """Internal helper to remove expired nonces and prevent unbounded memory growth."""
    expired_keys = [k for k, exp in _consumed_nonces.items() if exp < current_time]
    for k in expired_keys:
        del _consumed_nonces[k]

def reset_consumed_nonces_for_testing() -> None:
    """Helper method for unit tests to reset the replay registry between test runs."""
    with _nonces_lock:
        _consumed_nonces.clear()

def generate_oauth_state(uid: str) -> str:
    """
    Generate a cryptographically tamper-proof OAuth state token bound to the authenticated UID.
    Uses Fernet encryption so it cannot be forged or tampered with.
    """
    payload = {
        "uid": uid,
        "nonce": secrets.token_hex(16),
        "ts": int(time.time()),
    }
    raw_json = json.dumps(payload)
    return encrypt_token(raw_json)

def validate_oauth_state(state: str, max_age_seconds: int = 900) -> str:
    """
    Validate state token:
    1. Authenticate & decrypt via Fernet (rejects tampering/forgery).
    2. Check expiration (rejects tokens older than max_age_seconds, default 15 mins).
    3. Atomically check and consume nonce (rejects replay attacks).
    Returns the authenticated user's Firebase UID.
    """
    try:
        decrypted_json = decrypt_token(state)
        payload = json.loads(decrypted_json)
    except Exception as e:
        logger.warning(f"[YouTubeOAuth] State validation decryption/decoding failed: {e}")
        raise ValueError("Invalid or tampered OAuth state.")

    try:
        uid = payload.get("uid")
        ts = payload.get("ts", 0)
        nonce = payload.get("nonce")

        if not uid:
            raise ValueError("State payload is missing user ID.")

        if not nonce:
            raise ValueError("State payload is missing cryptographic nonce.")

        now = int(time.time())
        if now - ts > max_age_seconds:
            raise ValueError("OAuth state has expired. Please initiate authorization again.")

        if ts > now + 60:
            raise ValueError("OAuth state timestamp is in the future.")

        # Atomic check-and-consume nonce to prevent replay attacks
        with _nonces_lock:
            _prune_expired_nonces(now)
            if nonce in _consumed_nonces:
                logger.warning(f"[YouTubeOAuth] Replay attack detected for nonce={nonce} and uid={uid}")
                raise ValueError("OAuth state token has already been consumed (replay attack detected).")
            # Register nonce as consumed until the state's natural expiry time
            _consumed_nonces[nonce] = ts + max_age_seconds

        return uid
    except ValueError:
        raise
    except Exception as e:
        logger.error(f"[YouTubeOAuth] State validation failed: {e}")
        raise ValueError("Invalid or tampered OAuth state.")

def get_authorization_url(uid: str) -> str:
    """Build the official Google OAuth consent URL requesting offline YouTube rights."""
    if not settings.YOUTUBE_CLIENT_ID:
        raise ValueError("YOUTUBE_CLIENT_ID is not configured in backend environment.")

    state = generate_oauth_state(uid)
    params = {
        "client_id": settings.YOUTUBE_CLIENT_ID.strip(),
        "redirect_uri": settings.YOUTUBE_REDIRECT_URI.strip(),
        "response_type": "code",
        "scope": " ".join(YOUTUBE_SCOPES),
        "access_type": "offline",
        "prompt": "consent",  # Ensures Google returns a refresh_token
        "state": state,
        "include_granted_scopes": "true",
    }
    return f"{GOOGLE_AUTH_BASE}?{urlencode(params)}"

async def exchange_code_for_tokens(code: str) -> Dict[str, Any]:
    """Exchange authorization code with Google's token endpoint."""
    if not settings.YOUTUBE_CLIENT_ID or not settings.YOUTUBE_CLIENT_SECRET:
        raise ValueError("YouTube OAuth Client ID or Client Secret missing in backend configuration.")

    data = {
        "client_id": settings.YOUTUBE_CLIENT_ID.strip(),
        "client_secret": settings.YOUTUBE_CLIENT_SECRET.strip(),
        "code": code,
        "grant_type": "authorization_code",
        "redirect_uri": settings.YOUTUBE_REDIRECT_URI.strip(),
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(GOOGLE_TOKEN_URL, data=data)
        if resp.status_code != 200:
            error_data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            err_desc = error_data.get("error_description") or resp.text
            logger.error(f"[YouTubeOAuth] Token exchange failed ({resp.status_code}): {err_desc}")
            raise ValueError(f"Google token exchange failed: {err_desc}")
        return resp.json()

async def fetch_channel_metadata(access_token: str) -> Dict[str, Any]:
    """Retrieve verified YouTube channel information using the YouTube Data API v3."""
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Accept": "application/json",
    }
    params = {
        "part": "snippet,statistics",
        "mine": "true",
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(YOUTUBE_CHANNELS_URL, headers=headers, params=params)
        if resp.status_code != 200:
            logger.error(f"[YouTubeOAuth] channels.list failed: {resp.text}")
            raise ValueError(f"Failed to fetch YouTube channel details: status {resp.status_code}")

        data = resp.json()
        items = data.get("items", [])
        if not items:
            raise ValueError("No YouTube channel found for this Google account. Please create a channel on YouTube first.")

        channel = items[0]
        snippet = channel.get("snippet", {})
        statistics = channel.get("statistics", {})

        thumbnails = snippet.get("thumbnails", {})
        avatar = (
            thumbnails.get("high", {}).get("url")
            or thumbnails.get("medium", {}).get("url")
            or thumbnails.get("default", {}).get("url")
            or ""
        )

        return {
            "channel_id": channel.get("id"),
            "channel_name": snippet.get("title", "YouTube Channel"),
            "custom_url": snippet.get("customUrl") or f"@{snippet.get('title', '').replace(' ', '').lower()}",
            "avatar_url": avatar,
            "subscriber_count": int(statistics.get("subscriberCount", 0)),
        }

async def process_oauth_callback(code: str, state: str) -> Tuple[str, Dict[str, Any]]:
    """
    Complete callback processing:
    1. Validate state & extract bound UID
    2. Exchange code for access & refresh tokens
    3. Encrypt & store refresh token in youtubeSecrets/{uid}
    4. Fetch channel details & store in socialAccounts/{uid}_youtube
    """
    uid = validate_oauth_state(state)
    token_data = await exchange_code_for_tokens(code)

    access_token = token_data.get("access_token")
    refresh_token = token_data.get("refresh_token")
    expires_in = token_data.get("expires_in", 3600)
    token_expiry_ms = int(time.time() * 1000) + (expires_in * 1000)

    if not access_token:
        raise ValueError("Google did not return an access token.")

    # 1. Encrypt and save refresh token if returned
    if refresh_token:
        encrypted_rt = encrypt_token(refresh_token)
        await save_youtube_secret(uid, encrypted_rt)
        logger.info(f"[YouTubeOAuth] Successfully encrypted and saved refresh token for uid={uid}")
    else:
        # If user previously consented, Google might not resend refresh_token without prompt=consent
        existing_rt = await get_youtube_secret(uid)
        if not existing_rt:
            logger.warning(f"[YouTubeOAuth] No refresh token returned and none existing for uid={uid}")

    # 2. Fetch genuine channel info from YouTube API v3
    channel_info = await fetch_channel_metadata(access_token)

    # 3. Save public channel metadata to socialAccounts/{uid}_youtube
    await save_youtube_public_metadata(
        uid=uid,
        channel_id=channel_info["channel_id"],
        channel_name=channel_info["channel_name"],
        custom_url=channel_info["custom_url"],
        avatar_url=channel_info["avatar_url"],
        subscriber_count=channel_info["subscriber_count"],
        token_expiry_ms=token_expiry_ms,
    )

    return uid, channel_info

async def refresh_user_youtube_token(uid: str) -> str:
    """
    Fetch encrypted refresh token, decrypt on backend, request fresh access token from Google,
    and return the plaintext access token for background operations.
    """
    encrypted_rt = await get_youtube_secret(uid)
    if not encrypted_rt:
        raise ValueError("No refresh token found for this user. Re-authorization required.")

    refresh_token = decrypt_token(encrypted_rt)

    data = {
        "client_id": settings.YOUTUBE_CLIENT_ID.strip(),
        "client_secret": settings.YOUTUBE_CLIENT_SECRET.strip(),
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(GOOGLE_TOKEN_URL, data=data)
        if resp.status_code != 200:
            error_json = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            if error_json.get("error") == "invalid_grant":
                logger.warning(f"[YouTubeOAuth] Refresh token revoked for uid={uid}.")
                await mark_youtube_disconnected(uid)
                raise ValueError("YouTube authorization has expired or was revoked. Please reconnect your channel.")
            raise ValueError(f"Failed to refresh YouTube token: {resp.text}")

        token_res = resp.json()
        new_access_token = token_res.get("access_token")

        # If Google issued a replacement refresh token, re-encrypt and update
        if token_res.get("refresh_token"):
            new_enc = encrypt_token(token_res["refresh_token"])
            await save_youtube_secret(uid, new_enc)

        return new_access_token
