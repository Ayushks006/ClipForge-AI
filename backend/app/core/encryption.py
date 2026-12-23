import logging
from cryptography.fernet import Fernet, InvalidToken
from app.core.config import settings

logger = logging.getLogger(__name__)

def _get_fernet_instance() -> Fernet:
    """
    Returns a configured Fernet encryption instance.
    Strictly requires a valid TOKEN_ENCRYPTION_KEY from the backend environment configuration.
    Raises ValueError if missing or invalid.
    Strictly avoids any deterministic, hardcoded, or fallback encryption keys.
    """
    key_str = (settings.TOKEN_ENCRYPTION_KEY or "").strip()
    if not key_str:
        logger.error("[Encryption] TOKEN_ENCRYPTION_KEY is not configured in backend environment.")
        raise ValueError(
            "TOKEN_ENCRYPTION_KEY is not configured. A valid 32-byte url-safe base64 Fernet key is required."
        )

    try:
        key_bytes = key_str.encode("utf-8") if isinstance(key_str, str) else key_str
        return Fernet(key_bytes)
    except Exception as e:
        logger.error(f"[Encryption] TOKEN_ENCRYPTION_KEY is invalid: {type(e).__name__}")
        raise ValueError(
            "TOKEN_ENCRYPTION_KEY is malformed. Must be a valid 32-byte url-safe base64-encoded Fernet key."
        )

def encrypt_token(plain_token: str) -> str:
    """
    Encrypt a plaintext OAuth refresh token using Fernet authenticated cryptography
    (128-bit AES in CBC mode with PKCS7 padding and HMAC-SHA256 authentication).
    Requires a valid configured key. Never logs or leaks the plaintext token.
    """
    if not plain_token:
        raise ValueError("Cannot encrypt an empty token.")
    fernet = _get_fernet_instance()
    encrypted_bytes = fernet.encrypt(plain_token.encode("utf-8"))
    return encrypted_bytes.decode("utf-8")

def decrypt_token(cipher_text: str) -> str:
    """
    Decrypt a Fernet-encrypted refresh token back to plaintext.
    Handles invalid tokens safely without exposing internal key or cipher material.
    """
    if not cipher_text:
        raise ValueError("Cannot decrypt empty cipher text.")
    fernet = _get_fernet_instance()
    try:
        decrypted_bytes = fernet.decrypt(cipher_text.encode("utf-8"))
        return decrypted_bytes.decode("utf-8")
    except InvalidToken:
        logger.error("[Encryption] Failed to decrypt token: Invalid token or mismatching key.")
        raise ValueError("Failed to decrypt token: encryption key mismatch or corrupted cipher text.")
