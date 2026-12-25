"""Real AI video-processing pipeline primitives.

Pipeline: Whisper (local, free) transcription with word timestamps ->
Gemini (free-tier API key) clip selection from the actual transcript ->
FFmpeg rendering with ASS subtitle burn-in (see video_processor).

No scores, titles, or transcripts are fabricated here. When Gemini is not
configured or fails, a clearly-labelled transcript heuristic selects clips
from real speech segments instead.
"""

from __future__ import annotations

import json
import logging
import re
import threading
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Sequence

from app.core.config import settings

logger = logging.getLogger(__name__)


class PipelineError(RuntimeError):
    """Raised when a pipeline stage cannot produce a real result."""


@dataclass
class TranscriptWord:
    start: float
    end: float
    text: str
    probability: Optional[float] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "start": round(self.start, 3),
            "end": round(self.end, 3),
            "text": self.text,
            "probability": self.probability,
        }


@dataclass
class TranscriptSegment:
    start: float
    end: float
    text: str
    words: List[TranscriptWord] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "start": round(self.start, 3),
            "end": round(self.end, 3),
            "text": self.text,
            "words": [w.to_dict() for w in self.words],
        }


@dataclass
class ClipCandidate:
    start: float
    end: float
    title: str
    description: str
    hook: str
    reason: str
    transcript: str
    # Model/heuristic estimate only. Never presented as a guaranteed
    # "viral score"; score_source says where it came from.
    score: Optional[float] = None
    score_source: str = "none"
    suggested_titles: List[str] = field(default_factory=list)
    suggested_captions: Dict[str, str] = field(default_factory=dict)
    suggested_hashtags: List[str] = field(default_factory=list)

    @property
    def duration(self) -> float:
        return max(0.0, self.end - self.start)


# ---------------------------------------------------------------------------
# Whisper transcription (local faster-whisper, zero API cost)
# ---------------------------------------------------------------------------

_whisper_lock = threading.Lock()
_whisper_model: Any = None
_whisper_model_key: Optional[str] = None


def _load_whisper_model(model_name: str, device: str, compute_type: str):
    global _whisper_model, _whisper_model_key
    key = f"{model_name}:{device}:{compute_type}"
    with _whisper_lock:
        if _whisper_model is not None and _whisper_model_key == key:
            return _whisper_model
        try:
            from faster_whisper import WhisperModel
        except ImportError as exc:
            raise PipelineError(
                "faster-whisper is not installed on the backend. "
                "Install backend requirements to enable transcription."
            ) from exc
        logger.info(
            "[AIPipeline] Loading Whisper model '%s' (%s/%s)",
            model_name, device, compute_type,
        )
        try:
            _whisper_model = WhisperModel(
                model_name, device=device, compute_type=compute_type
            )
        except Exception as exc:
            raise PipelineError(
                f"Could not load Whisper model '{model_name}'. The first run "
                f"downloads the model, so check the backend internet "
                f"connection and disk space. Details: {exc}"
            ) from exc
        _whisper_model_key = key
        return _whisper_model


def transcribe_audio(
    audio_path: str,
    model_name: Optional[str] = None,
    device: Optional[str] = None,
    compute_type: Optional[str] = None,
    language: Optional[str] = None,
) -> List[TranscriptSegment]:
    """Transcribe an audio file with word-level timestamps using Whisper."""
    model = _load_whisper_model(
        model_name or settings.WHISPER_MODEL,
        device or settings.WHISPER_DEVICE,
        compute_type or settings.WHISPER_COMPUTE_TYPE,
    )
    lang = (language if language is not None else settings.WHISPER_LANGUAGE) or None
    try:
        raw_segments, info = model.transcribe(
            audio_path,
            language=lang,
            word_timestamps=True,
            vad_filter=True,
        )
        segments: List[TranscriptSegment] = []
        for seg in raw_segments:
            words = [
                TranscriptWord(
                    start=float(w.start),
                    end=float(w.end),
                    text=str(w.word).strip(),
                    probability=getattr(w, "probability", None),
                )
                for w in (seg.words or [])
                if str(w.word).strip()
            ]
            text = str(seg.text).strip()
            if text:
                segments.append(
                    TranscriptSegment(
                        start=float(seg.start),
                        end=float(seg.end),
                        text=text,
                        words=words,
                    )
                )
    except PipelineError:
        raise
    except Exception as exc:
        raise PipelineError(f"Whisper transcription failed: {exc}") from exc

    if not segments:
        raise PipelineError(
            "No speech was detected in this video, so no clips can be "
            "selected from a transcript."
        )
    logger.info(
        "[AIPipeline] Transcribed %d segments (language=%s)",
        len(segments), getattr(info, "language", "unknown"),
    )
    return segments


