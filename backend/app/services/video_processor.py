import os
import re
import math
import logging
import shutil
import subprocess
import threading
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional, Set
from app.core.config import settings
from app.services.firestore_backend import _get_firestore_client
from app.services.ai_pipeline import (
    PipelineError,
    build_ass_subtitles,
    select_clips,
    transcribe_audio,
    transcript_text,
)

logger = logging.getLogger(__name__)

# Base directories
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MEDIA_DIR = os.path.join(BACKEND_DIR, "media")
UPLOADS_DIR = os.path.join(MEDIA_DIR, "uploads")
CLIPS_DIR = os.path.join(MEDIA_DIR, "clips")

os.makedirs(UPLOADS_DIR, exist_ok=True)
os.makedirs(CLIPS_DIR, exist_ok=True)

# Process tracking and cancellation registry
_proc_lock = threading.Lock()
_active_processes: Dict[str, subprocess.Popen] = {}
_cancelled_projects: Set[str] = set()


def get_ffmpeg_path() -> str:
    """Return the FFmpeg executable path.

    Production uses the system FFmpeg installed in the Docker image. Local
    developers can install FFmpeg normally or set FFMPEG_PATH. The optional
    imageio-ffmpeg package is only a fallback and is not required to start
    the API.
    """
    configured = (settings.FFMPEG_PATH or "").strip()
    if configured:
        return configured
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError as exc:
        raise RuntimeError(
            "FFmpeg is not installed. Install FFmpeg or set FFMPEG_PATH."
        ) from exc


def cancel_project(project_id: str) -> bool:
    """
    Cancel an active or queued processing job:
    1. Mark project_id in cancellation set so subsequent loops terminate immediately.
    2. Terminate any active FFmpeg subprocess.
    3. Update Firestore status to 'cancelled'.
    4. Clean up partial media files for this project.
    """
    logger.info(f"[VideoProcessor] Cancelling processing for project: {project_id}")
    with _proc_lock:
        _cancelled_projects.add(project_id)
        proc = _active_processes.get(project_id)
        if proc:
            try:
                proc.terminate()
                try:
                    proc.wait(timeout=2.0)
                except subprocess.TimeoutExpired:
                    proc.kill()
                logger.info(f"[VideoProcessor] Terminated FFmpeg process for project: {project_id}")
            except Exception as e:
                logger.warning(f"[VideoProcessor] Error terminating process for {project_id}: {e}")
            finally:
                _active_processes.pop(project_id, None)

    # Clean up incomplete files for this project
    cleanup_project_files(project_id)

    # Update Firestore project document
    db = _get_firestore_client()
    if db and project_id:
        try:
            db.collection("videoProjects").document(project_id).set({
                "status": "cancelled",
                "progressPercent": 0,
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            }, merge=True)
            logger.info(f"[VideoProcessor] Firestore status updated to CANCELLED for project {project_id}")
        except Exception as e:
            logger.warning(f"[VideoProcessor] Firestore cancel notice: {e}")

    return True


def is_project_cancelled(project_id: str) -> bool:
    """Check if project has been cancelled either in-memory or in Firestore."""
    with _proc_lock:
        if project_id in _cancelled_projects:
            return True

    db = _get_firestore_client()
    if db and project_id:
        try:
            doc = db.collection("videoProjects").document(project_id).get()
            if doc.exists and doc.to_dict().get("status") == "cancelled":
                with _proc_lock:
                    _cancelled_projects.add(project_id)
                return True
        except Exception:
            pass
    return False


def cleanup_project_files(project_id: str) -> int:
    """Clean up any temporary uploaded files and partial clips for a project."""
    cleaned = 0
    # Clean uploads
    if os.path.exists(UPLOADS_DIR):
        for fname in os.listdir(UPLOADS_DIR):
            if fname.startswith(f"{project_id}_") or fname.startswith(f"{project_id}."):
                try:
                    os.remove(os.path.join(UPLOADS_DIR, fname))
                    cleaned += 1
                except Exception as e:
                    logger.warning(f"[VideoProcessor] Could not delete upload file {fname}: {e}")

    # Clean clips
    if os.path.exists(CLIPS_DIR):
        for fname in os.listdir(CLIPS_DIR):
            if fname.startswith(f"{project_id}_"):
                try:
                    os.remove(os.path.join(CLIPS_DIR, fname))
                    cleaned += 1
                except Exception as e:
                    logger.warning(f"[VideoProcessor] Could not delete clip file {fname}: {e}")
    return cleaned


