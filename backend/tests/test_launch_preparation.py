import pytest
import pytest_asyncio
import httpx
from unittest.mock import MagicMock, patch

from app.core.config import Settings
from app.core.security import AuthenticatedUser, get_current_user
from app.main import app
from app.services.video_processor import get_ffmpeg_path


@pytest_asyncio.fixture
async def async_client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


def test_cors_origins_accepts_comma_separated_env_value():
    settings = Settings(
        CORS_ORIGINS="https://clipforge.pages.dev,https://example.com"
    )
    assert settings.CORS_ORIGINS == [
        "https://clipforge.pages.dev",
        "https://example.com",
    ]


def test_production_settings_fail_fast_when_incomplete():
    settings = Settings(ENVIRONMENT="production")
    with pytest.raises(RuntimeError, match="Invalid production configuration"):
        settings.validate_production_settings()


def test_ffmpeg_path_uses_configured_executable(monkeypatch):
    from app.services import video_processor

    monkeypatch.setattr(video_processor.settings, "FFMPEG_PATH", "/opt/bin/ffmpeg")
    assert get_ffmpeg_path() == "/opt/bin/ffmpeg"


@pytest.mark.asyncio
async def test_former_mock_endpoints_require_authentication(async_client):
    for method, path in [
        ("GET", "/api/v1/videos/"),
        ("GET", "/api/v1/clips/"),
        ("GET", "/api/v1/clips/clip_1"),
        ("GET", "/api/v1/brand/"),
        ("PUT", "/api/v1/brand/"),
    ]:
        resp = await async_client.request(method, path, json={})
        assert resp.status_code == 401, (method, path, resp.text)


@pytest.mark.asyncio
async def test_brand_kit_persists_to_firestore(async_client):
    user = AuthenticatedUser(uid="user_1", email="user@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: user

    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {
        "userId": "user_1",
        "brandName": "Ayush Creates",
        "primaryColor": "#111111",
        "customVocabulary": ["ClipForge"],
    }
    mock_ref = mock_db.collection.return_value.document.return_value
    mock_ref.get.return_value = mock_doc

    try:
        with patch(
            "app.api.v1.endpoints.brand._get_firestore_client",
            return_value=mock_db,
        ):
            resp = await async_client.put(
                "/api/v1/brand/",
                json={"brand_name": "Ayush Creates", "primary_color": "#111111"},
            )
        assert resp.status_code == 200
        assert resp.json()["data"]["brand_name"] == "Ayush Creates"
        mock_ref.set.assert_called_once()
        saved = mock_ref.set.call_args.args[0]
        assert saved["userId"] == "user_1"
        assert saved["brandName"] == "Ayush Creates"
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_upload_rejects_unsafe_project_id_and_options(async_client):
    user = AuthenticatedUser(uid="user_1", email="user@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        resp = await async_client.post(
            "/api/v1/videos/upload",
            data={"project_id": "../../etc/passwd"},
            files={"file": ("clip.mp4", b"fake", "video/mp4")},
        )
        assert resp.status_code == 400
        resp = await async_client.post(
            "/api/v1/videos/upload",
            data={"aspect_ratio": "21:9"},
            files={"file": ("clip.mp4", b"fake", "video/mp4")},
        )
        assert resp.status_code == 400
        resp = await async_client.post(
            "/api/v1/videos/upload",
            data={"subtitle_preset": "sub_evil"},
            files={"file": ("clip.mp4", b"fake", "video/mp4")},
        )
        assert resp.status_code == 400
    finally:
        app.dependency_overrides.clear()
