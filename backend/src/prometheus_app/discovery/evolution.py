from __future__ import annotations

import platform
import random
import time
from dataclasses import asdict

from prometheus_app.core.problem import MVCProblem
from prometheus_app.core.sag import SAG
from prometheus_app.discovery.synthesis import Candidate, create_candidate, initial_population
from prometheus_app.verification.mvc import exact_mvc_size, verify_cover

SUPPORTED_HEURISTICS = (
    "max_degree",
    "min_degree",
    "randomized_degree",
    "maximal_matching",
    "edge_greedy",
)


def execute_trusted_strategy(
    problem: MVCProblem, candidate: Candidate, rng: random.Random
) -> list[int]:
    """Execute a registered internal strategy; no user-supplied source code is executed."""
    uncovered = set(problem.normalized_edges())
    chosen: set[int] = set()
    while uncovered:
        degree = {v: 0 for v in problem.vertices}
        for u, v in uncovered:
            degree[u] += 1
            degree[v] += 1
        nonzero = [v for v, d in degree.items() if d > 0]
        if not nonzero:
            break
        if candidate.heuristic == "maximal_matching":
            edge = min(uncovered)
            chosen.update(edge)
            uncovered = {(u, v) for (u, v) in uncovered if u not in edge and v not in edge}
            continue
        if candidate.heuristic == "edge_greedy":
            u, v = min(uncovered)
            selected = u if degree[u] >= degree[v] else v
        else:
            if candidate.heuristic == "min_degree":
                best = min(degree[v] for v in nonzero)
                pool = [v for v in nonzero if degree[v] == best]
            else:
                best = max(degree[v] for v in nonzero)
                pool = [v for v in nonzero if degree[v] == best]
            if candidate.tie_break == "highest_id":
                pool.sort(reverse=True)
            else:
                pool.sort()
            if candidate.randomization > 0 and rng.random() < candidate.randomization:
                selected = rng.choice(nonzero)
            else:
                selected = pool[0]
        chosen.add(selected)
        uncovered = {(u, v) for (u, v) in uncovered if selected not in (u, v)}
    return sorted(chosen)


def mutate_candidate(parent: Candidate, rng: random.Random, generation: int) -> Candidate:
    heuristic = parent.heuristic
    tie_break = parent.tie_break
    randomization = parent.randomization
    mutation = rng.choice(("heuristic", "tie", "randomness"))
    if mutation == "heuristic":
        choices = [x for x in SUPPORTED_HEURISTICS if x != heuristic]
        heuristic = rng.choice(choices)
    elif mutation == "tie":
        tie_break = "highest_id" if tie_break == "lowest_id" else "lowest_id"
    else:
        randomization = rng.choice((0.0, 0.05, 0.15, 0.30, 0.50))
    child = create_candidate(
        heuristic,
        tie_break,
        randomization,
        parent_id=parent.candidate_id,
        generation=generation,
        parent_genome_ids=[parent.sag.genome_id],
    )
    if child.pcsm_decision != "ACCEPTED":
        # Do not insert rejected or unresolved mutations into the next population.
        return create_candidate(
            parent.heuristic,
            parent.tie_break,
            parent.randomization,
            parent_id=parent.candidate_id,
            generation=generation,
            parent_genome_ids=[parent.sag.genome_id],
        )
    return child


def crossover_candidates(
    first: Candidate, second: Candidate, rng: random.Random, generation: int
) -> Candidate:
    heuristic = rng.choice((first.heuristic, second.heuristic))
    tie_break = rng.choice((first.tie_break, second.tie_break))
    randomization = rng.choice((first.randomization, second.randomization))
    child = create_candidate(
        heuristic,
        tie_break,
        randomization,
        parent_id=first.candidate_id,
        generation=generation,
        parent_genome_ids=[first.sag.genome_id, second.sag.genome_id],
    )
    if child.pcsm_decision != "ACCEPTED":
        return create_candidate(
            first.heuristic,
            first.tie_break,
            first.randomization,
            parent_id=first.candidate_id,
            generation=generation,
            parent_genome_ids=[first.sag.genome_id, second.sag.genome_id],
        )
    return child


