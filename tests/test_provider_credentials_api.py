from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from prometheus_app.main import app

PASSWORD = "correct-horse-battery"
SYSTEM_API_KEY = "local-development-key"


def configure_test_environment(monkeypatch, tmp_path):
    monkeypatch.setenv("PROMETHEUS_ENV", "development")
    monkeypatch.setenv("PROMETHEUS_API_KEY", SYSTEM_API_KEY)
    monkeypatch.setenv("PROMETHEUS_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("PROMETHEUS_REGISTRATION_ENABLED", "true")
    monkeypatch.setenv(
        "PROMETHEUS_CREDENTIAL_ENCRYPTION_KEY",
        Fernet.generate_key().decode("ascii"),
    )


def register(client, email):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": PASSWORD},
    )
    assert response.status_code == 201, response.text
    return response


def csrf_headers(client):
    token = client.cookies.get("prometheus_csrf")
    assert token
    return {"X-CSRF-Token": token}


def save_credential(client, provider="groq", secret="user-groq-secret"):
    return client.put(
        f"/api/v1/ai/credentials/{provider}",
        json={"api_key": secret},
        headers=csrf_headers(client),
    )


def test_credential_crud_is_account_scoped_and_never_returns_secrets(
    monkeypatch, tmp_path
):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as alice:
        register(alice, "alice@example.com")

        saved = save_credential(alice)
        assert saved.status_code == 200, saved.text
        assert saved.json() == {"provider": "groq", "configured": True}
        assert "user-groq-secret" not in saved.text

        listed = alice.get("/api/v1/ai/credentials")
        assert listed.status_code == 200
        alice_groq = next(
            item
            for item in listed.json()["providers"]
            if item["provider"] == "groq"
        )
        assert alice_groq["configured"] is True
        assert "user-groq-secret" not in listed.text

        with TestClient(app) as bob:
            register(bob, "bob@example.com")

            bob_listed = bob.get("/api/v1/ai/credentials")
            assert bob_listed.status_code == 200
            bob_groq = next(
                item
                for item in bob_listed.json()["providers"]
                if item["provider"] == "groq"
            )
            assert bob_groq["configured"] is False

            bob_delete = bob.delete(
                "/api/v1/ai/credentials/groq",
                headers=csrf_headers(bob),
            )
            assert bob_delete.status_code == 200
            assert bob_delete.json()["deleted"] is False

        deleted = alice.delete(
            "/api/v1/ai/credentials/groq",
            headers=csrf_headers(alice),
        )
        assert deleted.status_code == 200
        assert deleted.json() == {"provider": "groq", "deleted": True}

        after_delete = alice.get("/api/v1/ai/credentials")
        alice_groq_after = next(
            item
            for item in after_delete.json()["providers"]
            if item["provider"] == "groq"
        )
        assert alice_groq_after["configured"] is False


def test_credential_mutations_require_csrf_and_system_key_is_rejected(
    monkeypatch, tmp_path
):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        register(client, "csrf@example.com")

        missing_csrf = client.put(
            "/api/v1/ai/credentials/groq",
            json={"api_key": "user-groq-secret"},
        )
        assert missing_csrf.status_code == 403

        missing_delete_csrf = client.delete(
            "/api/v1/ai/credentials/groq",
        )
        assert missing_delete_csrf.status_code == 403

    with TestClient(app) as system_client:
        headers = {"X-API-Key": SYSTEM_API_KEY}

        listing = system_client.get(
            "/api/v1/ai/credentials",
            headers=headers,
        )
        assert listing.status_code == 403

        saving = system_client.put(
            "/api/v1/ai/credentials/groq",
            json={"api_key": "system-must-not-save-this"},
            headers=headers,
        )
        assert saving.status_code == 403


def test_account_ai_generation_uses_saved_key_and_disables_fallback(
    monkeypatch, tmp_path
):
    configure_test_environment(monkeypatch, tmp_path)
    monkeypatch.setenv("GROQ_API_KEY", "server-side-groq-secret")

    captured = {}

    class FakeAIService:
        def __init__(self, settings):
            self.settings = settings

        async def generate(self, **kwargs):
            captured["settings"] = self.settings
            captured["kwargs"] = kwargs
            return {
                "provider": kwargs["provider"],
                "model": kwargs["model"] or "test-model",
                "response": "Mocked response",
                "latency_ms": 1.0,
                "requested_provider": kwargs["provider"],
                "fallback_used": False,
                "fallback_reason": None,
            }

    monkeypatch.setattr(
        "prometheus_app.api.routes.AIService",
        FakeAIService,
    )

    with TestClient(app) as client:
        register(client, "ai-user@example.com")

        saved = save_credential(
            client,
            provider="groq",
            secret="personal-groq-secret",
        )
        assert saved.status_code == 200

        response = client.post(
            "/api/v1/ai/generate",
            json={
                "provider": "groq",
                "prompt": "Explain binary search.",
                "fallback_enabled": True,
            },
            headers={
                **csrf_headers(client),
                "X-Groq-API-Key": "attacker-controlled-header-key",
            },
        )

        assert response.status_code == 200, response.text
        assert response.json()["response"] == "Mocked response"

    settings = captured["settings"]
    kwargs = captured["kwargs"]

    assert settings.groq_api_key == "personal-groq-secret"
    assert settings.gemini_api_key == ""
    assert settings.anthropic_api_key == ""
    assert settings.ollama_base_url == ""
    assert settings.ollama_model == ""
    assert settings.fallback_enabled is False

    assert kwargs["provider_api_key"] == "personal-groq-secret"
    assert kwargs["fallback_enabled"] is False
    assert kwargs["provider"] == "groq"


def test_account_ai_rejects_ollama_and_filters_provider_catalog(
    monkeypatch, tmp_path
):
    configure_test_environment(monkeypatch, tmp_path)

    class FakeAIService:
        def __init__(self, settings):
            self.settings = settings

        def provider_catalog(self):
            return {
                "default_provider": self.settings.default_provider,
                "providers": [
                    {"id": "groq", "configured": False},
                    {"id": "gemini", "configured": False},
                    {"id": "anthropic", "configured": False},
                    {"id": "ollama", "configured": True},
                ],
            }

    monkeypatch.setattr(
        "prometheus_app.api.routes.AIService",
        FakeAIService,
    )

    with TestClient(app) as client:
        register(client, "provider-user@example.com")

        catalog = client.get("/api/v1/ai/providers")
        assert catalog.status_code == 200
        provider_ids = {
            item["id"] for item in catalog.json()["providers"]
        }
        assert provider_ids == {"groq", "gemini", "anthropic"}
        assert "ollama" not in provider_ids

        rejected = client.post(
            "/api/v1/ai/generate",
            json={
                "provider": "ollama",
                "prompt": "Test",
            },
            headers=csrf_headers(client),
        )
        assert rejected.status_code == 403