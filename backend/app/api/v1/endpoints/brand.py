from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.common import StandardResponse
from app.services.firestore_backend import _get_firestore_client

router = APIRouter(prefix="/brand", tags=["Brand Kit"])


class BrandKitUpdate(BaseModel):
    brand_name: Optional[str] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None
    font_family: Optional[str] = None
    custom_vocabulary: Optional[List[str]] = None
    brand_voice_tone: Optional[str] = None


# The frontend stores brand settings with camelCase field names. The API
# exposes snake_case, so translate in both directions and keep one document.
_FIELD_MAP = {
    "brand_name": "brandName",
    "primary_color": "primaryColor",
    "secondary_color": "secondaryColor",
    "font_family": "fontFamily",
    "custom_vocabulary": "customVocabulary",
    "brand_voice_tone": "brandVoiceTone",
}

_DEFAULTS: Dict[str, Any] = {
    "brand_name": "My Channel",
    "primary_color": "#3B82F6",
    "secondary_color": "#8B5CF6",
    "font_family": "Montserrat",
    "custom_vocabulary": [],
    "brand_voice_tone": "authoritative",
}


def _require_db():
    db = _get_firestore_client()
    if not db:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firestore is not configured on the backend.",
        )
    return db


def _to_api(data: Dict[str, Any]) -> Dict[str, Any]:
    result = dict(_DEFAULTS)
    for api_field, firestore_field in _FIELD_MAP.items():
        if firestore_field in data and data[firestore_field] is not None:
            result[api_field] = data[firestore_field]
        elif api_field in data and data[api_field] is not None:
            result[api_field] = data[api_field]
    return result


@router.get("/", response_model=StandardResponse)
async def get_brand_kit(user: AuthenticatedUser = Depends(get_current_user)):
    """Retrieve the authenticated user's brand settings from Firestore."""
    db = _require_db()
    doc = db.collection("brandSettings").document(user.uid).get()
    data = doc.to_dict() if doc.exists else {}
    return StandardResponse(message="Retrieved brand kit", data=_to_api(data or {}))


@router.put("/", response_model=StandardResponse)
async def update_brand_kit(
    payload: BrandKitUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
):
    """Persist the authenticated user's brand settings to Firestore."""
    db = _require_db()
    updates = payload.model_dump(exclude_unset=True)
    firestore_updates: Dict[str, Any] = {
        "userId": user.uid,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    for api_field, value in updates.items():
        firestore_updates[_FIELD_MAP[api_field]] = value

    doc_ref = db.collection("brandSettings").document(user.uid)
    doc_ref.set(firestore_updates, merge=True)
    doc = doc_ref.get()
    data = doc.to_dict() if doc.exists else firestore_updates
    return StandardResponse(
        message="Brand kit updated successfully",
        data=_to_api(data or {}),
    )
