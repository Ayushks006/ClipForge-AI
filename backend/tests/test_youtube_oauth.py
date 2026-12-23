import time
import json
import pytest
import pytest_asyncio
import httpx
from unittest.mock import patch, AsyncMock, MagicMock
from cryptography.fernet import Fernet

from app.main import app
from app.core.config import settings
from app.core.encryption import encrypt_token, decrypt_token, _get_fernet_instance
from app.core.security import AuthenticatedUser, get_current_user
from app.services.youtube_oauth_service import (
    generate_oauth_state,
    validate_oauth_state,
    get_authorization_url,
    process_oauth_callback,
    refresh_user_youtube_token,
    reset_consumed_nonces_for_testing,
)

# ---------------------------------------------------------
# Test Client Fixture (Asynchronous httpx ASGITransport)
# ---------------------------------------------------------
@pytest_asyncio.fixture
async def async_client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac

@pytest.fixture(autouse=True)
def clean_nonce_cache(monkeypatch):
    """Reset the replay nonce cache and ensure valid Fernet key is set for tests."""
    reset_consumed_nonces_for_testing()
    valid_test_key = "mSwNlW7pbH9nBDYxSiNquA5LSzLiLkdk4ZkyCx3ZIF8="
    monkeypatch.setattr(settings, "TOKEN_ENCRYPTION_KEY", valid_test_key)

# ---------------------------------------------------------
# 1. Token Encryption & Decryption Tests
# ---------------------------------------------------------
def test_token_encryption_roundtrip():
    """Verify that a plaintext OAuth refresh token encrypts and decrypts accurately."""
    sample_token = "1//04example_google_refresh_token_xyz_1234567890"
    encrypted = encrypt_token(sample_token)

    assert encrypted != sample_token
    assert isinstance(encrypted, str)

    decrypted = decrypt_token(encrypted)
    assert decrypted == sample_token

def test_token_encryption_rejects_empty():
    """Verify that attempting to encrypt empty tokens raises a ValueError."""
    with pytest.raises(ValueError, match="Cannot encrypt an empty token"):
        encrypt_token("")

def test_token_decryption_rejects_tampered_cipher():
    """Verify that corrupt or invalid cipher text fails safely without exposing keys."""
    with pytest.raises(ValueError, match="Failed to decrypt token"):
        decrypt_token("corrupted_invalid_cipher_text_value")

def test_encryption_fails_safely_when_key_is_missing(monkeypatch):
    """Verify that encryption strictly fails and does not use any fallback when key is missing."""
    monkeypatch.setattr(settings, "TOKEN_ENCRYPTION_KEY", "")
    with pytest.raises(ValueError, match="TOKEN_ENCRYPTION_KEY is not configured"):
        encrypt_token("sample_refresh_token")

def test_decryption_fails_safely_when_key_is_missing(monkeypatch):
    """Verify that decryption strictly fails when key is missing."""
    monkeypatch.setattr(settings, "TOKEN_ENCRYPTION_KEY", "")
    with pytest.raises(ValueError, match="TOKEN_ENCRYPTION_KEY is not configured"):
        decrypt_token("sample_ciphertext")

def test_encryption_fails_safely_when_key_is_malformed(monkeypatch):
    """Verify that encryption strictly fails when key format is invalid."""
    monkeypatch.setattr(settings, "TOKEN_ENCRYPTION_KEY", "not-a-valid-fernet-key")
    with pytest.raises(ValueError, match="TOKEN_ENCRYPTION_KEY is malformed"):
        encrypt_token("sample_refresh_token")

# ---------------------------------------------------------
# 2. OAuth State Generation & Replay Protection Tests
# ---------------------------------------------------------
def test_oauth_state_generation_and_validation():
    """Verify that valid state tokens correctly extract the authenticated user UID."""
    test_uid = "usr_firebase_test_101"
    state = generate_oauth_state(test_uid)

    extracted_uid = validate_oauth_state(state)
    assert extracted_uid == test_uid

def test_oauth_state_replay_rejection():
    """
    CRITICAL SECURITY CHECK:
    Verify that an OAuth state token can only be consumed once.
    Replaying the exact same state token must be rejected.
    """
    test_uid = "usr_firebase_test_replay"
    state = generate_oauth_state(test_uid)

    # First consumption must succeed
    first_uid = validate_oauth_state(state)
    assert first_uid == test_uid

    # Second consumption of the exact same state token must fail with replay detection
    with pytest.raises(ValueError, match="already been consumed"):
        validate_oauth_state(state)

