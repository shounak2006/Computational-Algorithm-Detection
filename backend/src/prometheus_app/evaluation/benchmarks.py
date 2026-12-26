from __future__ import annotations

import random
import time

from prometheus_app.core.problem import MVCProblem
from prometheus_app.discovery.evolution import execute_trusted_strategy
from prometheus_app.discovery.synthesis import create_candidate
from prometheus_app.verification.mvc import exact_mvc_size, verify_cover


def benchmark_problem(problem: MVCProblem, seed: int, timeout_ms: int) -> dict:
    rng = random.Random(seed)
    policies = [
        ("max_degree", "lowest_id", 0.0, "BL-001-greedy-max-degree"),
        ("min_degree", "lowest_id", 0.0, "BL-002-greedy-min-degree"),
        ("randomized_degree", "lowest_id", 0.25, "BL-003-randomized-degree"),
        ("maximal_matching", "lowest_id", 0.0, "BL-004-maximal-matching-2approx"),
        ("edge_greedy", "lowest_id", 0.0, "BL-005-edge-greedy"),
    ]
    rows = []
    known_optimum = exact_mvc_size(problem, timeout_ms=timeout_ms)
    for heuristic, tie, randomization, name in policies:
        candidate = create_candidate(heuristic, tie, randomization)
        started = time.perf_counter()
        cover = execute_trusted_strategy(problem, candidate, rng)
        elapsed = (time.perf_counter() - started) * 1000
        check = verify_cover(
            problem, cover, timeout_ms, known_exact_optimum=known_optimum, solve_optimum=False
        )
        rows.append(
            {
                "baseline_id": name,
                "heuristic": heuristic,
                "cover": cover,
                "cover_size": len(cover),
                "runtime_ms": round(elapsed, 6),
                "verification": check.__dict__,
            }
        )
    optimum = next(
        (
            r["verification"]["exact_optimum"]
            for r in rows
            if r["verification"]["exact_optimum"] is not None
        ),
        None,
    )
    return {
        "baseline_results": rows,
        "exact_optimum": optimum,
        "metrics_note": "Runtime is a local single-run measurement; use repeated runs and fixed hardware for scientific comparisons.",
    }
