import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Depends, status
from app.schemas.common import StandardResponse
from app.core.security import get_current_user, AuthenticatedUser
from app.services.firestore_backend import _get_firestore_client
from app.services.video_processor import delete_clip_media

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/clips", tags=["Clips"])


@router.get("/", response_model=StandardResponse)
async def list_clips(project_id: Optional[str] = None):
    """Retrieve generated clips, optionally filtered by project_id."""
    return StandardResponse(
        message="Retrieved generated clips",
        data=[
            {
                "id": "clip_hook_01",
                "title": "The Death of Traditional Junior Dev Roles",
                "viral_score": 94,
                "aspect_ratio": "9:16",
                "duration": 56,
                "status": "rendered",
            }
        ],
    )


@router.get("/{clip_id}", response_model=StandardResponse)
async def get_clip_details(clip_id: str):
    """Retrieve full clip transcript, suggested captions, and subtitle settings."""
    return StandardResponse(
        message=f"Retrieved clip {clip_id}",
        data={"id": clip_id, "title": "Sample Clip", "viral_score": 94},
    )


@router.delete("/{clip_id}", response_model=StandardResponse)
async def delete_clip(
    clip_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
):
    """
    Delete a single generated clip document and its local MP4 media file:
    1. Authenticates request via Firebase ID token (HTTP 401 if missing/invalid).
    2. Verifies that the clip exists (HTTP 404 if missing).
    3. Verifies clip ownership against user.uid (HTTP 403 if unauthorized).
    4. Deletes the local media file from disk.
    5. Deletes the clip document from Firestore.
    """
    db = _get_firestore_client()
    if db:
        try:
            clip_ref = db.collection("generatedClips").document(clip_id)
            doc = clip_ref.get()
            if not doc.exists:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Clip '{clip_id}' not found.",
                )

            data = doc.to_dict() or {}
            clip_owner = data.get("userId")
            if clip_owner and clip_owner != user.uid:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Unauthorized: You do not have permission to delete this clip.",
                )

            video_url = data.get("videoUrl") or data.get("videoPath") or ""
            if video_url:
                delete_clip_media(video_url)

            clip_ref.delete()
            logger.info(f"[ClipDelete] Deleted clip doc {clip_id} by user {user.uid} and associated file.")
            return StandardResponse(message=f"Clip {clip_id} deleted successfully.")
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"[ClipDelete] Error deleting clip {clip_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to delete clip record.",
            )

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Clip '{clip_id}' not found.",
    )
