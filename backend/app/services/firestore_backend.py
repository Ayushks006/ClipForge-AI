import logging
import httpx
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from app.core.config import settings
from app.core.security import init_firebase_admin

logger = logging.getLogger(__name__)

def _get_firestore_client():
    init_firebase_admin()
    try:
        from firebase_admin import firestore
        return firestore.client()
    except Exception as e:
        logger.debug(f"[FirestoreBackend] Admin SDK client not ready: {e}")
        return None

async def save_youtube_secret(uid: str, encrypted_refresh_token: str, id_token: Optional[str] = None):
    """
    Save encrypted refresh token to youtubeSecrets/{uid}.
    Client-side Firestore rules explicitly deny read/write to this collection.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    data = {
        "userId": uid,
        "encryptedRefreshToken": encrypted_refresh_token,
        "encryptionVersion": "v1",
        "updatedAt": now_iso,
    }

    # 1. Admin SDK
    db = _get_firestore_client()
    if db:
        try:
            db.collection("youtubeSecrets").document(uid).set(data, merge=True)
            logger.info(f"[FirestoreBackend] Saved youtubeSecrets for uid={uid} via Admin SDK.")
            return
        except Exception as e:
            logger.warning(f"[FirestoreBackend] Admin SDK write failed: {e}. Trying REST API...")

    # 2. REST API fallback
    headers = {"Content-Type": "application/json"}
    if id_token:
        headers["Authorization"] = f"Bearer {id_token}"

    doc_url = (
        f"https://firestore.googleapis.com/v1/projects/{settings.FIREBASE_PROJECT_ID}/databases/(default)"
        f"/documents/youtubeSecrets/{uid}"
    )
    fields_payload = {
        "fields": {
            "userId": {"stringValue": uid},
            "encryptedRefreshToken": {"stringValue": encrypted_refresh_token},
            "encryptionVersion": {"stringValue": "v1"},
            "updatedAt": {"stringValue": now_iso},
        }
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.patch(doc_url, json=fields_payload, headers=headers)
        if resp.status_code not in (200, 201):
            logger.error(f"[FirestoreBackend] Failed to write youtubeSecrets via REST: {resp.text}")

async def get_youtube_secret(uid: str, id_token: Optional[str] = None) -> Optional[str]:
    """Retrieve the encrypted refresh token from youtubeSecrets/{uid}."""
    db = _get_firestore_client()
    if db:
        try:
            doc_snap = db.collection("youtubeSecrets").document(uid).get()
            if doc_snap.exists:
                return doc_snap.to_dict().get("encryptedRefreshToken")
        except Exception as e:
            logger.warning(f"[FirestoreBackend] Admin SDK read failed: {e}")

    headers = {}
    if id_token:
        headers["Authorization"] = f"Bearer {id_token}"
    doc_url = (
        f"https://firestore.googleapis.com/v1/projects/{settings.FIREBASE_PROJECT_ID}/databases/(default)"
        f"/documents/youtubeSecrets/{uid}"
    )
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(doc_url, headers=headers)
        if resp.status_code == 200:
            doc_json = resp.json()
            fields = doc_json.get("fields", {})
            return fields.get("encryptedRefreshToken", {}).get("stringValue")
    return None

async def delete_youtube_secret(uid: str, id_token: Optional[str] = None):
    """Delete youtubeSecrets/{uid} when user disconnects."""
    db = _get_firestore_client()
    if db:
        try:
            db.collection("youtubeSecrets").document(uid).delete()
            return
        except Exception as e:
            logger.warning(f"[FirestoreBackend] Admin SDK delete failed: {e}")

    headers = {}
    if id_token:
        headers["Authorization"] = f"Bearer {id_token}"
    doc_url = (
        f"https://firestore.googleapis.com/v1/projects/{settings.FIREBASE_PROJECT_ID}/databases/(default)"
        f"/documents/youtubeSecrets/{uid}"
    )
    async with httpx.AsyncClient(timeout=10.0) as client:
        await client.delete(doc_url, headers=headers)

async def save_youtube_public_metadata(
    uid: str,
    channel_id: str,
    channel_name: str,
    custom_url: str,
    avatar_url: str,
    subscriber_count: int,
    token_expiry_ms: int,
    id_token: Optional[str] = None,
):
    """
    Save genuine verified channel info to socialAccounts/{uid}_youtube.
    This document is readable by the authenticated user in the frontend.
    """
    account_id = f"{uid}_youtube"
    now_iso = datetime.now(timezone.utc).isoformat()
    data = {
        "accountId": account_id,
        "userId": uid,
        "platform": "youtube",
        "accountName": channel_name,
        "channelName": channel_name,
        "username": custom_url or f"@{channel_name.lower().replace(' ', '')}",
        "profileImage": avatar_url,
        "channelAvatar": avatar_url,
        "channelId": channel_id,
        "connectionStatus": "connected",
        "connectedAt": now_iso,
        "tokenExpiry": token_expiry_ms,
        "followersCount": subscriber_count,
        "subscriberCount": subscriber_count,
        "autoPublishEnabled": True,
        "permissions": ["youtube.upload", "youtube.readonly"],
        "errorMessage": None,
    }

    db = _get_firestore_client()
    if db:
        try:
            db.collection("socialAccounts").document(account_id).set(data, merge=True)
            logger.info(f"[FirestoreBackend] Saved public socialAccounts for uid={uid} via Admin SDK.")
            return
        except Exception as e:
            logger.warning(f"[FirestoreBackend] Admin SDK write to socialAccounts failed: {e}")

    # REST API fallback
    headers = {"Content-Type": "application/json"}
    if id_token:
        headers["Authorization"] = f"Bearer {id_token}"
    doc_url = (
        f"https://firestore.googleapis.com/v1/projects/{settings.FIREBASE_PROJECT_ID}/databases/(default)"
        f"/documents/socialAccounts/{account_id}"
    )
    fields = {
        "accountId": {"stringValue": account_id},
        "userId": {"stringValue": uid},
        "platform": {"stringValue": "youtube"},
        "accountName": {"stringValue": channel_name},
        "channelName": {"stringValue": channel_name},
        "username": {"stringValue": custom_url or f"@{channel_name.lower().replace(' ', '')}"},
        "profileImage": {"stringValue": avatar_url},
        "channelAvatar": {"stringValue": avatar_url},
        "channelId": {"stringValue": channel_id},
        "connectionStatus": {"stringValue": "connected"},
        "connectedAt": {"stringValue": now_iso},
        "tokenExpiry": {"integerValue": str(token_expiry_ms)},
        "followersCount": {"integerValue": str(subscriber_count)},
        "subscriberCount": {"integerValue": str(subscriber_count)},
        "autoPublishEnabled": {"booleanValue": True},
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        await client.patch(doc_url, json={"fields": fields}, headers=headers)

async def mark_youtube_disconnected(uid: str, id_token: Optional[str] = None):
    """Mark socialAccounts/{uid}_youtube as disconnected."""
    account_id = f"{uid}_youtube"
    data = {
        "accountId": account_id,
        "userId": uid,
        "platform": "youtube",
        "connectionStatus": "disconnected",
        "connectedAt": None,
        "tokenExpiry": None,
        "errorMessage": None,
    }
    db = _get_firestore_client()
    if db:
        try:
            db.collection("socialAccounts").document(account_id).set(data, merge=True)
            return
        except Exception as e:
            logger.warning(f"[FirestoreBackend] Disconnect write failed: {e}")

    headers = {"Content-Type": "application/json"}
    if id_token:
        headers["Authorization"] = f"Bearer {id_token}"
    doc_url = (
        f"https://firestore.googleapis.com/v1/projects/{settings.FIREBASE_PROJECT_ID}/databases/(default)"
        f"/documents/socialAccounts/{account_id}"
    )
    fields = {
        "accountId": {"stringValue": account_id},
        "userId": {"stringValue": uid},
        "platform": {"stringValue": "youtube"},
        "connectionStatus": {"stringValue": "disconnected"},
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        await client.patch(doc_url, json={"fields": fields}, headers=headers)