def run_discovery(
    problem: MVCProblem, population_size: int, generations: int, seed: int, solver_timeout_ms: int
) -> dict:
    rng = random.Random(seed)
    population = initial_population(population_size)
    all_results: list[dict] = []
    best_by_candidate: dict[str, dict] = {}
    # Solve the exact reference optimum once per graph, not once per candidate.
    known_optimum = exact_mvc_size(problem, timeout_ms=solver_timeout_ms)

    def evaluate(candidate: Candidate) -> dict:
        started = time.perf_counter()
        cover = execute_trusted_strategy(problem, candidate, rng)
        elapsed_ms = (time.perf_counter() - started) * 1000.0
        verification = verify_cover(
            problem,
            cover,
            timeout_ms=solver_timeout_ms,
            known_exact_optimum=known_optimum,
            solve_optimum=False,
        )
        record = {
            "candidate_id": candidate.candidate_id,
            "genome_id": candidate.sag.genome_id,
            "parent_id": candidate.parent_id,
            "generation": candidate.generation,
            "heuristic": candidate.heuristic,
            "tie_break": candidate.tie_break,
            "randomization": candidate.randomization,
            "pcsm_decision": candidate.pcsm_decision,
            "pcsm_solver_status": candidate.pcsm_solver_status,
            "cover": cover,
            "cover_size": len(cover),
            "runtime_ms": round(elapsed_ms, 6),
            "verification": asdict(verification),
            "sag": candidate.sag.model_dump(mode="json"),
        }
        return record

    for candidate in population:
        record = evaluate(candidate)
        all_results.append(record)
        best_by_candidate[candidate.candidate_id] = record

    for generation in range(1, generations + 1):
        ranked = sorted(
            best_by_candidate.values(),
            key=lambda r: (not r["verification"]["feasible"], r["cover_size"], r["runtime_ms"]),
        )
        parents = ranked[: max(2, min(len(ranked), population_size // 2))]
        next_generation = []
        for i in range(population_size):
            parent_record = parents[i % len(parents)]
            parent = Candidate(
                candidate_id=parent_record["candidate_id"],
                sag=SAG.model_validate(parent_record["sag"]),
                heuristic=parent_record["heuristic"],
                tie_break=parent_record["tie_break"],
                randomization=parent_record["randomization"],
                parent_id=parent_record["parent_id"],
                generation=parent_record["generation"],
                pcsm_decision=parent_record.get("pcsm_decision", "ACCEPTED"),
                pcsm_solver_status=parent_record.get("pcsm_solver_status", "NOT_RUN"),
            )
            other_record = parents[(i + 1) % len(parents)]
            other = Candidate(
                candidate_id=other_record["candidate_id"],
                sag=SAG.model_validate(other_record["sag"]),
                heuristic=other_record["heuristic"],
                tie_break=other_record["tie_break"],
                randomization=other_record["randomization"],
                parent_id=other_record["parent_id"],
                generation=other_record["generation"],
                pcsm_decision=other_record.get("pcsm_decision", "ACCEPTED"),
                pcsm_solver_status=other_record.get("pcsm_solver_status", "NOT_RUN"),
            )
            child = (
                crossover_candidates(parent, other, rng, generation)
                if i % 2
                else mutate_candidate(parent, rng, generation)
            )
            next_generation.append(child)
        population = next_generation
        for candidate in population:
            record = evaluate(candidate)
            all_results.append(record)
            best_by_candidate[candidate.candidate_id] = record

    ranked_all = sorted(
        all_results,
        key=lambda r: (not r["verification"]["feasible"], r["cover_size"], r["runtime_ms"]),
    )
    best = ranked_all[0]
    try:
        import z3

        solver_info = {"backend": "z3", "version": z3.get_version_string()}
    except ImportError:
        solver_info = {"backend": "bounded_bruteforce_fallback", "version": None}

    return {
        "population_size": population_size,
        "solver": solver_info,
        "generations": generations,
        "seed": seed,
        "problem_digest": __import__("hashlib")
        .sha256(problem.model_dump_json().encode("utf-8"))
        .hexdigest(),
        "environment": {"python": platform.python_version(), "platform": platform.platform()},
        "evaluated_candidate_count": len(all_results),
        "best_candidate": best,
        "top_candidates": ranked_all[: min(10, len(ranked_all))],
        "candidate_history": all_results,
        "research_integrity_note": (
            "This MVP searches a bounded family of registered MVC heuristics using typed SAG parameters. "
            "It is not general-purpose algorithm invention. Runtime values are single-run observations, "
            "not statistically established speed claims; instance-level tests do not establish correctness "
            "over all inputs."
        ),
    }
