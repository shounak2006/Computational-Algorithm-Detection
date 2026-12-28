import sqlite3
from pathlib import Path

from prometheus_app.core.repository import ArtifactRepository


def test_runs_and_artifacts_are_isolated_between_users(tmp_path: Path):
    repository = ArtifactRepository(tmp_path)

    repository.save_run(
        "alice-run", 1, {"vertices": [1]}, {}, {"owner": "alice"},
        user_id="alice",
    )
    repository.save_run(
        "bob-run", 2, {"vertices": [2]}, {}, {"owner": "bob"},
        user_id="bob",
    )

    alice_artifact = repository.save_artifact(
        "private_artifact", {"owner": "alice"}, user_id="alice"
    )
    bob_artifact = repository.save_artifact(
        "private_artifact", {"owner": "bob"}, user_id="bob"
    )

    assert repository.get_run("alice-run", user_id="alice")["result"]["owner"] == "alice"
    assert repository.get_run("bob-run", user_id="alice") is None
    assert repository.get_run("alice-run", user_id="bob") is None

    assert repository.read_artifact(alice_artifact, user_id="alice")["payload"]["owner"] == "alice"
    assert repository.read_artifact(alice_artifact, user_id="bob") is None
    assert repository.read_artifact(bob_artifact, user_id="alice") is None

    alice_artifacts = repository.list_artifacts(user_id="alice")
    bob_artifacts = repository.list_artifacts(user_id="bob")

    assert len(alice_artifacts) == 1
    assert alice_artifacts[0]["artifact_id"] == alice_artifact
    assert len(bob_artifacts) == 1
    assert bob_artifacts[0]["artifact_id"] == bob_artifact


def test_legacy_records_are_not_visible_to_account_users(tmp_path: Path):
    repository = ArtifactRepository(tmp_path)

    repository.save_run(
        "legacy-run", 7, {"vertices": [1]}, {}, {"legacy": True}
    )
    legacy_artifact = repository.save_artifact(
        "legacy_artifact", {"legacy": True}
    )

    assert repository.get_run("legacy-run") is not None
    assert repository.get_run("legacy-run", user_id="new-user") is None

    assert repository.read_artifact(legacy_artifact) is not None
    assert repository.read_artifact(
        legacy_artifact, user_id="new-user"
    ) is None

    assert repository.list_artifacts()
    assert repository.list_artifacts(user_id="new-user") == []


def test_existing_v1_database_migrates_without_assigning_legacy_ownership(
    tmp_path: Path,
):
    database_path = tmp_path / "prometheus.sqlite3"

    with sqlite3.connect(database_path) as connection:
        connection.executescript(
            """
            CREATE TABLE schema_metadata (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            INSERT INTO schema_metadata(key, value)
            VALUES ('schema_version', '1');

            CREATE TABLE artifacts (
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

            CREATE TABLE experiment_runs (
                run_id TEXT PRIMARY KEY,
                created_at_utc TEXT NOT NULL,
                status TEXT NOT NULL,
                seed INTEGER NOT NULL,
                problem_json TEXT NOT NULL,
                config_json TEXT NOT NULL,
                result_json TEXT NOT NULL
            );

            INSERT INTO artifacts VALUES (
                'old-artifact', 'legacy', 'prometheus.legacy', '1.0.0',
                1, 'SYSTEM_A', '2026-01-01T00:00:00+00:00',
                'unused', '{"legacy": true}'
            );

            INSERT INTO experiment_runs VALUES (
                'old-run', '2026-01-01T00:00:00+00:00', 'completed',
                1, '{"vertices": []}', '{}', '{"legacy": true}'
            );
            """
        )

    repository = ArtifactRepository(tmp_path)

    with sqlite3.connect(database_path) as connection:
        artifact_columns = {
            row[1] for row in connection.execute("PRAGMA table_info(artifacts)")
        }
        run_columns = {
            row[1] for row in connection.execute("PRAGMA table_info(experiment_runs)")
        }
        artifact_owner = connection.execute(
            "SELECT user_id FROM artifacts WHERE artifact_id = 'old-artifact'"
        ).fetchone()[0]
        run_owner = connection.execute(
            "SELECT user_id FROM experiment_runs WHERE run_id = 'old-run'"
        ).fetchone()[0]
        schema_version = connection.execute(
            "SELECT value FROM schema_metadata WHERE key = 'schema_version'"
        ).fetchone()[0]

    assert "user_id" in artifact_columns
    assert "user_id" in run_columns
    assert artifact_owner is None
    assert run_owner is None
    assert schema_version == "2"

    assert repository.get_run("old-run") is not None
    assert repository.get_run("old-run", user_id="new-user") is None
    assert repository.read_artifact(
        "old-artifact", user_id="new-user"
    ) is None