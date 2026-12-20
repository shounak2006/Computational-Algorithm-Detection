# PROMETHEUS

Autonomous Algorithm Discovery, Formal Verification, and Scientific Research Intelligence Platform.

## Structure

- `docs/design/` — Phase 1 design documents
- `prometheus/` — System A (Algorithm Discovery Engine) — implementation in later phases
- `research_intelligence/` — System B (Research Intelligence) — post-MVP
- `domains/` — problem domains; first demonstrator is `graph_optimization/vertex_cover`
- `experiments/` — EXP-001 through EXP-006
- `data/` — raw, processed, benchmark, knowledge base
- `tests/` — unit, integration, verification, benchmarks

## Phase 1 design documents

| Section | File | Status |
|---|---|---|
| 0 | `docs/design/00_design_brief_and_scope.md` | Complete |
| 1 | `docs/design/01_actors_stakeholders_use_cases.md` | Complete |
| 2 | `docs/design/02_system_context_external_interfaces.md` | Complete |
| 3 | `docs/design/03_subsystem_decomposition.md` | Complete |
| 4 | `docs/design/04_module_register.md` | Phase 1 modules complete; Phase 2–5 stubs marked EXPANSION REQUIRED |
| 5 | `docs/design/05_sag_formal_specification.md` | Complete |
| 17 | `docs/design/17_mvp_milestone_plan.md` | Complete |
| 18 | `docs/design/18_open_questions_decisions_log.md` | Consolidated; 16 OQs, 7 ASMs, 0 DECs |

## Team coordination

| Phase | Owner | Sections owned |
|---|---|---|
| Phase 1 | Taha | 0, 1, 2, 3, 4 (Phase 1 modules), 5, 17, 18 (initial consolidation) |
| Phase 2 | Person 2 | 4 (MOD-A-006..008), 6 |
| Phase 3 | Person 3 | 4 (MOD-A-009..011), 7, 8, 9, 14, 15 |
| Phase 4 | Person 4 | 11, 12 |
| Phase 5 | Person 5 | 10, 13, 16, 18 (final consolidation) |

## Evidence labels

`[REQUIREMENT]`, `[PROPOSED]`, `[ASSUMPTION]`, `[OPEN QUESTION]`, `[DECISION]`.

## Commit format

`<Name> + Phase <N>: <summary>`

## Source

PROMETHEUS blueprint and master design prompt. Design only; no runnable code in Phase 1.