def test_oauth_state_expired_rejection(monkeypatch):
    """Verify that state tokens older than the max age (15 mins) are rejected."""
    test_uid = "usr_expired_test"
    # Create payload timestamped 16 minutes (960 seconds) ago
    expired_payload = {
        "uid": test_uid,
        "nonce": "test_expired_nonce",
        "ts": int(time.time()) - 960,
    }
    expired_state = encrypt_token(json.dumps(expired_payload))

    with pytest.raises(ValueError, match="OAuth state has expired"):
        validate_oauth_state(expired_state, max_age_seconds=900)

def test_oauth_state_tampered_rejection():
    """Verify that tampered state strings are rejected."""
    with pytest.raises(ValueError, match="Invalid or tampered OAuth state"):
        validate_oauth_state("tampered.state.token")

def test_get_authorization_url_structure(monkeypatch):
    """Verify Google consent URL structure and parameters."""
    monkeypatch.setattr(settings, "YOUTUBE_CLIENT_ID", "clipforge_test_client_id.apps.googleusercontent.com")
    monkeypatch.setattr(settings, "YOUTUBE_REDIRECT_URI", "http://localhost:8000/api/v1/auth/youtube/callback")

    url = get_authorization_url("usr_test_auth_url")
    assert "https://accounts.google.com/o/oauth2/v2/auth?" in url
    assert "client_id=clipforge_test_client_id.apps.googleusercontent.com" in url
    assert "access_type=offline" in url
    assert "prompt=consent" in url
    assert "youtube.upload" in url
    assert "youtube.readonly" in url
    assert "state=" in url

# ---------------------------------------------------------
# 3. Authentication & Protected Endpoints Tests
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_auth_youtube_url_unauthenticated(async_client):
    """Verify that requesting YouTube auth URL without Firebase token returns 401."""
    resp = await async_client.get("/api/v1/auth/youtube/url")
    assert resp.status_code == 401

@pytest.mark.asyncio
async def test_disconnect_unauthenticated(async_client):
    """Verify that disconnecting without Firebase token returns 401."""
    resp = await async_client.delete("/api/v1/auth/youtube")
    assert resp.status_code == 401

@pytest.mark.asyncio
async def test_refresh_unauthenticated(async_client):
    """Verify that refreshing without Firebase token returns 401."""
    resp = await async_client.post("/api/v1/auth/youtube/refresh")
    assert resp.status_code == 401

