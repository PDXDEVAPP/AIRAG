import os
import tempfile
import json
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_register_local_model_file(tmp_path):
    # create a fake model file
    model_file = tmp_path / "fake.onnx"
    model_file.write_text("dummy")

    payload = {
        "name": "TestCam",
        "stream_url": "0",
        "mode": "mock",
        "fps": 2,
        "model_path": str(model_file)
    }

    resp = client.post("/api/cameras", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert "camera" in data
    cam = data["camera"]
    assert cam["name"] == "TestCam"
    assert cam["model_path"] == str(model_file)
    # model_ready may be false if onnxruntime isn't available, but the field should exist
    assert "model_ready" in cam


def test_list_and_snapshot(tmp_path):
    # Register camera without model_path
    payload = {"name": "ListCam", "stream_url": "0", "mode": "mock", "fps": 1}
    resp = client.post("/api/cameras", json=payload)
    assert resp.status_code == 200
    cam = resp.json()["camera"]
    cam_id = cam["id"]

    # List cameras
    resp = client.get("/api/cameras")
    assert resp.status_code == 200
    data = resp.json()
    assert "cameras" in data
    assert any(c["id"] == cam_id for c in data["cameras"]) 

    # Snapshot should return snapshot and model fields
    resp = client.get(f"/api/cameras/{cam_id}/snapshot")
    assert resp.status_code == 200
    snap = resp.json()
    assert "snapshot" in snap
    assert "model_path" in snap
    assert "model_ready" in snap
