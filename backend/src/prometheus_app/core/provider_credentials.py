from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path

from cryptography.fernet import Fernet, InvalidToken

SUPPORTED_PROVIDERS = frozenset({"groq", "gemini", "anthropic"})


class CredentialStoreError(Exception):
    """Safe error raised for credential storage and encryption failures."""


class ProviderCredentialStore:
    """Stores user-owned provider credentials encrypted at rest."""

    def __init__(
        self,
        database_path: Path,
        encryption_key: str | None,
    ) -> None:
        self.database_path = Path(database_path)
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        self._fernet: Fernet | None = None

        if encryption_key:
            try:
                self._fernet = Fernet(encryption_key.encode("ascii"))
            except (ValueError, TypeError, UnicodeEncodeError):
                self._fernet = None

        self._initialize()

    @property
    def encryption_available(self) -> bool:
        return self._fernet is not None

    @contextmanager
    def _connect(self):
        connection = sqlite3.connect(self.database_path, timeout=15)
        try:
            connection.row_factory = sqlite3.Row
            connection.execute("PRAGMA foreign_keys = ON")
            connection.execute("PRAGMA journal_mode = WAL")
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    def _initialize(self) -> None:
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS user_provider_credentials (
                    user_id TEXT NOT NULL,
                    provider TEXT NOT NULL,
                    encrypted_secret BLOB NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    updated_at_utc TEXT NOT NULL,
                    PRIMARY KEY (user_id, provider),
                    FOREIGN KEY (user_id) REFERENCES users(user_id)
                        ON DELETE CASCADE
                )
                """
            )

            connection.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_provider_credentials_user
                ON user_provider_credentials(user_id)
                """
            )

    @staticmethod
    def _validate_provider(provider: str) -> str:
        normalized = provider.strip().lower() if isinstance(provider, str) else ""
        if normalized not in SUPPORTED_PROVIDERS:
            raise ValueError("Unsupported provider.")
        return normalized

    @staticmethod
    def _validate_user_id(user_id: str) -> str:
        if not isinstance(user_id, str) or not user_id.strip():
            raise ValueError("A valid account is required.")
        return user_id

    def _require_encryption(self) -> Fernet:
        if self._fernet is None:
            raise CredentialStoreError(
                "Provider credential encryption is unavailable. "
                "Configure a valid encryption key."
            )
        return self._fernet

    def save(
        self,
        user_id: str,
        provider: str,
        secret: str,
    ) -> dict:
        user_id = self._validate_user_id(user_id)
        provider = self._validate_provider(provider)

        if not isinstance(secret, str):
            raise TypeError("A valid provider credential is required.")

        secret = secret.strip()
        if not secret or len(secret) > 4096:
            raise ValueError("Provider credential must contain 1 to 4096 characters.")

        encrypted = self._require_encryption().encrypt(secret.encode("utf-8"))
        now = datetime.now(UTC).isoformat()

        with self._connect() as connection:
            user = connection.execute(
                "SELECT user_id FROM users WHERE user_id = ? AND status = 'active'",
                (user_id,),
            ).fetchone()

            if user is None:
                raise ValueError("Account is unavailable.")

            connection.execute(
                """
                INSERT INTO user_provider_credentials (
                    user_id, provider, encrypted_secret,
                    created_at_utc, updated_at_utc
                )
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(user_id, provider) DO UPDATE SET
                    encrypted_secret = excluded.encrypted_secret,
                    updated_at_utc = excluded.updated_at_utc
                """,
                (user_id, provider, encrypted, now, now),
            )

        return {"provider": provider, "configured": True}

    def get(self, user_id: str, provider: str) -> str | None:
        user_id = self._validate_user_id(user_id)
        provider = self._validate_provider(provider)

        with self._connect() as connection:
            row = connection.execute(
                """
                SELECT encrypted_secret
                FROM user_provider_credentials
                WHERE user_id = ? AND provider = ?
                """,
                (user_id, provider),
            ).fetchone()

        if row is None:
            return None

        fernet = self._require_encryption()
        try:
            return fernet.decrypt(row["encrypted_secret"]).decode("utf-8")
        except (InvalidToken, UnicodeDecodeError) as exc:
            raise CredentialStoreError(
                "Stored provider credential could not be decrypted."
            ) from exc

    def list_configured(self, user_id: str) -> list[dict]:
        user_id = self._validate_user_id(user_id)

        with self._connect() as connection:
            rows = connection.execute(
                """
                SELECT provider, created_at_utc, updated_at_utc
                FROM user_provider_credentials
                WHERE user_id = ?
                ORDER BY provider
                """,
                (user_id,),
            ).fetchall()

        return [
            {
                "provider": row["provider"],
                "configured": True,
                "created_at_utc": row["created_at_utc"],
                "updated_at_utc": row["updated_at_utc"],
            }
            for row in rows
        ]

    def delete(self, user_id: str, provider: str) -> bool:
        user_id = self._validate_user_id(user_id)
        provider = self._validate_provider(provider)

        with self._connect() as connection:
            cursor = connection.execute(
                """
                DELETE FROM user_provider_credentials
                WHERE user_id = ? AND provider = ?
                """,
                (user_id, provider),
            )

        return cursor.rowcount > 0