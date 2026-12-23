import os
import re
import uuid
import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException, BackgroundTasks, UploadFile, File, Form, Depends, status
import httpx
from app.schemas.common import StandardResponse, VideoImportRequest
from app.core.security import get_current_user, AuthenticatedUser
from app.services.video_processor import (
    process_local_video,
    cancel_project,
    cleanup_project_files,
    UPLOADS_DIR,
    CLIPS_DIR,
)
from app.services.firestore_backend import _get_firestore_client

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/videos", tags=["Videos"])

ALLOWED_EXTENSIONS = {".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"}
MAX_FILE_SIZE = 500 * 1024 * 1024  # 500MB safety cap for local processing


def extract_youtube_video_id(url: str) -> Optional[str]:
    """Extract standard 11-character YouTube video ID from various URL formats."""
    if not url:
        return None
    patterns = [
        r"(?:v=|\/v\/|youtu\.be\/|\/embed\/|\/shorts\/)([a-zA-Z0-9_-]{11})",
        r"^([a-zA-Z0-9_-]{11})$",
    ]
    for pattern in patterns:
        match = re.search(pattern, url.strip())
        if match:
            return match.group(1)
    return None


@router.get("/", response_model=StandardResponse)
async def list_videos(user: AuthenticatedUser = Depends(get_current_user)):
    """List the authenticated user's video projects from Firestore."""
    db = _get_firestore_client()
    if not db:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firestore is not configured on the backend.",
        )
    projects = []
    query = db.collection("videoProjects").where("userId", "==", user.uid)
    for doc in query.stream():
        data = doc.to_dict() or {}
        projects.append({"id": doc.id, "projectId": doc.id, **data})
    return StandardResponse(message="Retrieved video projects", data=projects)


@router.get("/youtube/metadata", response_model=StandardResponse)
async def get_youtube_metadata(url: str):
    """
    Legitimately fetch YouTube metadata via official YouTube oEmbed API without credentials.
    Validates URL, extracts video ID, and returns title and thumbnail.
    """
    video_id = extract_youtube_video_id(url)
    if not video_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid YouTube URL format. Expected standard youtube.com/watch?v=... or youtu.be/... link.",
        )

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            oembed_url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
            resp = await client.get(oembed_url)
            if resp.status_code == 200:
                data = resp.json()
                return StandardResponse(
                    message="YouTube metadata fetched successfully",
                    data={
                        "video_id": video_id,
                        "title": data.get("title", f"YouTube Video ({video_id})"),
                        "author_name": data.get("author_name", "YouTube Creator"),
                        "thumbnail_url": data.get("thumbnail_url", f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg"),
                        "url": f"https://www.youtube.com/watch?v={video_id}",
                        "requires_source_upload": True,
                        "note": "YouTube Data API and Terms of Service do not provide direct raw video stream downloads. Please provide the source video file for local FFmpeg rendering.",
                    },
                )
            elif resp.status_code in (401, 403, 404):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="YouTube video is private, age-restricted, or does not exist.",
                )
            else:
                raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to fetch metadata from YouTube.")
    except httpx.TimeoutException:
        raise HTTPException(status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail="YouTube metadata request timed out. Please retry.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Error inspecting YouTube video: {str(e)}")


@router.post("/import", response_model=StandardResponse)
async def import_video(payload: VideoImportRequest, background_tasks: BackgroundTasks):
    """Import video from external URL."""
    if not payload.source_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="source_url is required")

    video_id = extract_youtube_video_id(payload.source_url)
    if not video_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid video URL.")

    project_id = f"proj_{uuid.uuid4().hex[:10]}"
    return StandardResponse(
        message="Video URL metadata validated. Source video file required for local rendering.",
        data={
            "project_id": project_id,
            "status": "requires_source",
            "video_id": video_id,
            "source_url": payload.source_url,
            "target_aspect_ratio": payload.aspect_ratio,
        },
    )


