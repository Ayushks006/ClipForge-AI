import pytest
import pytest_asyncio
import httpx
from unittest.mock import patch, MagicMock
from app.main import app
from app.core.security import AuthenticatedUser, get_current_user


@pytest_asyncio.fixture
async def async_client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


# --------------------------------------------------------------------------
# 1. Unauthenticated Requests (Must Return HTTP 401)
# --------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_destructive_endpoints_reject_unauthenticated(async_client):
    """Every destructive endpoint must require a valid Firebase token and return 401 if missing."""
    # 1. Cancel Project
    resp = await async_client.post("/api/v1/videos/proj_test_1/cancel")
    assert resp.status_code == 401

    # 2. Delete Project
    resp = await async_client.delete("/api/v1/videos/proj_test_1")
    assert resp.status_code == 401

    # 3. Delete Clip
    resp = await async_client.delete("/api/v1/clips/clip_test_1")
    assert resp.status_code == 401

    # 4. Upload Video
    resp = await async_client.post("/api/v1/videos/upload")
    assert resp.status_code == 401


# --------------------------------------------------------------------------
# 2. Project Cancellation Security (Ownership & 403/404 Enforcement)
# --------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_cancel_project_unauthorized_attacker_blocked(async_client):
    """Attacker cannot cancel another user's video processing job (HTTP 403)."""
    # Victim owns project 'proj_victim'
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {"userId": "victim_uid", "status": "processing"}
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    # Authenticated as attacker
    attacker = AuthenticatedUser(uid="attacker_uid", email="attacker@evil.com")
    app.dependency_overrides[get_current_user] = lambda: attacker

    with patch("app.api.v1.endpoints.videos._get_firestore_client", return_value=mock_db):
        resp = await async_client.post("/api/v1/videos/proj_victim/cancel")
        assert resp.status_code == 403
        assert "Unauthorized" in resp.json()["detail"]

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_cancel_project_not_found(async_client):
    """Attempting to cancel non-existent project returns HTTP 404."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = False
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    user = AuthenticatedUser(uid="user_1", email="user@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: user

    with patch("app.api.v1.endpoints.videos._get_firestore_client", return_value=mock_db):
        resp = await async_client.post("/api/v1/videos/missing_proj/cancel")
        assert resp.status_code == 404
        assert "not found" in resp.json()["detail"].lower()

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_cancel_project_authorized_owner_succeeds(async_client):
    """Legitimate owner can successfully cancel their project (HTTP 200)."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {"userId": "owner_uid", "status": "processing"}
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    owner = AuthenticatedUser(uid="owner_uid", email="owner@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: owner

    with patch("app.api.v1.endpoints.videos._get_firestore_client", return_value=mock_db), \
         patch("app.api.v1.endpoints.videos.cancel_project") as mock_cancel:
        resp = await async_client.post("/api/v1/videos/proj_owner/cancel")
        assert resp.status_code == 200
        assert resp.json()["data"]["status"] == "cancelled"
        mock_cancel.assert_called_once_with("proj_owner")

    app.dependency_overrides.clear()


# --------------------------------------------------------------------------
# 3. Project Deletion Security (Ownership, IDOR prevention & 403/404)
# --------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_delete_project_unauthorized_attacker_blocked(async_client):
    """Attacker cannot delete another user's project (HTTP 403)."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {"userId": "victim_uid", "status": "completed"}
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    attacker = AuthenticatedUser(uid="attacker_uid", email="attacker@evil.com")
    app.dependency_overrides[get_current_user] = lambda: attacker

    with patch("app.api.v1.endpoints.videos._get_firestore_client", return_value=mock_db):
        resp = await async_client.delete("/api/v1/videos/proj_victim")
        assert resp.status_code == 403
        assert "Unauthorized" in resp.json()["detail"]

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_delete_project_ignores_spoofed_query_param(async_client):
    """Passing spoofed ?user_id=victim_uid in query parameter does NOT bypass authorization."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {"userId": "victim_uid", "status": "completed"}
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    attacker = AuthenticatedUser(uid="attacker_uid", email="attacker@evil.com")
    app.dependency_overrides[get_current_user] = lambda: attacker

    with patch("app.api.v1.endpoints.videos._get_firestore_client", return_value=mock_db):
        resp = await async_client.delete("/api/v1/videos/proj_victim?user_id=victim_uid")
        assert resp.status_code == 403

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_delete_project_not_found(async_client):
    """Attempting to delete non-existent project returns HTTP 404."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = False
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    user = AuthenticatedUser(uid="user_1", email="user@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: user

    with patch("app.api.v1.endpoints.videos._get_firestore_client", return_value=mock_db):
        resp = await async_client.delete("/api/v1/videos/missing_proj")
        assert resp.status_code == 404

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_delete_project_authorized_owner_succeeds(async_client):
    """Legitimate owner can delete their own project and media (HTTP 200)."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {"userId": "owner_uid", "status": "completed"}
    mock_proj_ref = MagicMock()
    mock_proj_ref.get.return_value = mock_doc
    mock_db.collection.return_value.document.return_value = mock_proj_ref
    mock_db.collection.return_value.where.return_value.where.return_value.stream.return_value = []

    owner = AuthenticatedUser(uid="owner_uid", email="owner@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: owner

    with patch("app.api.v1.endpoints.videos._get_firestore_client", return_value=mock_db), \
         patch("app.api.v1.endpoints.videos.cancel_project"), \
         patch("app.api.v1.endpoints.videos.cleanup_project_files", return_value=2):
        resp = await async_client.delete("/api/v1/videos/proj_owner")
        assert resp.status_code == 200
        assert resp.json()["data"]["status"] == "deleted"
        mock_proj_ref.delete.assert_called_once()

    app.dependency_overrides.clear()


# --------------------------------------------------------------------------
# 4. Clip Deletion Security (Ownership, IDOR prevention & 403/404)
# --------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_delete_clip_unauthorized_attacker_blocked(async_client):
    """Attacker cannot delete another user's generated clip (HTTP 403)."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {"userId": "victim_uid", "videoUrl": "http://localhost:8000/media/clips/c1.mp4"}
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    attacker = AuthenticatedUser(uid="attacker_uid", email="attacker@evil.com")
    app.dependency_overrides[get_current_user] = lambda: attacker

    with patch("app.api.v1.endpoints.clips._get_firestore_client", return_value=mock_db):
        resp = await async_client.delete("/api/v1/clips/clip_victim")
        assert resp.status_code == 403
        assert "Unauthorized" in resp.json()["detail"]

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_delete_clip_ignores_spoofed_query_param(async_client):
    """Spoofed ?user_id=victim_uid does NOT grant access to delete victim's clip."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {"userId": "victim_uid", "videoUrl": "http://localhost:8000/media/clips/c1.mp4"}
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    attacker = AuthenticatedUser(uid="attacker_uid", email="attacker@evil.com")
    app.dependency_overrides[get_current_user] = lambda: attacker

    with patch("app.api.v1.endpoints.clips._get_firestore_client", return_value=mock_db):
        resp = await async_client.delete("/api/v1/clips/clip_victim?user_id=victim_uid")
        assert resp.status_code == 403

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_delete_clip_not_found(async_client):
    """Attempting to delete non-existent clip returns HTTP 404."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = False
    mock_db.collection.return_value.document.return_value.get.return_value = mock_doc

    user = AuthenticatedUser(uid="user_1", email="user@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: user

    with patch("app.api.v1.endpoints.clips._get_firestore_client", return_value=mock_db):
        resp = await async_client.delete("/api/v1/clips/missing_clip")
        assert resp.status_code == 404

    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_delete_clip_authorized_owner_succeeds(async_client):
    """Legitimate owner can delete their own clip (HTTP 200) and remove media."""
    mock_db = MagicMock()
    mock_doc = MagicMock()
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {
        "userId": "owner_uid",
        "videoUrl": "http://localhost:8000/media/clips/proj_1_clip_1.mp4",
    }
    mock_clip_ref = MagicMock()
    mock_clip_ref.get.return_value = mock_doc
    mock_db.collection.return_value.document.return_value = mock_clip_ref

    owner = AuthenticatedUser(uid="owner_uid", email="owner@clipforge.ai")
    app.dependency_overrides[get_current_user] = lambda: owner

    with patch("app.api.v1.endpoints.clips._get_firestore_client", return_value=mock_db), \
         patch("app.api.v1.endpoints.clips.delete_clip_media", return_value=True) as mock_del_media:
        resp = await async_client.delete("/api/v1/clips/clip_owner")
        assert resp.status_code == 200
        mock_del_media.assert_called_once_with("http://localhost:8000/media/clips/proj_1_clip_1.mp4")
        mock_clip_ref.delete.assert_called_once()

    app.dependency_overrides.clear()
