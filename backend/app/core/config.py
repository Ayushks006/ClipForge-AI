import json
from typing import List
from urllib.parse import urlparse

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="allow",
    )

    PROJECT_NAME: str = "ClipForge AI Backend"
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Accepts either a JSON list or a comma-separated list in the environment:
    # CORS_ORIGINS=https://clipforge.pages.dev,https://example.com
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]
    FRONTEND_URL: str = "http://localhost:5173"
    FRONTEND_ACCOUNTS_URL: str = "http://localhost:5173/accounts"
    # Public HTTPS origin of this API, used when generating media URLs.
    PUBLIC_BASE_URL: str = "http://localhost:8000"

    # Optional explicit FFmpeg executable. Empty means use system FFmpeg.
    FFMPEG_PATH: str = ""

    # Firebase Configuration
    FIREBASE_PROJECT_ID: str = "clipforge-ai-b0215"
    FIREBASE_CREDENTIALS_PATH: str = ""

    # Token Encryption (Fernet authenticated encryption for refresh tokens)
    TOKEN_ENCRYPTION_KEY: str = ""

    # YouTube OAuth 2.0 Credentials
    YOUTUBE_CLIENT_ID: str = ""
    YOUTUBE_CLIENT_SECRET: str = ""
    YOUTUBE_REDIRECT_URI: str = (
        "http://localhost:8000/api/v1/auth/youtube/callback"
    )

    # Google Cloud Storage (reserved for the object-storage migration)
    GCS_BUCKET_NAME: str = "clipforge-media-dev"

    # Google Gemini API. Keep this configurable because model availability
    # and free-tier limits change; verify the model in Google AI Studio.
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.8-flash"

    # Local Whisper transcription (faster-whisper, no API cost).
    # "tiny"/"base" suit a free-tier VM; larger models need more RAM/time.
    WHISPER_MODEL: str = "base"
    WHISPER_DEVICE: str = "cpu"
    WHISPER_COMPUTE_TYPE: str = "int8"
    WHISPER_LANGUAGE: str = ""

    # Clip selection bounds for the free beta.
    CLIP_COUNT: int = 3
    CLIP_MIN_SECONDS: float = 15.0
    CLIP_MAX_SECONDS: float = 60.0
    DEFAULT_SUBTITLE_PRESET: str = "sub_hormozi"

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value):
        if isinstance(value, str):
            value = value.strip()
            if not value:
                return []
            if value.startswith("["):
                return json.loads(value)
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"production", "prod"}

    def validate_production_settings(self) -> None:
        """Fail fast instead of starting a public deployment half-configured."""
        if not self.is_production:
            return

        errors = []

        def require_https(name: str, value: str) -> None:
            parsed = urlparse(value or "")
            if parsed.scheme != "https" or not parsed.netloc:
                errors.append(f"{name} must be a public https:// URL")

        if self.DEBUG:
            errors.append("DEBUG must be false in production")
        if not self.FIREBASE_PROJECT_ID.strip():
            errors.append("FIREBASE_PROJECT_ID is required")
        if not self.TOKEN_ENCRYPTION_KEY.strip():
            errors.append("TOKEN_ENCRYPTION_KEY is required")
        if not self.CORS_ORIGINS:
            errors.append("CORS_ORIGINS must contain the deployed frontend origin")
        if any("localhost" in origin or "127.0.0.1" in origin for origin in self.CORS_ORIGINS):
            errors.append("CORS_ORIGINS must not contain localhost in production")

        require_https("FRONTEND_URL", self.FRONTEND_URL)
        require_https("FRONTEND_ACCOUNTS_URL", self.FRONTEND_ACCOUNTS_URL)
        require_https("PUBLIC_BASE_URL", self.PUBLIC_BASE_URL)

        # YouTube connection is part of the public beta, so its OAuth client
        # must be configured before the API is exposed.
        if not self.YOUTUBE_CLIENT_ID.strip():
            errors.append("YOUTUBE_CLIENT_ID is required")
        if not self.YOUTUBE_CLIENT_SECRET.strip():
            errors.append("YOUTUBE_CLIENT_SECRET is required")
        require_https("YOUTUBE_REDIRECT_URI", self.YOUTUBE_REDIRECT_URI)

        if errors:
            raise RuntimeError(
                "Invalid production configuration: " + "; ".join(errors)
            )


settings = Settings()
