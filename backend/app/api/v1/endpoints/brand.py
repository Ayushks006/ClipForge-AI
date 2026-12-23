from fastapi import APIRouter
from app.schemas.common import StandardResponse
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/brand", tags=["Brand Kit"])

class BrandKitUpdate(BaseModel):
    brand_name: Optional[str] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None
    font_family: Optional[str] = None
    custom_vocabulary: Optional[List[str]] = None
    brand_voice_tone: Optional[str] = None

@router.get("/", response_model=StandardResponse)
async def get_brand_kit():
    """Retrieve creator brand memory settings."""
    return StandardResponse(
        message="Retrieved brand kit",
        data={
            "brand_name": "TechFrontiers Media",
            "primary_color": "#3B82F6",
            "secondary_color": "#8B5CF6",
            "font_family": "Montserrat",
            "custom_vocabulary": ["ClipForge", "LLMs", "FastAPI"],
            "brand_voice_tone": "authoritative",
        }
    )

@router.put("/", response_model=StandardResponse)
async def update_brand_kit(payload: BrandKitUpdate):
    """Update creator brand identity and vocabulary dictionary."""
    return StandardResponse(
        message="Brand kit updated successfully",
        data=payload.dict(exclude_unset=True)
    )
