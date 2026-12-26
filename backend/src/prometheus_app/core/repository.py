from __future__ import annotations

import hashlib
import json
import sqlite3
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import uuid4


class ArtifactRepository:
    """Append-only SQLite artifact store for the single-node MVP deployment."""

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
                INSERT OR IGNORE INTO schema_metadata(key, value) VALUES ('schema_version', '1');
                CREATE TABLE IF NOT EXISTS artifacts (
                    artifact_id TEXT PRIMARY KEY,
                    artifact_type TEXT NOT NULL,
                    schema_id TEXT NOT NULL,
                    schema_version TEXT NOT NULL,
                    version INTEGER NOT NULL,
                    owner_system TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    integrity_hash TEXT NOT NULL,
                    payload_json TEXT NOT NULL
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
                    result_json TEXT NOT NULL
                );
                """
            )

    @staticmethod
    def _canonical(payload: dict[str, Any]) -> tuple[str, str]:
        encoded = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
        return encoded, hashlib.sha256(encoded.encode("utf-8")).hexdigest()

    def save_artifact(
        self, artifact_type: str, payload: dict[str, Any], owner_system: str = "SYSTEM_A"
    ) -> str:
        artifact_id = str(uuid4())
        now = datetime.now(UTC).isoformat()
        encoded, digest = self._canonical(payload)
        with self._connect() as con:
            con.execute(
                """INSERT INTO artifacts
                (artifact_id, artifact_type, schema_id, schema_version, version, owner_system,
                 created_at_utc, integrity_hash, payload_json)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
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
                ),
            )
        return artifact_id

    def save_run(self, run_id: str, seed: int, problem: dict, config: dict, result: dict) -> None:
        now = datetime.now(UTC).isoformat()
        with self._connect() as con:
            con.execute(
                """INSERT INTO experiment_runs
                (run_id, created_at_utc, status, seed, problem_json, config_json, result_json)
                VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (
                    run_id,
                    now,
                    "completed",
                    seed,
                    json.dumps(problem, sort_keys=True),
                    json.dumps(config, sort_keys=True),
                    json.dumps(result, sort_keys=True),
                ),
            )

    def get_run(self, run_id: str) -> dict | None:
        with self._connect() as con:
            row = con.execute(
                "SELECT * FROM experiment_runs WHERE run_id = ?", (run_id,)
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

    def read_artifact(self, artifact_id: str) -> dict | None:
        with self._connect() as con:
            row = con.execute(
                "SELECT * FROM artifacts WHERE artifact_id = ?", (artifact_id,)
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

    def list_artifacts(self, limit: int = 50) -> list[dict]:
        with self._connect() as con:
            rows = con.execute(
                "SELECT artifact_id, artifact_type, schema_id, schema_version, version, owner_system, created_at_utc, integrity_hash FROM artifacts ORDER BY created_at_utc DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [dict(row) for row in rows]