def delete_clip_media(clip_filename_or_url: str) -> bool:
    """Delete a single generated clip file from disk safely."""
    fname = os.path.basename(clip_filename_or_url.split("?")[0])
    target = os.path.join(CLIPS_DIR, fname)
    if os.path.exists(target):
        try:
            os.remove(target)
            logger.info(f"[VideoProcessor] Deleted clip file: {target}")
            return True
        except Exception as e:
            logger.error(f"[VideoProcessor] Failed to remove clip file {target}: {e}")
            return False
    return False


def probe_video(file_path: str) -> Dict[str, Any]:
    """Inspect video file to extract duration, dimensions, and audio stream presence."""
    ffmpeg_exe = get_ffmpeg_path()
    cmd = [ffmpeg_exe, "-hide_banner", "-i", file_path]
    res = subprocess.run(cmd, capture_output=True, text=True, errors="replace")
    output = res.stderr or res.stdout or ""

    # Parse duration: Duration: 00:01:23.45
    duration_match = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.?\d*)", output)
    duration_seconds = 0.0
    if duration_match:
        h = int(duration_match.group(1))
        m = int(duration_match.group(2))
        s = float(duration_match.group(3))
        duration_seconds = h * 3600 + m * 60 + s

    # Parse resolution: Stream #0:0... Video: ... 1920x1080
    res_match = re.search(r"Video:.*?\s(\d{2,5})x(\d{2,5})", output)
    width, height = 1920, 1080
    if res_match:
        width = int(res_match.group(1))
        height = int(res_match.group(2))

    has_audio = bool(re.search(r"Stream #\d+:\d+.*?: Audio:", output))

    return {
        "duration": duration_seconds,
        "width": width,
        "height": height,
        "has_audio": has_audio,
    }


def get_video_filter_for_aspect_ratio(aspect_ratio: str) -> str:
    """
    Generate the appropriate FFmpeg video filter for the selected aspect ratio.
    Ensures videos are never stretched, but centered and cropped/scaled properly.
    - 9:16 Vertical (Shorts/TikTok/Reels): 1080x1920
    - 1:1 Square (Instagram/LinkedIn): 1080x1080
    - 16:9 Landscape (YouTube/Vimeo): 1920x1080
    """
    ratio = (aspect_ratio or "9:16").strip()
    if ratio == "1:1":
        return "crop=min(iw\\,ih):min(iw\\,ih):(iw-ow)/2:(ih-oh)/2,scale=1080:1080:flags=lanczos"
    elif ratio == "16:9":
        return "crop=min(iw\\,ih*16/9):min(ih\\,iw*9/16):(iw-ow)/2:(ih-oh)/2,scale=1920:1080:flags=lanczos"
    else:
        # Default 9:16 vertical
        return "crop=min(iw\\,ih*9/16):min(ih\\,iw*16/9):(iw-ow)/2:(ih-oh)/2,scale=1080:1920:flags=lanczos"


def cut_and_reframe_clip(
    input_path: str,
    output_path: str,
    start_sec: float,
    clip_duration: float,
    aspect_ratio: str = "9:16",
    has_audio: bool = True,
    project_id: Optional[str] = None,
    subtitle_path: Optional[str] = None,
) -> bool:
    """Extract/reframe a segment and optionally burn in ASS subtitles."""
    if project_id and is_project_cancelled(project_id):
        return False

    ffmpeg_exe = get_ffmpeg_path()
    vf_filter = get_video_filter_for_aspect_ratio(aspect_ratio)
    if subtitle_path and os.path.exists(subtitle_path):
        # Run FFmpeg from the subtitle directory and reference the file by
        # basename so Windows/Unix paths need no fragile filter escaping.
        vf_filter = f"{vf_filter},ass={os.path.basename(subtitle_path)}"

    cmd = [
        ffmpeg_exe,
        "-y",
        "-ss", str(round(start_sec, 2)),
        "-t", str(round(clip_duration, 2)),
        "-i", input_path,
        "-vf", vf_filter,
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
    ]

    if has_audio:
        cmd.extend(["-c:a", "aac", "-b:a", "128k"])
    else:
        cmd.extend(["-an"])

    cmd.extend(["-movflags", "+faststart", output_path])

    logger.info(f"[VideoProcessor] Executing FFmpeg ({aspect_ratio}): {' '.join(cmd)}")

    try:
        proc = subprocess.Popen(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
            cwd=os.path.dirname(subtitle_path) if subtitle_path else None,
        )
        if project_id:
            with _proc_lock:
                _active_processes[project_id] = proc

        stdout, stderr = proc.communicate()

        if project_id:
            with _proc_lock:
                _active_processes.pop(project_id, None)

        if proc.returncode != 0:
            if project_id and is_project_cancelled(project_id):
                logger.info(f"[VideoProcessor] Clip generation cleanly aborted for cancelled project {project_id}")
            else:
                logger.error(f"[VideoProcessor] FFmpeg crop failed: {stderr}")
            return False

        return os.path.exists(output_path) and os.path.getsize(output_path) > 0
    except Exception as e:
        logger.error(f"[VideoProcessor] Subprocess execution error: {e}")
        return False


