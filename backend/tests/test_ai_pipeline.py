import os
import sys
import types
from unittest.mock import MagicMock, patch

import pytest

from app.services import ai_pipeline, video_processor
from app.services.ai_pipeline import (
    PipelineError,
    TranscriptSegment,
    TranscriptWord,
    build_ass_subtitles,
    parse_gemini_response,
    select_clips_heuristic,
    select_clips_with_gemini,
    transcribe_audio,
    validate_candidates,
)


def make_segments():
    texts = [
        (0.0, 10.0, "Welcome back to the show everyone today we talk about startups."),
        (10.0, 25.0, "How do you avoid the biggest mistake founders make? You talk to users first."),
        (25.0, 45.0, "The secret is simple actually. Never build in silence because feedback is the truth."),
        (45.0, 70.0, "Then we discuss pricing, hiring, marketing channels and long term growth plans."),
        (70.0, 95.0, "Finally remember this important lesson. Start small, learn fast, and keep shipping."),
    ]
    segments = []
    for start, end, text in texts:
        words = text.split()
        step = (end - start) / len(words)
        segments.append(TranscriptSegment(
            start=start, end=end, text=text,
            words=[
                TranscriptWord(start + i * step, start + (i + 1) * step, w, 0.9)
                for i, w in enumerate(words)
            ],
        ))
    return segments


def test_parse_gemini_response_strips_code_fences():
    raw = parse_gemini_response('```json\n{"clips": [{"start": 1, "end": 20}]}\n```')
    assert raw == [{"start": 1, "end": 20}]
    with pytest.raises(PipelineError):
        parse_gemini_response("not json")


def test_validate_candidates_clamps_and_dedupes():
    segments = make_segments()
    candidates = validate_candidates(
        [
            {"start": -5, "end": 500, "title": "Big moment", "score": 140},
            {"start": 2, "end": 40, "title": "Duplicate overlap"},
            {"start": 70, "end": 95, "score": "bad"},
        ],
        segments, duration=95.0, clip_count=3,
        min_seconds=15, max_seconds=60, score_source="gemini",
    )
    assert len(candidates) == 2
    assert candidates[0].start == 0.0
    assert candidates[0].end == 60.0
    assert candidates[0].score == 100.0
    assert candidates[0].score_source == "gemini"
    assert "Welcome back" in candidates[0].transcript
    # Missing title falls back to real transcript words, invalid score -> None
    assert candidates[1].title.startswith("Finally remember")
    assert candidates[1].score is None


def test_heuristic_selection_uses_real_transcript():
    candidates = select_clips_heuristic(make_segments(), duration=95.0, clip_count=2)
    assert 1 <= len(candidates) <= 2
    for c in candidates:
        assert c.score_source == "transcript-heuristic"
        assert c.transcript
        assert c.title
        assert 0 <= c.start < c.end <= 95.0


def test_build_ass_subtitles_word_timing_and_highlight():
    ass = build_ass_subtitles(
        make_segments(), clip_start=10.0, clip_end=25.0,
        preset_id="sub_hormozi", aspect_ratio="9:16",
    )
    assert "PlayResX: 1080" in ass
    assert "Dialogue: 0,0:00:00.00" in ass
    assert "HOW" in ass  # uppercase preset, offset to clip start
    assert "\\c&H" in ass  # highlight colour override


def test_transcribe_audio_with_fake_whisper(monkeypatch):
    fake_word = types.SimpleNamespace(start=0.0, end=0.5, word=" Hello", probability=0.98)
    fake_seg = types.SimpleNamespace(start=0.0, end=1.0, text=" Hello world", words=[fake_word])
    fake_info = types.SimpleNamespace(language="en")

    class FakeWhisperModel:
        def __init__(self, *args, **kwargs):
            pass

        def transcribe(self, path, **kwargs):
            assert kwargs["word_timestamps"] is True
            return iter([fake_seg]), fake_info

    fake_module = types.ModuleType("faster_whisper")
    fake_module.WhisperModel = FakeWhisperModel
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_module)
    monkeypatch.setattr(ai_pipeline, "_whisper_model", None)
    monkeypatch.setattr(ai_pipeline, "_whisper_model_key", None)

    segments = transcribe_audio("audio.wav")
    assert segments[0].text == "Hello world"
    assert segments[0].words[0].text == "Hello"


