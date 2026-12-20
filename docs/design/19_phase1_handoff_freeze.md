# Phase 1 Handoff Freeze

**Phase 1 owner:** Taha  
**Freeze status:** FROZEN  
**Handoff date:** recorded per commit hash  
**Downstream owners:** Person 2 (Phase 2), Person 3 (Phase 3), Person 4 (Phase 4), Person 5 (Phase 5)

---

## 1. What is frozen (do not change without a DEC entry)

| Frozen item | Location | What it locks |
|---|---|---|
| SAG node/edge vocabulary | Section 5.2, 5.3 | Node and edge types used by Phase 2 mutation operators and Phase 3 proof obligations |
| SAG serialisation fields | Section 5.10 | Schema, version, lineage, provenance, verification state |
| SAG-to-executable mapping contract | Section 5.11 | Preconditions, obligations, boundary with execution |
| MVC formal specification | Section 0.3 | Input, output, objective, constraint |
| Verification state names | Section 5.10 (and everywhere) | Exactly: Verified, Tested, Unverified, Rejected |
| Module ID scheme | Section 4.1 | MOD-A-001..012, MOD-B-001..006, MOD-R-001..005 |
| Interface registry | Section 4.8 | IF-001..010 |
| System A / B boundaries | Section 3.1–3.4 | No direct A-B communication; repository only |
| Phase numbering | Section 17 | Original Phases 1–5 = MVP; 6–8 = post-MVP |

If you want to change any of these, add a `DEC-xxx` entry in Section 18 citing your reason, and cite it in your section. Do not silently overwrite.

---

## 2. What is NOT frozen (your job)

| Item | Owner | Where you work |
|---|---|---|
| Section 6 — Evolution and PCSM | Phase 2 | New file `docs/design/06_evolution_and_pcsm.md` |
| Section 4 stubs for MOD-A-006..008 | Phase 2 | Expand in place in `04_module_register.md` |
| Section 7 — Verification design | Phase 3 | New file `docs/design/07_verification.md` |
| Section 8 — Evaluation & benchmarking | Phase 3 | New file `docs/design/08_evaluation_benchmarking.md` |
| Section 9 — Execution and safety | Phase 3 | New file `docs/design/09_execution_safety.md` |
| Section 14 — Experiment program | Phase 3 | New file `docs/design/14_experiment_program.md` |
| Section 15 — Observability / reproducibility | Phase 3 | New file `docs/design/15_observability_reproducibility.md` |
| Section 4 stubs for MOD-A-009..011 | Phase 3 | Expand in place in `04_module_register.md` |
| Section 11 — Research Intelligence | Phase 4 | New file `docs/design/11_research_intelligence.md` |
| Section 12 — CDAT | Phase 4 | New file `docs/design/12_cdat.md` |
| Section 4 stubs for MOD-B-001..006 | Phase 4 | Expand in place in `04_module_register.md` |
| Section 10 — Knowledge and data model | Phase 5 | New file `docs/design/10_data_model.md` |
| Section 13 — DSM and SADC | Phase 5 | New file `docs/design/13_dsm_sadc.md` |
| Section 16 — Risks and mitigations | Phase 5 | New file `docs/design/16_risks_mitigations.md` |
| Section 18 — Final consolidation | Phase 5 | Append to `18_open_questions_decisions_log.md` |

---

## 3. Required reading before your phase starts

| Order | File | Why |
|---|---|---|
| 1 | `19_phase1_handoff_freeze.md` (this file) | Understand what is frozen |
| 2 | `18_open_questions_decisions_log.md` | Check which OQs are yours (see "Decision owner" column) |
| 3 | `05_sag_formal_specification.md` | Your section depends on SAG node/edge vocabulary |
| 4 | `04_module_register.md` | Your module IDs and stubs are here |
| 5 | Your source phase block from the group chat | Your section-by-section scope |

---

## 4. OQs that belong to each phase (from Section 18)

| OQ | Owner | Notes |
|---|---|---|
| OQ-001 | Taha + Phase 3 | Semantics-preservation proof obligations |
| OQ-002 | Phase 2 | PCSM constraint language |
| OQ-003 | Phase 4 + Phase 3 | CDAT success criteria |
| OQ-004 | Phase 5 | DSM retrieval policy |
| OQ-005 | Phase 5 | SADC adaptation policy |
| OQ-006 | Taha + Phase 3 | Permission model detail |
| OQ-007 | Phase 4 | Literature source API keys |
| OQ-008 | Phase 3 | Sandbox technology |
| OQ-009 | Taha + Phase 5 | Repository concurrency policy |
| OQ-010 | Taha + Phase 2 + Phase 3 | Complete SAG grammar |
| OQ-011 | Taha + Phase 3 | Complete SAG type system |
| OQ-012 | Taha + Phase 3 | Semantics-preservation mapping |
| OQ-013 | Phase 3 | Benchmark dataset for MVP |
| OQ-014 | Phase 3 | Hardware environment for MVP |
| OQ-015 | Taha + all | Interface contract versioning |
| OQ-016 | Taha + Phase 3 | IF-006 consumer coordination |

---

## 5. What to do when you resolve an OQ

1. Add a `DEC-xxx` entry to Section 18 with: decision ID, statement, evidence reference, source reference, affected sections, OQs closed, decision owner, date.
2. Update the OQ's **Status** field from `OPEN` to `CLOSED (DEC-xxx)`.
3. Do not delete the OQ entry.
4. Report in group chat before your next commit.

---

## 6. What to do if you find a contradiction with a frozen item

1. Add an entry to Section 18.3 (Source contradictions).
2. Add a new OQ (next unused ID) with `Affected subsystem` and `Decision owner: Taha + Phase N`.
3. Push your section with the contradiction noted.
4. Do not silently override the frozen item.

---

## 7. Commit format