def _update_project(db, project_id: str, **fields: Any) -> None:
    if not db or not project_id:
        return
    fields["updatedAt"] = datetime.now(timezone.utc).isoformat()
    try:
        db.collection("videoProjects").document(project_id).set(fields, merge=True)
    except Exception as e:
        logger.warning(f"[VideoProcessor] Firestore project update notice: {e}")


def extract_audio(file_path: str, project_id: str) -> str:
    """Extract 16 kHz mono WAV audio for Whisper transcription."""
    audio_path = os.path.join(UPLOADS_DIR, f"{project_id}_audio.wav")
    cmd = [
        get_ffmpeg_path(), "-y", "-i", file_path,
        "-vn", "-ac", "1", "-ar", "16000", "-f", "wav", audio_path,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, errors="replace")
    if res.returncode != 0 or not os.path.exists(audio_path):
        raise PipelineError(
            "Could not extract audio from this video. "
            f"FFmpeg said: {(res.stderr or '')[-300:]}"
        )
    return audio_path


def process_local_video(
    file_path: str,
    project_id: str,
    user_id: Optional[str] = None,
    original_title: Optional[str] = None,
    aspect_ratio: str = "9:16",
    base_url: Optional[str] = None,
    subtitle_preset: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """
    Real AI processing pipeline:
    1. Probe the uploaded video.
    2. Extract audio and transcribe it locally with Whisper
       (word-level timestamps).
    3. Select clips from the actual transcript with Gemini, or a clearly
       labelled transcript heuristic when no Gemini key is configured.
    4. Render each clip with FFmpeg, burning in word-timed subtitles.
    5. Write real clip metadata to Firestore and report stage/progress,
       completion, cancellation, or an honest failure reason.
    """
    db = _get_firestore_client()
    title_base = (original_title or os.path.basename(file_path)).rsplit(".", 1)[0]
    preset_id = subtitle_preset or settings.DEFAULT_SUBTITLE_PRESET
    audio_path: Optional[str] = None

    def cancelled() -> bool:
        return is_project_cancelled(project_id)

    try:
        if cancelled():
            cleanup_project_files(project_id)
            return []

        _update_project(
            db, project_id, status="processing", processingStage="probing",
            progressPercent=10, aspectRatio=aspect_ratio,
            subtitlePresetId=preset_id, errorMessage=None,
        )
        meta = probe_video(file_path)
        total_duration = float(meta["duration"] or 0)
        has_audio = bool(meta["has_audio"])
        logger.info(
            f"[VideoProcessor] Probed {file_path}: duration={total_duration}s, "
            f"res={meta['width']}x{meta['height']}, audio={has_audio}"
        )
        if total_duration <= 0:
            raise PipelineError("Could not read this video's duration. The file may be corrupt or unsupported.")
        if not has_audio:
            raise PipelineError("This video has no audio track, so it cannot be transcribed for clip selection.")
        if cancelled():
            cleanup_project_files(project_id)
            return []

        _update_project(
            db, project_id, processingStage="transcribing",
            progressPercent=25, durationSeconds=int(total_duration),
        )
        audio_path = extract_audio(file_path, project_id)
        segments = transcribe_audio(audio_path)
        if cancelled():
            cleanup_project_files(project_id)
            return []

        full_transcript = transcript_text(segments)
        _update_project(
            db, project_id, processingStage="selecting_clips",
            progressPercent=50,
            transcriptText=full_transcript[:20000],
            transcriptSegments=[
                {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text}
                for s in segments[:1000]
            ],
        )
        candidates = select_clips(segments, total_duration, title_base)
        selection_method = candidates[0].score_source if candidates else "none"
        if cancelled():
            cleanup_project_files(project_id)
            return []

        generated_clips: List[Dict[str, Any]] = []
        for idx, candidate in enumerate(candidates):
            if cancelled():
                cleanup_project_files(project_id)
                return []
            progress = 60 + int(30 * idx / max(len(candidates), 1))
            _update_project(
                db, project_id, processingStage="rendering",
                progressPercent=progress,
            )
            clip_filename = f"{project_id}_clip_{idx + 1}.mp4"
            clip_output_path = os.path.join(CLIPS_DIR, clip_filename)
            subtitle_path = os.path.join(CLIPS_DIR, f"{project_id}_clip_{idx + 1}.ass")
            with open(subtitle_path, "w", encoding="utf-8") as fh:
                fh.write(build_ass_subtitles(
                    segments, candidate.start, candidate.end,
                    preset_id=preset_id, aspect_ratio=aspect_ratio,
                ))

            success = cut_and_reframe_clip(
                input_path=file_path,
                output_path=clip_output_path,
                start_sec=candidate.start,
                clip_duration=candidate.duration,
                aspect_ratio=aspect_ratio,
                has_audio=has_audio,
                project_id=project_id,
                subtitle_path=subtitle_path,
            )
            if not success:
                if cancelled():
                    cleanup_project_files(project_id)
                    return []
                raise PipelineError(
                    f"FFmpeg failed while rendering clip {idx + 1}."
                )

            clip_url = f"{(base_url or settings.PUBLIC_BASE_URL).rstrip('/')}/media/clips/{clip_filename}"
            generated_clips.append({
                "clip_index": idx + 1,
                "filename": clip_filename,
                "file_path": clip_output_path,
                "video_url": clip_url,
                "duration": round(candidate.duration, 1),
                "title": candidate.title,
                "aspect_ratio": aspect_ratio,
                "candidate": candidate,
            })
            logger.info(f"[VideoProcessor] Rendered clip #{idx + 1}: {clip_url}")

        if cancelled():
            cleanup_project_files(project_id)
            return []

        _update_project(
            db, project_id, processingStage="saving", progressPercent=92,
        )
        now_iso = datetime.now(timezone.utc).isoformat()
        if db and user_id:
            for clip in generated_clips:
                candidate = clip["candidate"]
                clip_doc = {
                    "projectId": project_id,
                    "userId": user_id,
                    "title": candidate.title,
                    "description": candidate.description,
                    "hook": candidate.hook,
                    "selectionReason": candidate.reason,
                    "selectionMethod": candidate.score_source,
                    # Honest AI/heuristic estimate, not a viral guarantee.
                    "aiScore": candidate.score,
                    "duration": int(round(candidate.duration)),
                    "startSeconds": candidate.start,
                    "endSeconds": candidate.end,
                    "videoPath": clip["video_url"],
                    "videoUrl": clip["video_url"],
                    "aspectRatio": aspect_ratio,
                    "subtitlePresetId": preset_id,
                    "status": "rendered",
                    "transcript": candidate.transcript,
                    "suggestedTitles": candidate.suggested_titles,
                    "suggestedCaptions": candidate.suggested_captions,
                    "suggestedHashtags": candidate.suggested_hashtags,
                    "createdAt": now_iso,
                    "updatedAt": now_iso,
                }
                ref = db.collection("generatedClips").add(clip_doc)
                clip["doc_id"] = ref[1].id

        # Source + extracted audio are no longer needed; keep rendered clips.
        for path in (audio_path, file_path):
            if path and os.path.exists(path):
                try:
                    os.remove(path)
                except OSError as e:
                    logger.warning(f"[VideoProcessor] Could not remove {path}: {e}")

        _update_project(
            db, project_id, status="completed", processingStage="completed",
            progressPercent=100, durationSeconds=int(total_duration),
            detectedHighlightsCount=len(generated_clips),
            selectionMethod=selection_method, errorMessage=None,
        )
        for clip in generated_clips:
            clip.pop("candidate", None)
        return generated_clips

    except Exception as exc:
        if cancelled():
            cleanup_project_files(project_id)
            return []
        message = str(exc) or exc.__class__.__name__
        logger.error(f"[VideoProcessor] Project {project_id} failed: {message}")
        _update_project(
            db, project_id, status="failed", processingStage="failed",
            progressPercent=0, errorMessage=message,
        )
        return []
