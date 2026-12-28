import sqlite3

import pytest
from cryptography.fernet import Fernet
from prometheus_app.core.auth import AuthStore
from prometheus_app.core.provider_credentials import (
    CredentialStoreError,
    ProviderCredentialStore,
)


@pytest.fixture
def credential_environment(tmp_path):
    database_path = tmp_path / "prometheus.sqlite3"
    auth = AuthStore(database_path)

    alice = auth.register("alice@example.com", "Alice-Secure-Password-123")
    bob = auth.register("bob@example.com", "Bob-Secure-Password-456")

    key = Fernet.generate_key().decode("ascii")
    store = ProviderCredentialStore(database_path, key)

    return database_path, alice, bob, key, store


def test_credentials_are_encrypted_at_rest(credential_environment):
    database_path, alice, _, _, store = credential_environment
    secret = "test-groq-secret-do-not-store-plaintext"

    result = store.save(alice["user_id"], "groq", secret)

    assert result == {"provider": "groq", "configured": True}
    assert store.get(alice["user_id"], "groq") == secret

    with sqlite3.connect(database_path) as connection:
        row = connection.execute(
            """
            SELECT encrypted_secret
            FROM user_provider_credentials
            WHERE user_id = ? AND provider = 'groq'
            """,
            (alice["user_id"],),
        ).fetchone()

    assert row is not None
    assert isinstance(row[0], bytes)
    assert secret.encode("utf-8") not in row[0]


def test_credentials_are_isolated_between_accounts(credential_environment):
    _, alice, bob, _, store = credential_environment

    store.save(alice["user_id"], "groq", "alice-groq-secret")
    store.save(bob["user_id"], "groq", "bob-groq-secret")

    assert store.get(alice["user_id"], "groq") == "alice-groq-secret"
    assert store.get(bob["user_id"], "groq") == "bob-groq-secret"

    alice_status = store.list_configured(alice["user_id"])
    bob_status = store.list_configured(bob["user_id"])

    assert [item["provider"] for item in alice_status] == ["groq"]
    assert [item["provider"] for item in bob_status] == ["groq"]
    assert "alice-groq-secret" not in str(alice_status)
    assert "bob-groq-secret" not in str(bob_status)


def test_deleting_credentials_only_affects_selected_account(
    credential_environment,
):
    _, alice, bob, _, store = credential_environment

    store.save(alice["user_id"], "gemini", "alice-gemini-secret")
    store.save(bob["user_id"], "gemini", "bob-gemini-secret")

    assert store.delete(alice["user_id"], "gemini") is True
    assert store.delete(alice["user_id"], "gemini") is False

    assert store.get(alice["user_id"], "gemini") is None
    assert store.get(bob["user_id"], "gemini") == "bob-gemini-secret"


def test_missing_encryption_key_fails_closed(credential_environment):
    database_path, alice, _, _, _ = credential_environment
    store = ProviderCredentialStore(database_path, None)

    assert store.encryption_available is False

    with pytest.raises(CredentialStoreError):
        store.save(alice["user_id"], "groq", "secret-value")


def test_incorrect_encryption_key_cannot_decrypt_credentials(
    credential_environment,
):
    database_path, alice, _, correct_key, _ = credential_environment

    original_store = ProviderCredentialStore(database_path, correct_key)
    original_store.save(alice["user_id"], "anthropic", "anthropic-secret")

    wrong_key = Fernet.generate_key().decode("ascii")
    wrong_store = ProviderCredentialStore(database_path, wrong_key)

    with pytest.raises(CredentialStoreError):
        wrong_store.get(alice["user_id"], "anthropic")


def test_unsupported_providers_are_rejected(credential_environment):
    _, alice, _, _, store = credential_environment

    with pytest.raises(ValueError):
        store.save(alice["user_id"], "ollama", "not-supported")

    with pytest.raises(ValueError):
        store.get(alice["user_id"], "unknown")


def test_inactive_or_unknown_accounts_cannot_save_credentials(
    credential_environment,
):
    _, _, _, _, store = credential_environment

    with pytest.raises(ValueError):
        store.save("nonexistent-user", "groq", "secret-value")