def transcript_text(segments: Sequence[TranscriptSegment]) -> str:
    return " ".join(seg.text for seg in segments).strip()


def transcript_slice(
    segments: Sequence[TranscriptSegment], start: float, end: float
) -> str:
    parts = [
        seg.text for seg in segments if seg.end > start and seg.start < end
    ]
    return " ".join(parts).strip()


# ---------------------------------------------------------------------------
# Gemini clip selection
# ---------------------------------------------------------------------------

def _gemini_prompt(
    segments: Sequence[TranscriptSegment],
    duration: float,
    clip_count: int,
    min_seconds: float,
    max_seconds: float,
    source_title: str,
) -> str:
    lines = [
        f"[{seg.start:.1f}-{seg.end:.1f}] {seg.text}" for seg in segments
    ]
    transcript = "\n".join(lines)
    # Keep the prompt bounded for very long videos.
    if len(transcript) > 90000:
        transcript = transcript[:90000]
    return f"""You are selecting short-form video clips from a real transcript.

Source title: {source_title}
Total duration: {duration:.1f} seconds

Transcript with timestamps in seconds:
{transcript}

Select up to {clip_count} self-contained moments that would work as standalone
short clips. Rules:
- Each clip must be between {min_seconds:.0f} and {max_seconds:.0f} seconds.
- start/end must be numbers inside the transcript range and align with the
  speech, not cut mid-sentence where avoidable.
- Prefer a strong opening hook, a clear point, and a satisfying ending.
- Do not invent facts that are not in the transcript.
- "score" is your honest 0-100 estimate of hook strength, not a guarantee.

Return ONLY valid JSON in this exact shape:
{{"clips": [{{"start": 12.0, "end": 44.0, "title": "...", "hook": "...",
"description": "...", "reason": "...", "score": 82,
"suggested_titles": ["...", "..."],
"suggested_captions": {{"youtube": "...", "tiktok": "...", "instagram": "..."}},
"suggested_hashtags": ["#example"]}}]}}"""


def parse_gemini_response(text: str) -> List[Dict[str, Any]]:
    """Parse Gemini's JSON response, tolerating code fences."""
    cleaned = (text or "").strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise PipelineError(f"Gemini returned invalid JSON: {exc}") from exc
    clips = data.get("clips") if isinstance(data, dict) else data
    if not isinstance(clips, list) or not clips:
        raise PipelineError("Gemini did not return any clip candidates.")
    return [c for c in clips if isinstance(c, dict)]


def _clean_str(value: Any, fallback: str = "", limit: int = 300) -> str:
    text = str(value or "").strip()
    return (text or fallback)[:limit]


