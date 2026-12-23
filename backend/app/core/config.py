import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "ClipForge AI Backend"
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # CORS Origins for frontend
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]
    # Configurable Frontend URL (Dynamic port & host support for local development)
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")
    FRONTEND_ACCOUNTS_URL: str = os.getenv(
        "FRONTEND_ACCOUNTS_URL", f"{os.getenv('FRONTEND_URL', 'http://localhost:5173').rstrip('/')}/accounts"
    )
    
    # Firebase Configuration
    FIREBASE_PROJECT_ID: str = "clipforge-ai-b0215"
    FIREBASE_CREDENTIALS_PATH: str = ""
    
    # Token Encryption (Fernet authenticated encryption for refresh tokens)
    TOKEN_ENCRYPTION_KEY: str = os.getenv("TOKEN_ENCRYPTION_KEY", "")
    
    # YouTube OAuth 2.0 Credentials (dedicated ClipForge YouTube Integration client)
    YOUTUBE_CLIENT_ID: str = os.getenv("YOUTUBE_CLIENT_ID", "")
    YOUTUBE_CLIENT_SECRET: str = os.getenv("YOUTUBE_CLIENT_SECRET", "")
    YOUTUBE_REDIRECT_URI: str = os.getenv(
        "YOUTUBE_REDIRECT_URI", "http://localhost:8000/api/v1/auth/youtube/callback"
    )
    
    # Google Cloud Storage
    GCS_BUCKET_NAME: str = "clipforge-media-dev"
    
    # Google Gemini API
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = "gemini-2.0-flash"

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "allow"

settings = Settings()
