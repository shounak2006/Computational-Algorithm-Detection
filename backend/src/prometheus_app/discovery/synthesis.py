from __future__ import annotations

from dataclasses import dataclass
from uuid import uuid4

from prometheus_app.core.sag import SAG, build_mvc_sag
from prometheus_app.verification.pcsm import validate_sag_mutation


@dataclass(frozen=True)
class Candidate:
    candidate_id: str
    sag: SAG
    heuristic: str
    tie_break: str
    randomization: float
    parent_id: str | None
    generation: int
    pcsm_decision: str = "ACCEPTED"
    pcsm_solver_status: str = "NOT_RUN"


def create_candidate(
    heuristic: str,
    tie_break: str = "lowest_id",
    randomization: float = 0.0,
    parent_id: str | None = None,
    generation: int = 0,
    parent_genome_ids: list[str] | None = None,
) -> Candidate:
    candidate_id = str(uuid4())
    sag = build_mvc_sag(
        heuristic, tie_break, randomization, lineage_parents=parent_genome_ids or []
    )
    pcsm = validate_sag_mutation(sag)
    return Candidate(
        candidate_id=candidate_id,
        sag=sag,
        heuristic=heuristic,
        tie_break=tie_break,
        randomization=randomization,
        parent_id=parent_id,
        generation=generation,
        pcsm_decision=pcsm.decision,
        pcsm_solver_status=pcsm.solver_status,
    )


def initial_population(size: int) -> list[Candidate]:
    policies = [
        ("max_degree", "lowest_id", 0.0),
        ("max_degree", "highest_id", 0.0),
        ("min_degree", "lowest_id", 0.0),
        ("randomized_degree", "lowest_id", 0.15),
        ("randomized_degree", "highest_id", 0.35),
        ("maximal_matching", "lowest_id", 0.0),
        ("edge_greedy", "lowest_id", 0.0),
    ]
    return [create_candidate(*policies[i % len(policies)]) for i in range(size)]
