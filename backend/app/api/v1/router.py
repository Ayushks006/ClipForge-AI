from fastapi import APIRouter
from app.api.v1.endpoints import videos, clips, brand, youtube_auth

api_router = APIRouter()

api_router.include_router(videos.router)
api_router.include_router(clips.router)
api_router.include_router(brand.router)
api_router.include_router(youtube_auth.router)
