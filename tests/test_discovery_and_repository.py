from pathlib import Path

from prometheus_app.core.problem import MVCProblem
from prometheus_app.core.repository import ArtifactRepository
from prometheus_app.discovery.evolution import run_discovery


def test_discovery_returns_valid_candidate_and_lineage():
    problem = MVCProblem(vertices=[0, 1, 2], edges=[(0, 1), (1, 2), (0, 2)])
    result = run_discovery(
        problem, population_size=4, generations=2, seed=17, solver_timeout_ms=3000
    )
    assert result["evaluated_candidate_count"] == 12
    assert result["best_candidate"]["verification"]["feasible"] is True
    assert (
        result["best_candidate"]["parent_id"] is None or result["best_candidate"]["generation"] > 0
    )
    assert result["best_candidate"]["sag"]["schema_id"] == "prometheus.sag.mvc"


def test_repository_round_trips_run_and_artifacts(tmp_path: Path):
    repository = ArtifactRepository(tmp_path)
    repository.save_run("run-1", 9, {"vertices": [0]}, {"seed": 9}, {"ok": True})
    artifact_id = repository.save_artifact("test_artifact", {"value": 1})
    assert artifact_id
    loaded = repository.get_run("run-1")
    assert loaded["result"]["ok"] is True
    assert repository.list_artifacts(10)[0]["artifact_type"] == "test_artifact"
    assert repository.read_artifact(artifact_id)["payload"] == {"value": 1}


def test_baselines_cover_every_edge_and_include_five_methods():
    from prometheus_app.evaluation.benchmarks import benchmark_problem

    problem = MVCProblem(vertices=[0, 1, 2, 3], edges=[(0, 1), (1, 2), (2, 3), (0, 3)])
    result = benchmark_problem(problem, seed=5, timeout_ms=1000)
    assert len(result["baseline_results"]) == 5
    assert all(item["verification"]["feasible"] for item in result["baseline_results"])
