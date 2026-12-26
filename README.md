# PROMETHEUS

Autonomous Algorithm Discovery, Formal Verification, and Scientific Research Intelligence Platform.

## Phase 1 is FROZEN — read first

New contributors: start with `docs/design/19_phase1_handoff_freeze.md`.

## Design documents

| Section | File | Status |
|---|---|---|
| 0 | `docs/design/00_design_brief_and_scope.md` | Phase 1 — frozen |
| 1 | `docs/design/01_actors_stakeholders_use_cases.md` | Phase 1 — frozen |
| 2 | `docs/design/02_system_context_external_interfaces.md` | Phase 1 — frozen |
| 3 | `docs/design/03_subsystem_decomposition.md` | Phase 1 — frozen |
| 4 | `docs/design/04_module_register.md` | Phase 1 modules frozen; Phase 2–5 stubs marked EXPANSION REQUIRED |
| 5 | `docs/design/05_sag_formal_specification.md` | Phase 1 — frozen |
| 6 | `docs/design/06_evolution_and_pcsm.md` | Phase 2 — complete (`DEC-001`) |
| 7 | `docs/design/07_verification.md` | Phase 3 — complete |
| 8 | `docs/design/08_evaluation_benchmarking.md` | Phase 3 — complete |
| 9 | `docs/design/09_execution_safety.md` | Phase 3 — complete |
| 10 | `docs/design/10_data_model.md` | Phase 5 — complete (design contract) |
| 11 | `docs/design/11_research_intelligence.md` | Phase 4 — complete |
| 12 | `docs/design/12_cdat.md` | Phase 4 — complete |
| 13 | `docs/design/13_dsm_sadc.md` | Phase 5 — complete (design contract; `EXP-006` hooks) |
| 14 | `docs/design/14_experiment_program.md` | Phase 3 — complete |
| 15 | `docs/design/15_observability_reproducibility.md` | Phase 3 — complete |
| 16 | `docs/design/16_risks_mitigations.md` | Phase 5 — complete |
| 17 | `docs/design/17_mvp_milestone_plan.md` | Phase 1 — frozen |
| 18 | `docs/design/18_open_questions_decisions_log.md` | Consolidated; 40 OQs (`1 CLOSED`), 25 ASMs, 1 DEC |
| 19 | `docs/design/19_phase1_self_review.md` | QA and adversarial review of Phase 1 |
| 19 | `docs/design/19_phase1_handoff_freeze.md` | Handoff contract for Phases 2–5 |
| 20 | `docs/design/20_publication_plan.md` | Phase 5 — post-MVP publication & IP plan |

## Team Ownership

| Phase | Team Member | Responsibilities & Contributions |
|:---:|:---:|---|
| **Phase 1** | **Taha** | **Foundation & Problem Specification**<br>• Sections 0–5: Project foundation, architecture, subsystem decomposition, module register and SAG formal specification.<br>• Section 17: MVP milestone plan.<br>• Initial Section 18 consolidation.<br>• Phase 1 self-review and handoff freeze. |
| **Phase 2** | **Apurbo** | **Candidate Generation, Evolution & PCSM**<br>• Section 6: Evolution and Proof-Constrained Structural Mutation (PCSM).<br>• `MOD-A-006`: Candidate Synthesis.<br>• `MOD-A-007`: Evolution and Mutation.<br>• `MOD-A-008`: Proof-Constrained Structural Mutation. |
| **Phase 3** | **Arnav** | **Verification, Safe Execution & Evaluation**<br>• Section 7: Verification Design.<br>• Section 8: Evaluation and Benchmarking Design.<br>• Section 9: Execution and Safety Design.<br>• Section 14: Experiment Program (EXP-001–EXP-006).<br>• Section 15: Observability, Auditability and Reproducibility.<br>• `MOD-A-009`: Verification.<br>• `MOD-A-010`: Evaluation.<br>• `MOD-A-011`: Execution Sandbox.<br>• Detailed design, iterative corrections and independent audit coordination across Phase 3 deliverables. |
| **Phase 4** | **Shounak** | **Research Intelligence & CDAT**<br>• Section 11: Research Intelligence.<br>• Section 12: Cross-Domain Algorithm Transfer (CDAT).<br>• `MOD-B-001–006`: Research Intelligence modules. |
| **Phase 5** | **Agnik** | **Knowledge Model, DSM, SADC & Final Consolidation**<br>• Section 10: Knowledge and Data Model.<br>• Section 13: Discovery Storage and Memory (DSM) & Self-Adaptive Discovery Controller (SADC).<br>• Section 16: Risks and Mitigations.<br>• Final Section 18 consolidation. |

### Contribution Attribution

- **Taha Udaipurwala:** Original Phase 1 foundation, architecture and frozen design specifications.
- **Apurbo Singha:** Phase 2 candidate synthesis, evolutionary mechanisms and PCSM design.
- **Arnav Sharma:** Phase 3 verification, execution safety, evaluation, benchmarking and experiment-program design.
- **Shounak Mukherjee** Research Intelligence and Cross-Domain Algorithm Transfer.
- **Agnik Mukhopadhayay:** Knowledge modeling, discovery memory, adaptive control and final project consolidation.


> **Note:** Phase ownership represents design responsibility and documented contributions. Planned design deliverables, implementation status and experimental validation are tracked separately.

## Evidence labels

`[REQUIREMENT]`, `[PROPOSED]`, `[ASSUMPTION]`, `[OPEN QUESTION]`, `[DECISION]`.

## Commit format

`<Name> + Phase <N>: <summary>`

## Source

PROMETHEUS blueprint and master design prompt. See README_DEPLOYMENT.md for the executable MVC MVP and its explicit scope limits.
