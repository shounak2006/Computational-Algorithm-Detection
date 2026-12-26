from prometheus_app.core.problem import MVCProblem
from prometheus_app.verification.mvc import verify_cover


def triangle():
    return MVCProblem(vertices=[0, 1, 2], edges=[(0, 1), (1, 2), (0, 2)])


def test_triangle_cover_is_feasible_and_instance_optimal():
    result = verify_cover(triangle(), [0, 1])
    assert result.status == "Tested"
    assert result.feasible is True
    assert result.cover_size == 2
    assert result.exact_optimum == 2
    assert result.optimality_proven_for_instance is True


def test_invalid_cover_is_rejected_with_counterexample_edge():
    result = verify_cover(triangle(), [1])
    assert result.status == "Rejected"
    assert result.feasible is False
    assert (0, 2) in result.uncovered_edges


def test_empty_graph_edges_has_empty_cover():
    problem = MVCProblem(vertices=[0, 1], edges=[])
    result = verify_cover(problem, [])
    assert result.feasible is True
    assert result.cover_size == 0


def test_verifier_handles_empty_graph():
    problem = MVCProblem(vertices=[], edges=[])
    result = verify_cover(problem, [])
    assert result.feasible is True
    assert result.cover_size == 0
    assert result.exact_optimum == 0


def test_registered_strategies_produce_feasible_covers_on_generated_graphs():
    import random

    from prometheus_app.discovery.evolution import execute_trusted_strategy
    from prometheus_app.discovery.synthesis import create_candidate
    from prometheus_app.verification.mvc import check_vertex_cover

    for seed in range(12):
        rng = random.Random(seed)
        vertices = list(range(8))
        edges = [(u, v) for u in vertices for v in vertices if u < v and rng.random() < 0.25]
        problem = MVCProblem(vertices=vertices, edges=edges)
        for heuristic in (
            "max_degree",
            "min_degree",
            "randomized_degree",
            "maximal_matching",
            "edge_greedy",
        ):
            candidate = create_candidate(heuristic, randomization=0.2)
            cover = execute_trusted_strategy(problem, candidate, random.Random(seed))
            feasible, uncovered, error = check_vertex_cover(problem, cover)
            assert feasible, (seed, heuristic, uncovered, error)
