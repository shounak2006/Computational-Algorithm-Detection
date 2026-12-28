from __future__ import annotations

import hashlib
import json
import sqlite3
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import uuid4


class ArtifactRepository:
    """Append-only SQLite artifact store with optional per-user ownership."""

    SCHEMA_VERSION = "2"

    def __init__(self, data_dir: Path):
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.db_path = self.data_dir / "prometheus.sqlite3"
        self._initialize()

    def _connect(self) -> sqlite3.Connection:
        con = sqlite3.connect(self.db_path, timeout=15)
        con.row_factory = sqlite3.Row
        con.execute("PRAGMA foreign_keys = ON")
        con.execute("PRAGMA journal_mode = WAL")
        return con

    def _initialize(self) -> None:
        with self._connect() as con:
            con.executescript(
                """
                CREATE TABLE IF NOT EXISTS schema_metadata (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS artifacts (
                    artifact_id TEXT PRIMARY KEY,
                    artifact_type TEXT NOT NULL,
                    schema_id TEXT NOT NULL,
                    schema_version TEXT NOT NULL,
                    version INTEGER NOT NULL,
                    owner_system TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    integrity_hash TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    user_id TEXT
                );

                CREATE INDEX IF NOT EXISTS idx_artifacts_type_created
                    ON artifacts(artifact_type, created_at_utc);

                CREATE TABLE IF NOT EXISTS experiment_runs (
                    run_id TEXT PRIMARY KEY,
                    created_at_utc TEXT NOT NULL,
                    status TEXT NOT NULL,
                    seed INTEGER NOT NULL,
                    problem_json TEXT NOT NULL,
                    config_json TEXT NOT NULL,
                    result_json TEXT NOT NULL,
                    user_id TEXT
                );
                """
            )

            artifact_columns = {
                row["name"]
                for row in con.execute("PRAGMA table_info(artifacts)").fetchall()
            }
            if "user_id" not in artifact_columns:
                con.execute("ALTER TABLE artifacts ADD COLUMN user_id TEXT")

            run_columns = {
                row["name"]
                for row in con.execute("PRAGMA table_info(experiment_runs)").fetchall()
            }
            if "user_id" not in run_columns:
                con.execute("ALTER TABLE experiment_runs ADD COLUMN user_id TEXT")

            con.execute(
                "CREATE INDEX IF NOT EXISTS idx_artifacts_user_created "
                "ON artifacts(user_id, created_at_utc)"
            )
            con.execute(
                "CREATE INDEX IF NOT EXISTS idx_runs_user_created "
                "ON experiment_runs(user_id, created_at_utc)"
            )
            con.execute(
                "INSERT INTO schema_metadata(key, value) "
                "VALUES ('schema_version', ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (self.SCHEMA_VERSION,),
            )

    @staticmethod
    def _canonical(payload: dict[str, Any]) -> tuple[str, str]:
        encoded = json.dumps(
            payload,
            sort_keys=True,
            separators=(",", ":"),
            ensure_ascii=False,
        )
        return encoded, hashlib.sha256(encoded.encode("utf-8")).hexdigest()

    def save_artifact(
        self,
        artifact_type: str,
        payload: dict[str, Any],
        owner_system: str = "SYSTEM_A",
        *,
        user_id: str | None = None,
    ) -> str:
        artifact_id = str(uuid4())
        now = datetime.now(UTC).isoformat()
        encoded, digest = self._canonical(payload)

        with self._connect() as con:
            con.execute(
                """INSERT INTO artifacts
                (artifact_id, artifact_type, schema_id, schema_version, version,
                 owner_system, created_at_utc, integrity_hash, payload_json, user_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    artifact_id,
                    artifact_type,
                    f"prometheus.{artifact_type}",
                    "1.0.0",
                    1,
                    owner_system,
                    now,
                    digest,
                    encoded,
                    user_id,
                ),
            )
        return artifact_id

    def save_run(
        self,
        run_id: str,
        seed: int,
        problem: dict,
        config: dict,
        result: dict,
        *,
        user_id: str | None = None,
    ) -> None:
        now = datetime.now(UTC).isoformat()

        with self._connect() as con:
            con.execute(
                """INSERT INTO experiment_runs
                (run_id, created_at_utc, status, seed, problem_json, config_json,
                 result_json, user_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    run_id,
                    now,
                    "completed",
                    seed,
                    json.dumps(problem, sort_keys=True),
                    json.dumps(config, sort_keys=True),
                    json.dumps(result, sort_keys=True),
                    user_id,
                ),
            )

    def get_run(
        self,
        run_id: str,
        *,
        user_id: str | None = None,
    ) -> dict | None:
        with self._connect() as con:
            row = con.execute(
                "SELECT * FROM experiment_runs WHERE run_id = ? AND user_id IS ?",
                (run_id, user_id),
            ).fetchone()

        if row is None:
            return None

        return {
            "run_id": row["run_id"],
            "created_at_utc": row["created_at_utc"],
            "status": row["status"],
            "seed": row["seed"],
            "problem": json.loads(row["problem_json"]),
            "config": json.loads(row["config_json"]),
            "result": json.loads(row["result_json"]),
        }

    def read_artifact(
        self,
        artifact_id: str,
        *,
        user_id: str | None = None,
    ) -> dict | None:
        with self._connect() as con:
            row = con.execute(
                "SELECT * FROM artifacts WHERE artifact_id = ? AND user_id IS ?",
                (artifact_id, user_id),
            ).fetchone()

        if row is None:
            return None

        payload = json.loads(row["payload_json"])
        _encoded, digest = self._canonical(payload)

        if digest != row["integrity_hash"]:
            raise ValueError(f"Artifact integrity check failed for {artifact_id}.")

        return {
            "artifact_id": row["artifact_id"],
            "artifact_type": row["artifact_type"],
            "schema_id": row["schema_id"],
            "schema_version": row["schema_version"],
            "version": row["version"],
            "owner_system": row["owner_system"],
            "created_at_utc": row["created_at_utc"],
            "integrity_hash": digest,
            "payload": payload,
        }

    def list_artifacts(
        self,
        limit: int = 50,
        *,
        user_id: str | None = None,
    ) -> list[dict]:
        with self._connect() as con:
            rows = con.execute(
                """SELECT artifact_id, artifact_type, schema_id, schema_version,
                          version, owner_system, created_at_utc, integrity_hash
                   FROM artifacts
                   WHERE user_id IS ?
                   ORDER BY created_at_utc DESC
                   LIMIT ?""",
                (user_id, limit),
            ).fetchall()

        return [dict(row) for row in rows]