def validate_candidates(
    raw_clips: Sequence[Dict[str, Any]],
    segments: Sequence[TranscriptSegment],
    duration: float,
    clip_count: int,
    min_seconds: float,
    max_seconds: float,
    score_source: str,
) -> List[ClipCandidate]:
    """Clamp/validate candidate timestamps against the real transcript."""
    candidates: List[ClipCandidate] = []
    for raw in raw_clips:
        try:
            start = float(raw.get("start"))
            end = float(raw.get("end"))
        except (TypeError, ValueError):
            continue
        start = max(0.0, min(start, max(0.0, duration - 1.0)))
        end = max(start + 1.0, min(end, duration))
        # Enforce length bounds without leaving the video.
        if end - start > max_seconds:
            end = start + max_seconds
        if end - start < min_seconds:
            end = min(duration, start + min_seconds)
            if end - start < min_seconds:
                start = max(0.0, end - min_seconds)
        if end - start < 3.0:
            continue
        # Skip heavily overlapping duplicates.
        if any(
            min(end, c.end) - max(start, c.start) > 0.6 * min(end - start, c.duration)
            for c in candidates
        ):
            continue

        clip_transcript = transcript_slice(segments, start, end)
        if not clip_transcript:
            continue
        first_words = " ".join(clip_transcript.split()[:8]).strip(" ,.")
        title = _clean_str(raw.get("title"), first_words or "Untitled clip", 120)
        score_raw = raw.get("score")
        try:
            score = max(0.0, min(100.0, float(score_raw))) if score_raw is not None else None
        except (TypeError, ValueError):
            score = None

        titles = [
            _clean_str(t, "", 120)
            for t in (raw.get("suggested_titles") or [])
            if _clean_str(t)
        ][:5]
        captions_raw = raw.get("suggested_captions") or {}
        captions = {
            platform: _clean_str(captions_raw.get(platform), "", 500)
            for platform in ("youtube", "tiktok", "instagram")
            if isinstance(captions_raw, dict) and _clean_str(captions_raw.get(platform))
        }
        hashtags = []
        for tag in raw.get("suggested_hashtags") or []:
            tag = _clean_str(tag, "", 60).replace(" ", "")
            if tag:
                hashtags.append(tag if tag.startswith("#") else f"#{tag}")

        candidates.append(
            ClipCandidate(
                start=round(start, 2),
                end=round(end, 2),
                title=title,
                description=_clean_str(
                    raw.get("description"), clip_transcript[:240], 500
                ),
                hook=_clean_str(raw.get("hook"), first_words, 200),
                reason=_clean_str(raw.get("reason"), "", 300),
                transcript=clip_transcript,
                score=score,
                score_source=score_source if score is not None else "none",
                suggested_titles=titles or [title],
                suggested_captions=captions,
                suggested_hashtags=hashtags[:10],
            )
        )
        if len(candidates) >= clip_count:
            break

    if not candidates:
        raise PipelineError(
            "Clip selection produced no valid clips inside the transcript range."
        )
    return sorted(candidates, key=lambda c: c.start)


def select_clips_with_gemini(
    segments: Sequence[TranscriptSegment],
    duration: float,
    source_title: str,
    clip_count: Optional[int] = None,
    api_key: Optional[str] = None,
    model_name: Optional[str] = None,
) -> List[ClipCandidate]:
    key = (api_key if api_key is not None else settings.GEMINI_API_KEY).strip()
    if not key:
        raise PipelineError("GEMINI_API_KEY is not configured on the backend.")
    try:
        from google import genai
    except ImportError as exc:
        raise PipelineError("google-genai is not installed on the backend.") from exc

    count = clip_count or settings.CLIP_COUNT
    prompt = _gemini_prompt(
        segments, duration, count,
        settings.CLIP_MIN_SECONDS, settings.CLIP_MAX_SECONDS, source_title,
    )
    try:
        client = genai.Client(api_key=key)
        response = client.models.generate_content(
            model=model_name or settings.GEMINI_MODEL,
            contents=prompt,
            config={
                "response_mime_type": "application/json",
                "temperature": 0.4,
            },
        )
        text = response.text or ""
    except Exception as exc:
        raise PipelineError(f"Gemini clip selection failed: {exc}") from exc

    raw = parse_gemini_response(text)
    return validate_candidates(
        raw, segments, duration, count,
        settings.CLIP_MIN_SECONDS, settings.CLIP_MAX_SECONDS,
        score_source="gemini",
    )


# ---------------------------------------------------------------------------
# Transcript heuristic fallback (real speech only, clearly labelled)
# ---------------------------------------------------------------------------

