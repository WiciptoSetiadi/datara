"""Uji dokumentasi Swagger/OpenAPI dan kompatibilitas endpoint REST API."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app  # noqa: E402


@pytest.fixture()
def client():
    app = create_app()
    app.config.update(TESTING=True)
    with app.test_client() as test_client:
        yield test_client


def _spec(client):
    response = client.get("/apispec_1.json")
    assert response.status_code == 200
    return response.get_json()


def test_swagger_ui_returns_200(client):
    response = client.get("/apidocs/")
    assert response.status_code == 200
    html = response.get_data(as_text=True).lower()
    assert "swagger" in html


def test_openapi_spec_metadata_dan_paths(client):
    spec = _spec(client)
    assert spec["info"]["title"] == "Reza Catering AI Service API (Asah 2026)"
    assert spec["info"]["version"] == "1.0.0"
    assert "Hybrid Click-Item Recommender" in spec["info"]["description"]
    assert "RAG" in spec["info"]["description"]

    tags = {tag["name"] for tag in spec.get("tags", [])}
    assert {"Health", "Catalog", "Recommendation", "Chatbot"}.issubset(tags)

    paths = spec["paths"]
    assert {"get"} <= set(paths["/api/health"])
    assert {"get"} <= set(paths["/api/katalog"])
    assert {"get", "post"} <= set(paths["/api/recommendations"])
    assert {"post"} <= set(paths["/api/chat"])


def test_openapi_spec_dokumentasi_endpoint_lengkap(client):
    spec = _spec(client)
    paths = spec["paths"]

    health = paths["/api/health"]["get"]
    assert "Health" in health["tags"]
    assert "200" in health["responses"]

    katalog = paths["/api/katalog"]["get"]
    assert "Catalog" in katalog["tags"]
    names = {param["name"] for param in katalog.get("parameters", [])}
    assert {"q", "kelompok", "kategori", "limit"} <= names
    assert {"200", "400"} <= set(katalog["responses"])

    recommendations_get = paths["/api/recommendations"]["get"]
    assert "Recommendation" in recommendations_get["tags"]
    get_names = {
        param["name"] for param in recommendations_get.get("parameters", [])
    }
    assert {"item", "clicked_items", "top_k", "decay"} <= get_names
    assert {"200", "400", "503"} <= set(recommendations_get["responses"])

    recommendations_post = paths["/api/recommendations"]["post"]
    assert "Recommendation" in recommendations_post["tags"]
    assert {"200", "400", "503"} <= set(recommendations_post["responses"])
    rec_body = json.dumps(recommendations_post)
    assert "clicked_items" in rec_body
    assert "Paket Spesial 1" in rec_body
    assert "Batagor" in rec_body

    chat = paths["/api/chat"]["post"]
    assert "Chatbot" in chat["tags"]
    assert {"200", "400", "503"} <= set(chat["responses"])
    chat_body = json.dumps(chat)
    assert "message" in chat_body
    assert "history" in chat_body
    assert "Reza Catering" in chat_body


def test_endpoint_lama_tetap_kompatibel(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    health_data = health.get_json()
    assert health_data["status"] == "ok"
    assert health_data["metadata"]["catalog_period"] == "2027"

    katalog = client.get(
        "/api/katalog?kelompok=Menu%20Joglo&q=sup&limit=2"
    )
    assert katalog.status_code == 200
    katalog_data = katalog.get_json()
    assert katalog_data["total"] == len(katalog_data["items"]) <= 2

    recommendations = client.post(
        "/api/recommendations",
        json={"clicked_items": ["Paket Spesial 1", "Batagor"], "top_k": 6, "decay": 0.7},
    )
    assert recommendations.status_code == 200
    rec_data = recommendations.get_json()
    assert rec_data["mode"] == "session_hybrid"
    assert set(rec_data) >= {
        "clicked_items",
        "session_recommendations",
        "similar_items",
        "frequently_ordered_together",
    }

    invalid_rec = client.post(
        "/api/recommendations", json={"clicked_items": "Batagor"}
    )
    assert invalid_rec.status_code == 400
    assert "error" in invalid_rec.get_json()

    invalid_chat = client.post("/api/chat", json={"message": ""})
    assert invalid_chat.status_code == 400
    assert invalid_chat.get_json()["error"] == "invalid_message"
    assert "message" in invalid_chat.get_json()
