import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.schemas.common import HealthCheck
from app.api.v1.router import api_router
from app.services.video_processor import MEDIA_DIR

settings.validate_production_settings()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Autonomous AI Video Production and Distribution Platform API",
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API v1 router
app.include_router(api_router, prefix="/api/v1")

# Mount local media directory for video uploads & rendered clips
app.mount("/media", StaticFiles(directory=MEDIA_DIR), name="media")

@app.get("/health", response_model=HealthCheck, tags=["Health"])
async def health_check():
    """Service health and runtime configuration inspection."""
    return HealthCheck(
        status="healthy",
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        gemini_configured=bool(settings.GEMINI_API_KEY),
    )

@app.get("/", tags=["Root"])
async def root():
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs": "/docs",
        "status": "operational",
    }
