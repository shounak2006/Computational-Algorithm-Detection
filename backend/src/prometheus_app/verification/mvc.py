from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass

from prometheus_app.core.problem import MVCProblem


@dataclass(frozen=True)
class MVCVerification:
    status: str
    feasible: bool
    cover_size: int
    uncovered_edges: tuple[tuple[int, int], ...]
    exact_optimum: int | None
    optimality_proven_for_instance: bool
    note: str


def check_vertex_cover(
    problem: MVCProblem, cover: Iterable[int]
) -> tuple[bool, list[tuple[int, int]], str | None]:
    cover_set = set(cover)
    vertices = set(problem.vertices)
    unknown = cover_set - vertices
    if unknown:
        return False, [], f"Cover contains vertices outside the problem: {sorted(unknown)}"
    uncovered = [
        (u, v) for u, v in problem.normalized_edges() if u not in cover_set and v not in cover_set
    ]
    return not uncovered, uncovered, None


def exact_mvc_size(problem: MVCProblem, timeout_ms: int = 5000) -> int | None:
    """Return an exact MVC optimum only when the solver closes its objective bounds.

    An empty vertex set has the exact optimum zero and needs no solver call.
    The OptimizeObjective returned by minimize() must be retained; expressions
    returned by solver.objectives() are not accepted by solver.lower()/upper().
    """
    if not problem.vertices:
        return 0

    try:
        from z3 import If, Int, Optimize, Or, Sum, sat
    except ImportError:
        return _bruteforce_exact_size(problem, max_vertices=24)

    selected = {v: Int(f"x_{v}") for v in problem.vertices}
    solver = Optimize()
    solver.set(timeout=timeout_ms)
    for variable in selected.values():
        solver.add(variable >= 0, variable <= 1)
    for u, v in problem.normalized_edges():
        solver.add(Or(selected[u] == 1, selected[v] == 1))

    objective = Sum([If(selected[v] == 1, 1, 0) for v in problem.vertices])
    objective_handle = solver.minimize(objective)
    result = solver.check()
    if result != sat:
        return None

    model = solver.model()
    value = sum(
        1
        for v in problem.vertices
        if model.evaluate(selected[v], model_completion=True).as_long() == 1
    )
    lower = solver.lower(objective_handle)
    upper = solver.upper(objective_handle)
    if str(lower) == str(upper):
        return value
    return None


def _bruteforce_exact_size(problem: MVCProblem, max_vertices: int) -> int | None:
    vertices = sorted(problem.vertices)
    if len(vertices) > max_vertices:
        return None
    edges = problem.normalized_edges()
    for size in range(len(vertices) + 1):
        from itertools import combinations

        for subset in combinations(vertices, size):
            chosen = set(subset)
            if all(u in chosen or v in chosen for u, v in edges):
                return size
    return len(vertices)


def verify_cover(
    problem: MVCProblem,
    cover: Iterable[int],
    timeout_ms: int = 5000,
    known_exact_optimum: int | None = None,
    solve_optimum: bool = True,
) -> MVCVerification:
    cover_list = sorted(set(cover))
    feasible, uncovered, error = check_vertex_cover(problem, cover_list)
    if not feasible:
        return MVCVerification(
            status="Rejected",
            feasible=False,
            cover_size=len(cover_list),
            uncovered_edges=tuple(uncovered),
            exact_optimum=None,
            optimality_proven_for_instance=False,
            note=error or f"Candidate fails to cover {len(uncovered)} edge(s).",
        )
    optimum = (
        known_exact_optimum
        if known_exact_optimum is not None
        else (exact_mvc_size(problem, timeout_ms=timeout_ms) if solve_optimum else None)
    )
    if optimum is not None and len(cover_list) == optimum:
        return MVCVerification(
            status="Tested",
            feasible=True,
            cover_size=len(cover_list),
            uncovered_edges=(),
            exact_optimum=optimum,
            optimality_proven_for_instance=True,
            note="Feasibility passed; an exact solver established the optimum for this graph instance. This is not a proof of algorithm correctness for all inputs.",
        )
    return MVCVerification(
        status="Tested",
        feasible=True,
        cover_size=len(cover_list),
        uncovered_edges=(),
        exact_optimum=optimum,
        optimality_proven_for_instance=False,
        note="Feasibility passed for this graph instance. General algorithm correctness and optimality are not established.",
    )
