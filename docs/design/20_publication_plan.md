# Section 20 — Publication and Advanced Research Plan

**Section owner:** Phase 5 (Person 5)
**Scope status:** Post-MVP (original Phase 8 per `00_design_brief_and_scope.md` §0.4 and `17_mvp_milestone_plan.md` §17.7)
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]`
**Honesty rule:** No experiments have been run in this repository (outside small Phase 2 Z3/PCSM feasibility checks in `experiments/phase2/`). All planned paper claims below are **hypotheses / target research questions** — **not** validated findings.

---

## 20.1 Objective and publication gates

`[REQUIREMENT]` Publication and IP investigation occur strictly **after** the MVP critical path (original Phases 1–5) produces reproducible, audited experimental evidence.

**Hard publication-readiness gates (must all be satisfied before drafting final claims):**

| Gate ID | Requirement | Blocking dependency |
|---|---|---|
| `PUB-GATE-01` | Reproducible MVC benchmark suite, frozen splits, hashes, and pinned hardware recorded | `OQ-013`, `OQ-014`, `OQ-020` |
| `PUB-GATE-02` | Pre-registered statistical protocol (`α`, tests, corrections, CIs, timeout censoring) locked before test-set evaluation | `OQ-019`, `ASM-014` |
| `PUB-GATE-03` | Completed `EXP-001..003`, `EXP-005`, and MVP-scoped `EXP-006` ablations with immutable `EvaluationRecord`s | Runtime implementation + `OQ-023` |
| `PUB-GATE-04` | Every claimed `Verified` result distinguishes encoding proof from executable mapping proof | `OQ-001`, `OQ-012`, `RSK-TEC-001` |
| `PUB-GATE-05` | Literature/prior-art comparisons pass `citation_manager` audit with zero fabricated/unanchored citations | `MOD-B-005`, `RSK-SCI-005` |
| `PUB-GATE-06` | Any patentability investigation reviewed by a qualified patent attorney (no legal claims by System B) | `OQ-026`, `ASM-019`, `RSK-LEG-001` |

---

## 20.2 Proposed paper architecture & contribution mapping

`[PROPOSED]` Primary paper focus: **Verification-aware, structurally constrained algorithm discovery evaluated on Minimum Vertex Cover (with optional post-MVP cross-domain extension).**

| Research contribution | Claim boundary (what may be claimed **if** validated) | Experiment evidence required | Cannot be claimed without additional work |
|---|---|---|---|
| `RC-001` — **SAG** (Semantic Algorithm Genome) | Typed graph IR enables structured mutation, invariant attachment, and inspectable lineage vs. raw source-code edits | `EXP-001`, `EXP-002` | Universal completeness for arbitrary programming paradigms (`OQ-010`, `OQ-011`) |
| `RC-002` — **PCSM** (Proof-Constrained Structural Mutation) | SMT-LIB/Z3-guided mutation filtering reduces invalid candidate waste under matched budget | `EXP-003` (including solver overhead per `OQ-023`), `EXP-006` (`ABL-004`) | Sound full-program verification beyond supported encodings (`OQ-001`, `OQ-012`) |
| `RC-003` — **CDAT** (Cross-Domain Algorithm Transfer) | *(Post-MVP extension or companion paper)* Feasibility & empirical utility on `(MVC → scheduling)` | `EXP-004` + `OQ-003` + `OQ-033` + `OQ-037` | General cross-domain intelligence from a single pair (`OQ-038`, `ASM-023`) |
| `RC-004` — **DSM** (Discovery Storage & Memory) | *(Post-MVP)* Retrieval + negative-knowledge preservation reduces redundant exploration | `EXP-006` (`ABL-002`, `ABL-NEG-ONLY`) | Optimal retrieval semantics across unseen domains |
| `RC-005` — **SADC** (Self-Adaptive Discovery Controller) | *(Post-MVP)* Bounded rule-based budget reallocation improves sample/time efficiency vs. static allocation | `EXP-006` (`ABL-001`) | Learned-controller optimality (deferred past rule-based Option A) |

---

## 20.3 Experiment-to-publication traceability matrix

| Experiment | Role in manuscript | Status in repo | Required artifacts |
|---|---|---|---|
| `EXP-001` | Core feasibility & correctness verification demonstration on MVC | Design ready (`14_experiment_program.md`); **not run** | `VerificationEvidenceBundle`, `CounterexampleRecord`, `EvaluationRecord` |
| `EXP-002` | Structural evolution on SAG vs. baseline search | Design ready; **not run** | Candidate lineage, `MET-DSC-*`, `MET-COR-*` |
| `EXP-003` | PCSM proof-guided search vs. unguided evolution (with solver cost) | Design ready; **not run** *(note: standalone Z3 unit checks exist in `experiments/phase2/` for `DEC-001` only)* | `PCSMDecision`, Z3 solver timings, `MET-DSC-*` |
| `EXP-004` | Cross-domain transfer `(MVC → scheduling)` | Handoff ready (`12_cdat.md` §12.8); **not run** | `TransferMappingHypothesis`, `ConstraintTransferLedger`, target `EvaluationRecord` |
| `EXP-005` | Baseline comparison (`BL-001..005`) on held-out MVC splits | Design ready; **not run** | `EvaluationRecord`, Pareto fronts, statistical CIs |
| `EXP-006` | Component ablations (`ABL-000..005`, `ABL-NEG-ONLY`) | Matrix ready (`13_dsm_sadc.md` §13.6); **not run** | Matched-budget ablation `EvaluationRecord`s |

---

## 20.4 Target manuscript outline (`[PROPOSED]`)

1. **Abstract** — concise problem, system overview, and **observed** quantitative results only (filled post-`PUB-GATE-03`).
2. **Introduction** — code generation vs. structured algorithm discovery; explicit scope boundaries (MVC MVP demonstrator).
3. **System Architecture** — dual-system separation (System A / System B / Shared Repository), SAG (`RC-001`), PCSM (`RC-002`).
4. **Verification, Execution Safety & Reproducibility** — four verification states, Z3 integration, sandbox threat model, immutable lineage.
5. **Post-MVP Extensions (as validated)** — CDAT (`RC-003`), DSM (`RC-004`), SADC (`RC-005`).
6. **Experimental Setup** — datasets, splits, baselines, hardware specs, pre-registered statistics, budget parity (`EXP-001..006`).
7. **Results & Ablations** — empirical tables, confidence intervals, failure/timeout reporting, negative results.
8. **Threats to Validity & Limitations** — mapping gap, single-domain limits, environment-bound timings, solver incompleteness.
9. **Related Work** — verified citations only (`PUB-GATE-05`).
10. **Conclusion & Artifact Availability** — reproducibility package checklist (code, configs, seeds, dataset hashes, raw logs).

---

## 20.5 Reproducibility & artifact-evaluation checklist

- [ ] Code snapshot tagged with immutable Git commit hash.
- [ ] Frozen `ProblemSpecification`, `BenchmarkDataset` hashes, and split manifests (`dev` / `validation` / `held_out_test`).
- [ ] Hardware, OS, Python, Z3, and dependency lockfiles recorded (`OQ-014`).
- [ ] Exact random seed lists and `ResourcePolicy`/`TimeoutPolicy` configs (`OQ-021`, `ASM-014`).
- [ ] Raw immutable `EvaluationRecord`s, `VerificationEvidenceBundle`s, and failure/timeout logs (including `EXEC-INFRA-*` counts).
- [ ] Scripts regenerating every table and plot directly from archived repository artifacts.

---

## 20.6 Open questions & IP/venue considerations

- **Target venue selection (`[OPEN QUESTION]`):** Select venue (e.g., algorithms/systems/AI-for-science/SE conference or journal) after MVP results indicate primary strength (formal methods vs. evolutionary search vs. research intelligence).
- **IP & patent screening (`OQ-026`, `ASM-019`):** If any novel technical mechanism is screened for patent filing prior to public disclosure, complete qualified IP-counsel review — including Indian Patents Act §3(k) assessment — **before** preprint/camera-ready submission.
- **No fabricated timelines:** No publication submission dates are asserted here without `[ESTIMATE]` approval from the PI/team.

---

## 20.7 Traceability

- **Source anchors:** `00_design_brief_and_scope.md` §0.4, `17_mvp_milestone_plan.md` §17.7, `14_experiment_program.md`, `12_cdat.md` §12.8, `13_dsm_sadc.md` §13.6, `16_risks_mitigations.md`.
- **Related OQs:** `OQ-001`, `OQ-003`, `OQ-012..014`, `OQ-019..021`, `OQ-023`, `OQ-026`, `OQ-033`, `OQ-037`, `OQ-038`.