def test_gemini_selection_with_fake_client(monkeypatch):
    class FakeModels:
        def generate_content(self, model, contents, config):
            assert "How do you avoid" in contents
            return types.SimpleNamespace(text='{"clips": [{"start": 10, "end": 45, '
                '"title": "Avoid this founder mistake", "hook": "How do you avoid it?", '
                '"description": "Talk to users first.", "reason": "Clear hook", "score": 87, '
                '"suggested_titles": ["Avoid this founder mistake"], '
                '"suggested_captions": {"youtube": "Talk to users first #shorts"}, '
                '"suggested_hashtags": ["startups"]}]}')

    class FakeClient:
        def __init__(self, api_key):
            assert api_key == "test-key"
            self.models = FakeModels()

    fake_genai = types.ModuleType("genai")
    fake_genai.Client = FakeClient
    fake_google = types.ModuleType("google")
    fake_google.genai = fake_genai
    monkeypatch.setitem(sys.modules, "google", fake_google)
    monkeypatch.setitem(sys.modules, "google.genai", fake_genai)

    candidates = select_clips_with_gemini(
        make_segments(), duration=95.0, source_title="Startup talk",
        api_key="test-key",
    )
    assert candidates[0].title == "Avoid this founder mistake"
    assert candidates[0].score == 87.0
    assert candidates[0].score_source == "gemini"
    assert candidates[0].suggested_hashtags == ["#startups"]


def _mock_db():
    db = MagicMock()
    project_doc = MagicMock()
    project_doc.exists = True
    project_doc.to_dict.return_value = {"status": "processing"}
    db.collection.return_value.document.return_value.get.return_value = project_doc
    clip_ref = MagicMock()
    clip_ref.id = "clip_doc_1"
    db.collection.return_value.add.return_value = (None, clip_ref)
    return db


def test_process_local_video_end_to_end_mocked(tmp_path):
    source = tmp_path / "proj_test_source.mp4"
    source.write_bytes(b"fake-video")
    segments = make_segments()
    db = _mock_db()

    def fake_cut(**kwargs):
        assert kwargs["subtitle_path"].endswith(".ass")
        assert os.path.exists(kwargs["subtitle_path"])
        with open(kwargs["output_path"], "wb") as fh:
            fh.write(b"clip")
        return True

    with patch.object(video_processor, "_get_firestore_client", return_value=db), \
         patch.object(video_processor, "probe_video",
                      return_value={"duration": 95.0, "width": 1920, "height": 1080, "has_audio": True}), \
         patch.object(video_processor, "extract_audio", return_value=str(tmp_path / "a.wav")), \
         patch.object(video_processor, "transcribe_audio", return_value=segments), \
         patch.object(video_processor, "cut_and_reframe_clip", side_effect=fake_cut), \
         patch.object(video_processor.settings, "GEMINI_API_KEY", ""):
        clips = video_processor.process_local_video(
            str(source), "proj_test", user_id="user_1",
            original_title="Startup talk.mp4",
        )

    assert clips
    clip_doc = db.collection.return_value.add.call_args.args[0]
    assert "viralScore" not in clip_doc
    assert clip_doc["transcript"]
    assert clip_doc["selectionMethod"] == "transcript-heuristic"
    assert clip_doc["aiScore"] is not None
    # Project marked completed with stage updates along the way
    set_calls = [c.args[0] for c in db.collection.return_value.document.return_value.set.call_args_list]
    stages = [c.get("processingStage") for c in set_calls]
    assert "transcribing" in stages and "rendering" in stages
    assert set_calls[-1]["status"] == "completed"


def test_process_local_video_failure_is_reported(tmp_path):
    source = tmp_path / "proj_fail_source.mp4"
    source.write_bytes(b"fake-video")
    db = _mock_db()
    with patch.object(video_processor, "_get_firestore_client", return_value=db), \
         patch.object(video_processor, "probe_video",
                      return_value={"duration": 30.0, "width": 640, "height": 360, "has_audio": False}):
        clips = video_processor.process_local_video(
            str(source), "proj_fail", user_id="user_1",
        )
    assert clips == []
    set_calls = [c.args[0] for c in db.collection.return_value.document.return_value.set.call_args_list]
    assert set_calls[-1]["status"] == "failed"
    assert "no audio track" in set_calls[-1]["errorMessage"]
