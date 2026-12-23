from pydantic import BaseModel
from typing import Optional, Any, List

class HealthCheck(BaseModel):
    status: str = "healthy"
    version: str
    environment: str
    gemini_configured: bool

class StandardResponse(BaseModel):
    success: bool = True
    message: str
    data: Optional[Any] = None

class VideoImportRequest(BaseModel):
    source_url: Optional[str] = None
    title: Optional[str] = None
    aspect_ratio: str = "9:16"
    target_duration: str = "30-60"
    subtitle_preset: str = "sub_hormozi"
    target_language: str = "en"