@pytest.mark.asyncio
async def test_auth_youtube_url_authenticated(async_client, monkeypatch):
    """Verify that authenticated user receives a valid consent URL."""
    monkeypatch.setattr(settings, "YOUTUBE_CLIENT_ID", "clipforge_test_client_id.apps.googleusercontent.com")

    # Override get_current_user dependency with authenticated test user
    mock_user = AuthenticatedUser(uid="usr_test_verified_uid", email="test@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: mock_user

    try:
        resp = await async_client.get("/api/v1/auth/youtube/url")
        assert resp.status_code == 200
        data = resp.json()
        assert "auth_url" in data
        assert data["uid"] == "usr_test_verified_uid"
        assert data["status"] == "ready"
    finally:
        app.dependency_overrides.clear()

# ---------------------------------------------------------
# 4. OAuth Callback & External Mocks Tests
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_oauth_callback_google_error_redirect(async_client, monkeypatch):
    """Verify that denied consent redirects to frontend with error query parameter."""
    monkeypatch.setattr(settings, "FRONTEND_ACCOUNTS_URL", "http://localhost:5173/accounts")

    resp = await async_client.get("/api/v1/auth/youtube/callback?error=access_denied", follow_redirects=False)
    assert resp.status_code == 302
    redirect_target = resp.headers["location"]
    assert "http://localhost:5173/accounts?youtube_error=access_denied" in redirect_target

@pytest.mark.asyncio
async def test_oauth_callback_missing_params_redirect(async_client, monkeypatch):
    """Verify that callback without code or state redirects with error."""
    monkeypatch.setattr(settings, "FRONTEND_ACCOUNTS_URL", "http://localhost:5173/accounts")

    resp = await async_client.get("/api/v1/auth/youtube/callback", follow_redirects=False)
    assert resp.status_code == 302
    assert "youtube_error=" in resp.headers["location"]

@pytest.mark.asyncio
async def test_process_oauth_callback_success_mocked(monkeypatch):
    """
    Verify complete callback lifecycle with mocked Google token & channel APIs:
    - Code is exchanged for tokens.
    - Refresh token is encrypted and stored in youtubeSecrets/{uid}.
    - Channel metadata is fetched and saved to socialAccounts/{uid}_youtube.
    """
    test_uid = "usr_mock_callback_uid"
    state = generate_oauth_state(test_uid)

    mock_token_data = {
        "access_token": "ya29.mock_access_token_abc123",
        "refresh_token": "1//04mock_refresh_token_xyz987",
        "expires_in": 3600,
    }

    mock_channel_data = {
        "channel_id": "UC_MOCK_CHANNEL_123",
        "channel_name": "ClipForge Official Studio",
        "custom_url": "@clipforge_official",
        "avatar_url": "https://example.com/channel_avatar.jpg",
        "subscriber_count": 15400,
    }

    with patch("app.services.youtube_oauth_service.exchange_code_for_tokens", new_callable=AsyncMock) as mock_exchange, \
         patch("app.services.youtube_oauth_service.fetch_channel_metadata", new_callable=AsyncMock) as mock_channel, \
         patch("app.services.youtube_oauth_service.save_youtube_secret", new_callable=AsyncMock) as mock_save_sec, \
         patch("app.services.youtube_oauth_service.save_youtube_public_metadata", new_callable=AsyncMock) as mock_save_meta:

        mock_exchange.return_value = mock_token_data
        mock_channel.return_value = mock_channel_data

        returned_uid, ch_info = await process_oauth_callback("mock_auth_code_123", state)

        assert returned_uid == test_uid
        assert ch_info["channel_name"] == "ClipForge Official Studio"
        assert ch_info["subscriber_count"] == 15400

        # Verify refresh token was encrypted before saving
        mock_save_sec.assert_called_once()
        saved_uid, enc_token = mock_save_sec.call_args[0]
        assert saved_uid == test_uid
        # Verify the saved token is encrypted and decryptable
        assert decrypt_token(enc_token) == "1//04mock_refresh_token_xyz987"

        # Verify public metadata was saved
        mock_save_meta.assert_called_once()
        assert mock_save_meta.call_args[1]["channel_id"] == "UC_MOCK_CHANNEL_123"

@pytest.mark.asyncio
async def test_refresh_user_youtube_token_invalid_grant(monkeypatch):
    """Verify that when Google returns invalid_grant (revocation), account is safely marked disconnected."""
    test_uid = "usr_revoked_test"
    enc_token = encrypt_token("sample_revoked_refresh_token")

    with patch("app.services.youtube_oauth_service.get_youtube_secret", new_callable=AsyncMock) as mock_get_sec, \
         patch("app.services.youtube_oauth_service.mark_youtube_disconnected", new_callable=AsyncMock) as mock_mark_disc, \
         patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:

        mock_get_sec.return_value = enc_token

        # Mock Google token endpoint returning 400 invalid_grant
        mock_response = MagicMock()
        mock_response.status_code = 400
        mock_response.headers = {"content-type": "application/json"}
        mock_response.json.return_value = {
            "error": "invalid_grant",
            "error_description": "Token has been expired or revoked."
        }
        mock_post.return_value = mock_response

        with pytest.raises(ValueError, match="authorization has expired or was revoked"):
            await refresh_user_youtube_token(test_uid)

        # Verify account was marked disconnected
        mock_mark_disc.assert_called_once_with(test_uid)

@pytest.mark.asyncio
async def test_callback_aborts_and_never_stores_token_when_encryption_key_missing(monkeypatch):
    """
    SECURITY REQUIREMENT:
    Verify that if TOKEN_ENCRYPTION_KEY is missing, callback processing strictly aborts.
    No unencrypted or plaintext token must ever be saved to Firestore.
    """
    test_uid = "usr_key_missing_test"
    # State generated with a valid key initially
    state = generate_oauth_state(test_uid)

    mock_token_data = {
        "access_token": "ya29.mock_access_token_123",
        "refresh_token": "1//04mock_sensitive_refresh_token_xyz",
        "expires_in": 3600,
    }

    # Now simulate TOKEN_ENCRYPTION_KEY is missing during storage
    monkeypatch.setattr(settings, "TOKEN_ENCRYPTION_KEY", "")

    with patch("app.services.youtube_oauth_service.validate_oauth_state", return_value=test_uid), \
         patch("app.services.youtube_oauth_service.exchange_code_for_tokens", new_callable=AsyncMock) as mock_exchange, \
         patch("app.services.youtube_oauth_service.save_youtube_secret", new_callable=AsyncMock) as mock_save_sec:

        mock_exchange.return_value = mock_token_data

        with pytest.raises(ValueError, match="TOKEN_ENCRYPTION_KEY is not configured"):
            await process_oauth_callback("mock_auth_code_123", state)

        # Confirm save_youtube_secret was NEVER called with plaintext or fallback tokens
        mock_save_sec.assert_not_called()
