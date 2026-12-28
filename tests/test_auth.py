import hashlib
import sqlite3

import pytest
from prometheus_app.core.auth import AuthStore


@pytest.fixture
def auth_store(tmp_path):
    return AuthStore(tmp_path / "auth-test.sqlite3")


def test_register_normalizes_email_and_authenticates(auth_store):
    user = auth_store.register(
        "  Beta.User@Example.com  ",
        "a-strong-test-password-123",
    )

    assert user["email"] == "beta.user@example.com"
    authenticated = auth_store.authenticate(
        "BETA.USER@example.com",
        "a-strong-test-password-123",
    )
    assert authenticated["user_id"] == user["user_id"]


def test_duplicate_email_is_rejected_case_insensitively(auth_store):
    auth_store.register("beta@example.com", "a-strong-test-password-123")

    with pytest.raises(ValueError, match="already exists"):
        auth_store.register("BETA@example.com", "another-strong-password")


@pytest.mark.parametrize(
    "email,password",
    [
        ("invalid-email", "a-strong-test-password-123"),
        ("valid@example.com", "short"),
        ("valid@example.com", "x" * 1025),
    ],
)
def test_invalid_registration_is_rejected(auth_store, email, password):
    with pytest.raises(ValueError):
        auth_store.register(email, password)


def test_invalid_login_returns_no_user(auth_store):
    auth_store.register("beta@example.com", "a-strong-test-password-123")

    assert auth_store.authenticate(
        "beta@example.com", "incorrect-password"
    ) is None
    assert auth_store.authenticate(
        "unknown@example.com", "incorrect-password"
    ) is None
    assert auth_store.authenticate(
        "not-an-email", "incorrect-password"
    ) is None


def test_password_and_session_tokens_are_not_stored_in_plaintext(
    auth_store,
    tmp_path,
):
    password = "a-strong-test-password-123"
    user = auth_store.register("beta@example.com", password)
    session_token, csrf_token = auth_store.create_session(user["user_id"])

    with sqlite3.connect(tmp_path / "auth-test.sqlite3") as connection:
        password_hash = connection.execute(
            "SELECT password_hash FROM users WHERE user_id = ?",
            (user["user_id"],),
        ).fetchone()[0]

        session_hash = connection.execute(
            "SELECT session_token_hash FROM user_sessions WHERE user_id = ?",
            (user["user_id"],),
        ).fetchone()[0]

        csrf_hash = connection.execute(
            "SELECT csrf_token_hash FROM user_sessions WHERE user_id = ?",
            (user["user_id"],),
        ).fetchone()[0]

    assert password_hash != password
    assert password_hash.startswith("$argon2")
    assert session_hash == hashlib.sha256(session_token.encode()).hexdigest()
    assert csrf_hash == hashlib.sha256(csrf_token.encode()).hexdigest()
    assert session_token not in session_hash
    assert csrf_token not in csrf_hash


def test_session_lookup_and_csrf_validation(auth_store):
    user = auth_store.register("beta@example.com", "a-strong-test-password-123")
    session_token, csrf_token = auth_store.create_session(user["user_id"])

    session_user = auth_store.get_user_for_session(session_token)
    assert session_user["user_id"] == user["user_id"]

    assert auth_store.verify_csrf(session_token, csrf_token)
    assert not auth_store.verify_csrf(session_token, "wrong-token")
    assert not auth_store.verify_csrf(session_token, None)


def test_revoked_session_cannot_authenticate_or_pass_csrf(auth_store):
    user = auth_store.register("beta@example.com", "a-strong-test-password-123")
    session_token, csrf_token = auth_store.create_session(user["user_id"])

    auth_store.revoke_session(session_token)

    assert auth_store.get_user_for_session(session_token) is None
    assert not auth_store.verify_csrf(session_token, csrf_token)


def test_expired_session_cannot_authenticate_or_pass_csrf(
    auth_store,
    tmp_path,
):
    user = auth_store.register("beta@example.com", "a-strong-test-password-123")
    session_token, csrf_token = auth_store.create_session(user["user_id"])

    with sqlite3.connect(tmp_path / "auth-test.sqlite3") as connection:
        connection.execute(
            """
            UPDATE user_sessions
            SET expires_at_utc = '2000-01-01T00:00:00+00:00'
            WHERE session_token_hash = ?
            """,
            (hashlib.sha256(session_token.encode()).hexdigest(),),
        )

    assert auth_store.get_user_for_session(session_token) is None
    assert not auth_store.verify_csrf(session_token, csrf_token)


def test_unknown_user_cannot_create_session(auth_store):
    with pytest.raises(ValueError, match="unavailable"):
        auth_store.create_session("unknown-user-id")