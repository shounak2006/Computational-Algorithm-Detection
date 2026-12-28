from fastapi.testclient import TestClient
from prometheus_app.main import app

PASSWORD = "correct-horse-battery"
API_KEY = "local-development-key"


def configure_test_environment(monkeypatch, tmp_path, registration="true"):
    monkeypatch.setenv("PROMETHEUS_ENV", "development")
    monkeypatch.setenv("PROMETHEUS_API_KEY", API_KEY)
    monkeypatch.setenv("PROMETHEUS_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("PROMETHEUS_REGISTRATION_ENABLED", registration)


def register(client, email):
    return client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": PASSWORD},
    )


def test_registration_creates_secure_session_cookies(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        response = register(client, "Alice@example.com")

        assert response.status_code == 201, response.text
        assert response.json()["user"]["email"] == "alice@example.com"
        assert "password_hash" not in response.json()["user"]

        session = client.cookies.get("prometheus_session")
        csrf = client.cookies.get("prometheus_csrf")

        assert session
        assert csrf
        assert session != csrf

        cookie_headers = response.headers.get_list("set-cookie")
        session_cookie = next(
            cookie for cookie in cookie_headers
            if cookie.startswith("prometheus_session=")
        )
        csrf_cookie = next(
            cookie for cookie in cookie_headers
            if cookie.startswith("prometheus_csrf=")
        )

        assert "httponly" in session_cookie.lower()
        assert "httponly" not in csrf_cookie.lower()
        assert "samesite=lax" in session_cookie.lower()
        assert "path=/api/v1" in session_cookie.lower()
        assert "path=/" in csrf_cookie.lower()
        assert "path=/api/v1" not in csrf_cookie.lower()

        me = client.get("/api/v1/auth/me")
        assert me.status_code == 200
        assert me.json()["user"]["email"] == "alice@example.com"


def test_login_and_invalid_credentials(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        created = register(client, "login@example.com")
        assert created.status_code == 201

    with TestClient(app) as client:
        invalid = client.post(
            "/api/v1/auth/login",
            json={"email": "login@example.com", "password": "wrong-password"},
        )
        assert invalid.status_code == 401
        assert invalid.json()["detail"] == "Invalid email or password."

        valid = client.post(
            "/api/v1/auth/login",
            json={"email": "LOGIN@example.com", "password": PASSWORD},
        )
        assert valid.status_code == 200
        assert valid.json()["user"]["email"] == "login@example.com"
        assert client.cookies.get("prometheus_session")
        assert client.get("/api/v1/auth/me").status_code == 200


def test_registration_rejects_duplicates_and_can_be_disabled(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        first = register(client, "duplicate@example.com")
        second = register(client, "DUPLICATE@example.com")

        assert first.status_code == 201
        assert second.status_code == 409

    configure_test_environment(monkeypatch, tmp_path / "disabled", registration="false")

    with TestClient(app) as client:
        response = register(client, "disabled@example.com")
        assert response.status_code == 403



def test_auth_endpoints_reject_untrusted_browser_origin(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/auth/register",
            json={"email": "origin@example.com", "password": PASSWORD},
            headers={"Origin": "https://attacker.example"},
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Request origin is not allowed."


def test_registration_rate_limit_is_enforced(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        for index in range(5):
            response = register(client, f"rate-{index}@example.com")
            assert response.status_code == 201, response.text

        limited = register(client, "rate-six@example.com")
        assert limited.status_code == 429
        assert int(limited.headers["retry-after"]) > 0


def test_login_rate_limit_is_enforced_per_email(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        created = register(client, "login-limit@example.com")
        assert created.status_code == 201

    with TestClient(app) as client:
        for _ in range(8):
            response = client.post(
                "/api/v1/auth/login",
                json={
                    "email": "login-limit@example.com",
                    "password": "incorrect-password",
                },
            )
            assert response.status_code == 401

        limited = client.post(
            "/api/v1/auth/login",
            json={
                "email": "login-limit@example.com",
                "password": "incorrect-password",
            },
        )
        assert limited.status_code == 429
        assert int(limited.headers["retry-after"]) > 0


def test_account_mutations_require_valid_csrf_token(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        created = register(client, "csrf@example.com")
        assert created.status_code == 201

        payload = {
            "problem": {
                "vertices": [0, 1],
                "edges": [[0, 1]],
            }
        }

        missing = client.post("/api/v1/problems/validate", json=payload)
        assert missing.status_code == 403

        csrf = client.cookies.get("prometheus_csrf")
        assert csrf

        valid = client.post(
            "/api/v1/problems/validate",
            json=payload,
            headers={"X-CSRF-Token": csrf},
        )
        assert valid.status_code == 200
        assert valid.json()["valid"] is True


def test_logout_requires_csrf_and_revokes_session(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        created = register(client, "logout@example.com")
        assert created.status_code == 201

        missing = client.post("/api/v1/auth/logout")
        assert missing.status_code == 403

        csrf = client.cookies.get("prometheus_csrf")
        assert csrf

        logged_out = client.post(
            "/api/v1/auth/logout",
            headers={"X-CSRF-Token": csrf},
        )
        assert logged_out.status_code == 204
        assert client.get("/api/v1/auth/me").status_code == 401


def test_discovery_runs_are_isolated_between_accounts_and_system_key(
    monkeypatch, tmp_path
):
    configure_test_environment(monkeypatch, tmp_path)

    discovery_payload = {
        "problem": {
            "vertices": [0, 1, 2],
            "edges": [[0, 1], [1, 2], [0, 2]],
        },
        "population_size": 4,
        "generations": 1,
        "seed": 17,
    }

    with TestClient(app) as alice:
        alice_registration = register(alice, "alice@example.com")
        assert alice_registration.status_code == 201

        created = alice.post(
            "/api/v1/discovery/runs",
            json=discovery_payload,
            headers={"X-CSRF-Token": alice.cookies.get("prometheus_csrf")},
        )
        assert created.status_code == 200, created.text
        run_id = created.json()["run_id"]

        own_run = alice.get(f"/api/v1/discovery/runs/{run_id}")
        assert own_run.status_code == 200

    with TestClient(app) as bob:
        bob_registration = register(bob, "bob@example.com")
        assert bob_registration.status_code == 201

        foreign_run = bob.get(f"/api/v1/discovery/runs/{run_id}")
        assert foreign_run.status_code == 404

        bob_artifacts = bob.get("/api/v1/artifacts")
        assert bob_artifacts.status_code == 200
        assert bob_artifacts.json()["count"] == 0

    with TestClient(app) as system:
        system_run = system.get(
            f"/api/v1/discovery/runs/{run_id}",
            headers={"X-API-Key": API_KEY},
        )
        assert system_run.status_code == 404


def test_account_session_and_system_api_key_cannot_be_mixed(monkeypatch, tmp_path):
    configure_test_environment(monkeypatch, tmp_path)

    with TestClient(app) as client:
        created = register(client, "mixed@example.com")
        assert created.status_code == 201

        response = client.get(
            "/api/v1/auth/me",
            headers={"X-API-Key": API_KEY},
        )
        assert response.status_code == 400