_HOOK_WORDS = {
    "how", "why", "what", "never", "always", "secret", "mistake", "best",
    "worst", "first", "stop", "learn", "truth", "actually", "important",
}


def select_clips_heuristic(
    segments: Sequence[TranscriptSegment],
    duration: float,
    clip_count: Optional[int] = None,
) -> List[ClipCandidate]:
    """Pick dense, hook-like speech windows when Gemini is unavailable."""
    count = clip_count or settings.CLIP_COUNT
    target = min(
        settings.CLIP_MAX_SECONDS,
        max(settings.CLIP_MIN_SECONDS, 30.0),
    )
    windows = []
    for i, seg in enumerate(segments):
        start = seg.start
        end = start
        text_parts = []
        for other in segments[i:]:
            if other.end - start > target and text_parts:
                break
            end = other.end
            text_parts.append(other.text)
        length = end - start
        if length < min(settings.CLIP_MIN_SECONDS, duration):
            continue
        text = " ".join(text_parts)
        words = text.lower().split()
        density = len(words) / max(length, 1.0)
        hook_bonus = sum(1 for w in words[:20] if w.strip("?.!,") in _HOOK_WORDS)
        punct_bonus = text.count("?") * 1.5 + text.count("!") * 1.0
        raw_score = density * 10 + hook_bonus * 3 + punct_bonus
        windows.append((raw_score, start, min(end, duration), text))

    if not windows:
        # Whole video is shorter than the minimum clip length: use it all.
        text = transcript_text(segments)
        if not text or duration <= 0:
            raise PipelineError("No usable speech found for clip selection.")
        windows = [(1.0, 0.0, duration, text)]

    windows.sort(key=lambda w: w[0], reverse=True)
    max_raw = max(w[0] for w in windows) or 1.0
    raw_clips = []
    for raw_score, start, end, text in windows:
        first_sentence = re.split(r"(?<=[.!?])\s+", text.strip())[0]
        title = " ".join(first_sentence.split()[:9]).strip(" ,.") or "Clip"
        raw_clips.append(
            {
                "start": start,
                "end": end,
                "title": title[:120],
                "hook": first_sentence[:200],
                "description": text[:240],
                "reason": "Selected from transcript density and hook words "
                          "(Gemini was unavailable).",
                "score": round(50 + 50 * (raw_score / max_raw), 1),
                "suggested_titles": [title[:120]],
                "suggested_captions": {},
                "suggested_hashtags": [],
            }
        )
    return validate_candidates(
        raw_clips, segments, duration, count,
        min(settings.CLIP_MIN_SECONDS, duration),
        settings.CLIP_MAX_SECONDS,
        score_source="transcript-heuristic",
    )


def select_clips(
    segments: Sequence[TranscriptSegment],
    duration: float,
    source_title: str,
) -> List[ClipCandidate]:
    """Gemini first; honest heuristic fallback so uploads still work at ₹0."""
    if settings.GEMINI_API_KEY.strip():
        try:
            return select_clips_with_gemini(segments, duration, source_title)
        except PipelineError as exc:
            logger.warning(
                "[AIPipeline] Gemini selection unavailable (%s); "
                "falling back to transcript heuristic.", exc,
            )
    else:
        logger.info(
            "[AIPipeline] No GEMINI_API_KEY configured; using transcript "
            "heuristic clip selection."
        )
    return select_clips_heuristic(segments, duration)


# ---------------------------------------------------------------------------
# ASS subtitle generation for FFmpeg burn-in
# ---------------------------------------------------------------------------

