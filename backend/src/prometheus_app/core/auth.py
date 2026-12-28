from __future__ import annotations

import hashlib
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from math import ceil
from pathlib import Path

from pwdlib import PasswordHash


class AuthStore:
    """SQLite-backed account and opaque-session storage."""

    SESSION_HOURS = 12
    MIN_PASSWORD_LENGTH = 12
    MAX_PASSWORD_LENGTH = 1024

    def __init__(self, database_path: Path):
        self.database_path = Path(database_path)
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        self.password_hasher = PasswordHash.recommended()
        self._dummy_password_hash = self.password_hasher.hash(
            "PROMETHEUS-invalid-login-timing-only"
        )
        self._initialize()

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
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    user_id TEXT PRIMARY KEY,
                    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                    password_hash TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'active',
                    created_at_utc TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS user_sessions (
                    session_token_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    csrf_token_hash TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    expires_at_utc TEXT NOT NULL,
                    revoked_at_utc TEXT,
                    FOREIGN KEY(user_id) REFERENCES users(user_id)
                        ON DELETE CASCADE
                );

                CREATE INDEX IF NOT EXISTS idx_user_sessions_user
                    ON user_sessions(user_id);

                CREATE INDEX IF NOT EXISTS idx_user_sessions_expiry
                    ON user_sessions(expires_at_utc);

                CREATE TABLE IF NOT EXISTS auth_rate_limits (
                    key_hash TEXT PRIMARY KEY,
                    window_started_at TEXT NOT NULL,
                    attempt_count INTEGER NOT NULL
                );
                """
            )

    @staticmethod
    def _now() -> datetime:
        return datetime.now(UTC)

    @staticmethod
    def _token_hash(token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    @staticmethod
    def _public_user(row: sqlite3.Row) -> dict:
        return {
            "user_id": row["user_id"],
            "email": row["email"],
            "created_at_utc": row["created_at_utc"],
        }

    @staticmethod
    def normalize_email(email: str) -> str:
        normalized = email.strip().casefold()
        if (
            len(normalized) > 254
            or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", normalized)
        ):
            raise ValueError("Enter a valid email address.")
        return normalized

    def consume_rate_limit(
        self,
        key: str,
        *,
        limit: int,
        window_seconds: int,
    ) -> int:
        """Record an attempt and return retry seconds, or zero when allowed."""
        if not isinstance(key, str) or not key:
            raise ValueError("Rate-limit key must be a non-empty string.")
        if limit < 1 or window_seconds < 1:
            raise ValueError("Rate-limit settings must be positive.")

        now = self._now()
        cutoff = now - timedelta(seconds=window_seconds)
        key_hash = self._token_hash(key)

        with self._connect() as connection:
            connection.execute("BEGIN IMMEDIATE")

            # Bound storage growth from old, one-off client identifiers.
            connection.execute(
                "DELETE FROM auth_rate_limits WHERE window_started_at < ?",
                ((now - timedelta(days=1)).isoformat(),),
            )

            row = connection.execute(
                """
                SELECT window_started_at, attempt_count
                FROM auth_rate_limits
                WHERE key_hash = ?
                """,
                (key_hash,),
            ).fetchone()

            if row is None:
                connection.execute(
                    """
                    INSERT INTO auth_rate_limits(
                        key_hash, window_started_at, attempt_count
                    ) VALUES (?, ?, 1)
                    """,
                    (key_hash, now.isoformat()),
                )
                return 0

            window_started = datetime.fromisoformat(row["window_started_at"])
            if window_started <= cutoff:
                connection.execute(
                    """
                    UPDATE auth_rate_limits
                    SET window_started_at = ?, attempt_count = 1
                    WHERE key_hash = ?
                    """,
                    (now.isoformat(), key_hash),
                )
                return 0

            if row["attempt_count"] >= limit:
                retry_at = window_started + timedelta(seconds=window_seconds)
                return max(1, ceil((retry_at - now).total_seconds()))

            connection.execute(
                """
                UPDATE auth_rate_limits
                SET attempt_count = attempt_count + 1
                WHERE key_hash = ?
                """,
                (key_hash,),
            )

        return 0

    def register(self, email: str, password: str) -> dict:
        from uuid import uuid4

        normalized_email = self.normalize_email(email)
        if not isinstance(password, str) or not (
            self.MIN_PASSWORD_LENGTH <= len(password) <= self.MAX_PASSWORD_LENGTH
        ):
            raise ValueError(
                f"Password must contain between {self.MIN_PASSWORD_LENGTH} "
                f"and {self.MAX_PASSWORD_LENGTH} characters."
            )

        password_hash = self.password_hasher.hash(password)
        user_id = str(uuid4())
        created_at = self._now().isoformat()

        try:
            with self._connect() as connection:
                connection.execute(
                    """
                    INSERT INTO users(user_id, email, password_hash, created_at_utc)
                    VALUES (?, ?, ?, ?)
                    """,
                    (user_id, normalized_email, password_hash, created_at),
                )
        except sqlite3.IntegrityError as exc:
            raise ValueError("An account with these details already exists.") from exc

        return {
            "user_id": user_id,
            "email": normalized_email,
            "created_at_utc": created_at,
        }

    def authenticate(self, email: str, password: str) -> dict | None:
        try:
            normalized_email = self.normalize_email(email)
        except (AttributeError, ValueError):
            normalized_email = ""

        with self._connect() as connection:
            row = connection.execute(
                "SELECT * FROM users WHERE email = ? COLLATE NOCASE",
                (normalized_email,),
            ).fetchone()

        stored_hash = row["password_hash"] if row is not None else self._dummy_password_hash

        try:
            password_valid = self.password_hasher.verify(password, stored_hash)
        except (TypeError, ValueError):
            password_valid = False

        if row is None or not password_valid or row["status"] != "active":
            return None

        return self._public_user(row)

    def create_session(self, user_id: str) -> tuple[str, str]:
        session_token = secrets.token_urlsafe(32)
        csrf_token = secrets.token_urlsafe(32)
        now = self._now()
        expires = now + timedelta(hours=self.SESSION_HOURS)

        with self._connect() as connection:
            user = connection.execute(
                "SELECT user_id FROM users WHERE user_id = ? AND status = 'active'",
                (user_id,),
            ).fetchone()
            if user is None:
                raise ValueError("Account is unavailable.")

            connection.execute(
                """
                INSERT INTO user_sessions(
                    session_token_hash, user_id, csrf_token_hash,
                    created_at_utc, expires_at_utc
                ) VALUES (?, ?, ?, ?, ?)
                """,
                (
                    self._token_hash(session_token),
                    user_id,
                    self._token_hash(csrf_token),
                    now.isoformat(),
                    expires.isoformat(),
                ),
            )

        return session_token, csrf_token

    def get_user_for_session(self, session_token: str | None) -> dict | None:
        if not session_token:
            return None

        now = self._now().isoformat()
        with self._connect() as connection:
            row = connection.execute(
                """
                SELECT users.*
                FROM user_sessions
                JOIN users ON users.user_id = user_sessions.user_id
                WHERE user_sessions.session_token_hash = ?
                  AND user_sessions.revoked_at_utc IS NULL
                  AND user_sessions.expires_at_utc > ?
                  AND users.status = 'active'
                """,
                (self._token_hash(session_token), now),
            ).fetchone()

        return self._public_user(row) if row is not None else None

    def verify_csrf(
        self, session_token: str | None, csrf_token: str | None
    ) -> bool:
        if not session_token or not csrf_token:
            return False

        with self._connect() as connection:
            row = connection.execute(
                """
                SELECT csrf_token_hash
                FROM user_sessions
                WHERE session_token_hash = ?
                  AND revoked_at_utc IS NULL
                  AND expires_at_utc > ?
                """,
                (self._token_hash(session_token), self._now().isoformat()),
            ).fetchone()

        if row is None:
            return False

        return secrets.compare_digest(
            self._token_hash(csrf_token), row["csrf_token_hash"]
        )

    def revoke_session(self, session_token: str | None) -> None:
        if not session_token:
            return

        with self._connect() as connection:
            connection.execute(
                """
                UPDATE user_sessions
                SET revoked_at_utc = ?
                WHERE session_token_hash = ?
                  AND revoked_at_utc IS NULL
                """,
                (self._now().isoformat(), self._token_hash(session_token)),
            )