@router.post("/upload", response_model=StandardResponse)
async def upload_video_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    project_id: Optional[str] = Form(None),
    title: Optional[str] = Form(None),
    aspect_ratio: Optional[str] = Form("9:16"),
    subtitle_preset: Optional[str] = Form(None),
    user: AuthenticatedUser = Depends(get_current_user),
):
    """
    Upload video file, stage locally, and execute FFmpeg extraction with selected aspect ratio.
    Authenticated UID is strictly extracted from verified Firebase token.
    Updates Firestore videoProjects & generatedClips in real time.
    """
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename missing.")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{ext}'. Supported video formats: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    # Validate client-supplied identifiers/options before they reach file
    # paths or FFmpeg. Project IDs come from Firestore document IDs.
    if project_id and not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", project_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid project_id.")
    if (aspect_ratio or "9:16") not in {"9:16", "1:1", "16:9"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid aspect_ratio.")
    if subtitle_preset and subtitle_preset not in {
        "sub_hormozi", "sub_karaoke", "sub_minimal", "sub_cyber"
    }:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid subtitle_preset.")

    assigned_project_id = project_id or f"proj_{uuid.uuid4().hex[:10]}"

    # If the frontend already created the project document, it must belong
    # to the authenticated user; otherwise one user could process into
    # another user's project.
    db = _get_firestore_client()
    if db and project_id:
        doc = db.collection("videoProjects").document(assigned_project_id).get()
        if doc.exists and (doc.to_dict() or {}).get("userId") != user.uid:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized: project belongs to another user.",
            )

    safe_filename = f"{assigned_project_id}_{os.path.basename(file.filename)}"
    staging_path = os.path.join(UPLOADS_DIR, safe_filename)

    logger.info(f"[VideoUpload] Staging video for project {assigned_project_id} -> {staging_path} by user {user.uid}")

    # Stream file to disk in chunks to handle memory safely
    file_size = 0
    with open(staging_path, "wb") as buffer:
        while chunk := await file.read(1024 * 1024):  # 1MB chunks
            file_size += len(chunk)
            if file_size > MAX_FILE_SIZE:
                buffer.close()
                if os.path.exists(staging_path):
                    os.remove(staging_path)
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"File exceeds maximum allowed size of {MAX_FILE_SIZE // (1024 * 1024)}MB.",
                )
            buffer.write(chunk)

    # Enqueue real local FFmpeg processing with selected aspect ratio using authenticated user.uid
    background_tasks.add_task(
        process_local_video,
        file_path=staging_path,
        project_id=assigned_project_id,
        user_id=user.uid,
        original_title=title or file.filename,
        aspect_ratio=aspect_ratio or "9:16",
        subtitle_preset=subtitle_preset,
    )

    return StandardResponse(
        message=f"File '{file.filename}' received ({round(file_size / (1024*1024), 2)} MB). Local processing initiated.",
        data={
            "project_id": assigned_project_id,
            "file_name": file.filename,
            "file_size_bytes": file_size,
            "aspect_ratio": aspect_ratio or "9:16",
            "status": "processing",
        },
    )


@router.post("/{project_id}/cancel", response_model=StandardResponse)
async def cancel_video_processing(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
):
    """
    Cancel an active upload or processing job:
    1. Authenticates request via Firebase ID token (HTTP 401 if missing/invalid).
    2. Verifies that the project exists (HTTP 404 if missing).
    3. Verifies that project belongs to authenticated user (HTTP 403 if mismatched).
    4. Halts active subprocess, cleans partial files, and marks status as cancelled.
    """
    db = _get_firestore_client()
    if db:
        proj_ref = db.collection("videoProjects").document(project_id)
        proj_doc = proj_ref.get()
        if not proj_doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project '{project_id}' not found.",
            )
        project_data = proj_doc.to_dict() or {}
        project_owner = project_data.get("userId")
        if project_owner and project_owner != user.uid:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized: You do not have permission to cancel this project.",
            )

    cancel_project(project_id)
    return StandardResponse(
        message=f"Processing for project {project_id} has been cancelled.",
        data={"project_id": project_id, "status": "cancelled"},
    )


@router.delete("/{project_id}", response_model=StandardResponse)
async def delete_project(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
):
    """
    Delete video project and associated clips from Firestore and local disk:
    1. Authenticates request via Firebase ID token (HTTP 401 if missing/invalid).
    2. Verifies that the project exists (HTTP 404 if missing).
    3. Verifies project ownership against user.uid (HTTP 403 if unauthorized).
    4. Cancels processing if active.
    5. Deletes project and associated clip documents.
    6. Safely cleans up local disk media files.
    """
    db = _get_firestore_client()
    if db:
        proj_ref = db.collection("videoProjects").document(project_id)
        proj_doc = proj_ref.get()
        if not proj_doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project '{project_id}' not found.",
            )
        project_data = proj_doc.to_dict() or {}
        project_owner = project_data.get("userId")
        if project_owner and project_owner != user.uid:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized: You do not have permission to delete this project.",
            )

        # 1. Cancel if currently processing
        cancel_project(project_id)

        # 2. Delete Firestore project doc
        proj_ref.delete()
        logger.info(f"[VideoDelete] Deleted videoProjects doc: {project_id} by user {user.uid}")

        # 3. Delete associated generatedClips owned by this user
        clips_query = (
            db.collection("generatedClips")
            .where("projectId", "==", project_id)
            .where("userId", "==", user.uid)
        )
        for doc in clips_query.stream():
            doc.reference.delete()
            logger.info(f"[VideoDelete] Deleted associated generatedClip doc: {doc.id}")
    else:
        # Fallback if Firestore client uninitialized
        cancel_project(project_id)

    # 4. Clean up disk media files
    cleaned_count = cleanup_project_files(project_id)
    return StandardResponse(
        message=f"Project {project_id} deleted successfully ({cleaned_count} media files removed).",
        data={"project_id": project_id, "status": "deleted", "files_removed": cleaned_count},
    )
