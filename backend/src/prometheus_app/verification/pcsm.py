from __future__ import annotations

from dataclasses import dataclass

from prometheus_app.core.sag import SAG

SUPPORTED_HEURISTICS = {
    "max_degree": 0,
    "min_degree": 1,
    "randomized_degree": 2,
    "maximal_matching": 3,
    "edge_greedy": 4,
}
SUPPORTED_TIE_BREAKS = {"lowest_id": 0, "highest_id": 1}


@dataclass(frozen=True)
class PCSMResult:
    decision: str  # ACCEPTED / REJECTED / UNRESOLVED
    solver_status: str  # SAT / UNSAT / UNKNOWN / DETERMINISTIC_CHECK
    affected_invariants: tuple[str, ...]
    explanation: str


def validate_sag_mutation(sag: SAG) -> PCSMResult:
    """Check the mutated SAG against the bounded MVP structural constraint vocabulary.

    This is a structural/configuration check. It does not prove that the represented
    algorithm is universally correct or that the SAG-to-executable mapping preserves
    semantics (OQ-001/OQ-012 remain outside this MVP's proof scope).
    """
    operation = next((n for n in sag.node_records if n.node_type == "N-OP"), None)
    if operation is None:
        return PCSMResult("REJECTED", "UNSAT", ("INV-TYPE",), "No operation node exists.")

    heuristic = operation.parameters.get("heuristic")
    tie_break = operation.parameters.get("tie_break")
    randomization = operation.parameters.get("randomization")

    try:
        from z3 import And, Int, Real, Solver, sat, unsat
    except ImportError:
        valid = (
            heuristic in SUPPORTED_HEURISTICS
            and tie_break in SUPPORTED_TIE_BREAKS
            and isinstance(randomization, (int, float))
            and 0.0 <= float(randomization) <= 0.5
        )
        return PCSMResult(
            "ACCEPTED" if valid else "REJECTED",
            "DETERMINISTIC_CHECK",
            ("INV-TYPE",),
            "Supported operation/parameter contract checked without Z3; output feasibility is checked separately at runtime."
            if valid
            else "Mutation parameters fall outside the registered MVP vocabulary.",
        )

    heuristic_var = Int("pcsm_heuristic")
    tie_var = Int("pcsm_tie_break")
    random_var = Real("pcsm_randomization")
    solver = Solver()
    solver.set(timeout=1000)
    solver.add(heuristic_var == SUPPORTED_HEURISTICS.get(heuristic, -1))
    solver.add(tie_var == SUPPORTED_TIE_BREAKS.get(tie_break, -1))
    try:
        solver.add(random_var == float(randomization))
    except (TypeError, ValueError):
        solver.add(random_var == -1)
    solver.add(heuristic_var >= 0, heuristic_var < len(SUPPORTED_HEURISTICS))
    solver.add(tie_var >= 0, tie_var < len(SUPPORTED_TIE_BREAKS))
    solver.add(And(random_var >= 0, random_var <= 0.5))
    outcome = solver.check()
    if outcome == sat:
        return PCSMResult(
            "ACCEPTED",
            "SAT",
            ("INV-TYPE",),
            "Z3 found the candidate mutation's declared operator and parameters inside the registered MVP constraint domain. Output feasibility and general semantics are checked separately and are not proven here.",
        )
    if outcome == unsat:
        return PCSMResult(
            "REJECTED",
            "UNSAT",
            ("INV-TYPE",),
            "The candidate mutation violates the registered operator/parameter constraints.",
        )
    return PCSMResult(
        "UNRESOLVED",
        "UNKNOWN",
        ("INV-TYPE",),
        f"Z3 could not decide the mutation constraints: {solver.reason_unknown()}",
    )
