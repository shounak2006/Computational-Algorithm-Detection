from fastapi.testclient import TestClient
from prometheus_app.main import app


def test_health_route():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["service"] == "PROMETHEUS"


def test_write_endpoint_requires_api_key():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/verification/mvc",
            json={"problem": {"vertices": [0, 1], "edges": [[0, 1]]}, "cover": [0]},
        )
    assert response.status_code == 401


def test_discovery_api_runs_and_persists(monkeypatch, tmp_path):
    monkeypatch.setenv("PROMETHEUS_ENV", "development")
    monkeypatch.setenv("PROMETHEUS_API_KEY", "local-development-key")
    monkeypatch.setenv("PROMETHEUS_DATA_DIR", str(tmp_path))

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/discovery/runs",
            headers={"X-API-Key": "local-development-key"},
            json={
                "problem": {"vertices": [0, 1, 2], "edges": [[0, 1], [1, 2], [0, 2]]},
                "population_size": 4,
                "generations": 1,
                "seed": 4,
            },
        )
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["result"]["evaluated_candidate_count"] == 8
        run_id = data["run_id"]
        read_back = client.get(
            f"/api/v1/discovery/runs/{run_id}", headers={"X-API-Key": "local-development-key"}
        )
        assert read_back.status_code == 200
        assert read_back.json()["run_id"] == run_id


def test_ai_generate_forwards_only_selected_byok_key(monkeypatch):
    from prometheus_app.api import routes

    monkeypatch.setenv("PROMETHEUS_ENV", "development")
    monkeypatch.setenv("PROMETHEUS_API_KEY", "local-development-key")

    captured = {}

    class FakeAIService:
        def __init__(self, settings):
            captured["service_created"] = True

        async def generate(self, **kwargs):
            captured.update(kwargs)
            return {
                "provider": "gemini",
                "model": "test-model",
                "response": "Test response",
                "latency_ms": 12.5,
                "requested_provider": "gemini",
                "fallback_used": False,
                "fallback_reason": None,
            }

    monkeypatch.setattr(routes, "AIService", FakeAIService)

    with TestClient(app) as client:
        # Application authentication remains mandatory.
        unauthorized = client.post(
            "/api/v1/ai/generate",
            json={"provider": "gemini", "prompt": "Test prompt"},
        )
        assert unauthorized.status_code == 401

        response = client.post(
            "/api/v1/ai/generate",
            headers={
                "X-API-Key": "local-development-key",
                "X-Groq-API-Key": "groq-secret-not-selected",
                "X-Gemini-API-Key": "gemini-request-only-secret",
                "X-Anthropic-API-Key": "anthropic-secret-not-selected",
            },
            json={
                "provider": "gemini",
                "prompt": "Test prompt",
                "fallback_enabled": False,
            },
        )

    assert response.status_code == 200, response.text

    data = response.json()
    assert data["provider"] == "gemini"
    assert data["requested_provider"] == "gemini"
    assert data["fallback_used"] is False

    assert captured["provider"] == "gemini"
    assert captured["provider_api_key"] == "gemini-request-only-secret"
    assert captured["fallback_enabled"] is False
    assert captured["prompt"] == "Test prompt"

    # Other providers' keys must not be forwarded.
    assert "groq-secret-not-selected" not in str(captured)
    assert "anthropic-secret-not-selected" not in str(captured)
    assert "gemini-request-only-secret" not in response.text