SUBTITLE_PRESETS: Dict[str, Dict[str, Any]] = {
    "sub_hormozi": {
        "name": "Bold Viral (Hormozi)", "font": "Liberation Sans",
        "size": 64, "primary": "#FFFFFF", "highlight": "#FACC15",
        "outline": "#000000", "outline_width": 5, "alignment": 5,
        "uppercase": True, "max_words": 3,
    },
    "sub_karaoke": {
        "name": "Dynamic Karaoke", "font": "Liberation Sans",
        "size": 56, "primary": "#E2E8F0", "highlight": "#38BDF8",
        "outline": "#000000", "outline_width": 4, "alignment": 2,
        "uppercase": False, "max_words": 4,
    },
    "sub_minimal": {
        "name": "Clean Modern", "font": "Liberation Sans",
        "size": 48, "primary": "#F8FAFC", "highlight": "#818CF8",
        "outline": "#000000", "outline_width": 3, "alignment": 2,
        "uppercase": False, "max_words": 5,
    },
    "sub_cyber": {
        "name": "Neon Cyberpunk", "font": "Liberation Mono",
        "size": 56, "primary": "#A7F3D0", "highlight": "#F43F5E",
        "outline": "#022C22", "outline_width": 4, "alignment": 2,
        "uppercase": True, "max_words": 3,
    },
}

_DIMENSIONS = {"9:16": (1080, 1920), "1:1": (1080, 1080), "16:9": (1920, 1080)}


def _ass_color(hex_color: str) -> str:
    value = hex_color.lstrip("#")
    if len(value) != 6:
        return "&H00FFFFFF"
    r, g, b = value[0:2], value[2:4], value[4:6]
    return f"&H00{b}{g}{r}".upper()


def _ass_time(seconds: float) -> str:
    seconds = max(0.0, seconds)
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = seconds % 60
    return f"{hours}:{minutes:02d}:{secs:05.2f}"


def _ass_escape(text: str) -> str:
    return (
        text.replace("\\", "\\\\")
        .replace("{", "(")
        .replace("}", ")")
        .replace("\n", " ")
        .strip()
    )


def build_ass_subtitles(
    segments: Sequence[TranscriptSegment],
    clip_start: float,
    clip_end: float,
    preset_id: str = "sub_hormozi",
    aspect_ratio: str = "9:16",
) -> str:
    """Build word-timed ASS subtitles for one clip, highlighting each word."""
    preset = SUBTITLE_PRESETS.get(preset_id) or SUBTITLE_PRESETS["sub_hormozi"]
    width, height = _DIMENSIONS.get(aspect_ratio, (1080, 1920))
    margin_v = 120 if preset["alignment"] == 2 else 40

    words: List[TranscriptWord] = []
    for seg in segments:
        for word in seg.words:
            if word.end > clip_start and word.start < clip_end:
                words.append(word)
    if not words:
        # Segment-level fallback when Whisper returns no word timings.
        for seg in segments:
            if seg.end > clip_start and seg.start < clip_end:
                seg_words = seg.text.split()
                if not seg_words:
                    continue
                step = max(seg.end - seg.start, 0.1) / len(seg_words)
                for i, text in enumerate(seg_words):
                    words.append(
                        TranscriptWord(
                            start=seg.start + i * step,
                            end=seg.start + (i + 1) * step,
                            text=text,
                        )
                    )

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,{preset['font']},{preset['size']},{_ass_color(preset['primary'])},{_ass_color(preset['highlight'])},{_ass_color(preset['outline'])},&H64000000,-1,0,0,0,100,100,0,0,1,{preset['outline_width']},1,{preset['alignment']},60,60,{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    events: List[str] = []
    max_words = int(preset["max_words"])
    primary = _ass_color(preset["primary"])
    highlight = _ass_color(preset["highlight"])
    for chunk_start in range(0, len(words), max_words):
        chunk = words[chunk_start:chunk_start + max_words]
        for active in chunk:
            start = max(0.0, active.start - clip_start)
            end = max(start + 0.05, min(active.end, clip_end) - clip_start)
            rendered = []
            for word in chunk:
                text = _ass_escape(word.text)
                if preset["uppercase"]:
                    text = text.upper()
                if word is active:
                    rendered.append(f"{{\\c{highlight}}}{text}{{\\c{primary}}}")
                else:
                    rendered.append(text)
            events.append(
                f"Dialogue: 0,{_ass_time(start)},{_ass_time(end)},"
                f"Default,,0,0,0,,{' '.join(rendered)}"
            )
    return header + "\n".join(events) + "\n"
