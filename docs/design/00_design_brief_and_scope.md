# Section 0 — Design Brief and Scope

**Project:** PROMETHEUS — Autonomous Algorithm Discovery and Scientific Research Intelligence Platform  
**Phase owner:** Taha (Phase 1)  
**Status:** Phase 1 design draft  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]

---

## 0.1 Project objective

[REQUIREMENT] PROMETHEUS investigates whether artificial intelligence can move beyond using existing algorithms to systematically discovering alternative computational strategies, evolving their structures, checking their correctness, improving their performance, and transferring useful computational ideas between problem domains.

[REQUIREMENT] The platform contains two architecturally separate systems:

| System | Responsibility |
|---|---|
| System A — Algorithm Discovery Engine | Generate, represent, evolve, verify, evaluate and store algorithm candidates |
| System B — Research Intelligence | Retrieve literature, extract knowledge, compare methods, identify research gaps, propose hypotheses and experiment designs |
| Shared Knowledge and Experiment Repository | The only permitted communication boundary between System A and System B |

[REQUIREMENT] System A and System B must not communicate through undocumented direct interfaces, shared runtime state, private APIs, hidden message queues, or direct database access outside the shared repository.

---

## 0.2 Research problem

[REQUIREMENT] Conventional software development selects from existing human-designed algorithms. Code generation alone does not constitute algorithm discovery.

[REQUIREMENT] PROMETHEUS investigates whether a structured, verification-aware and adaptive computational framework can improve the process of algorithm generation, structural evolution, evaluation and reuse, while an integrated research system helps researchers investigate the scientific foundations and implications of those discoveries.

---

## 0.3 First demonstrator

[REQUIREMENT] **Minimum Vertex Cover** is the first demonstrator.

Formal specification:

- Input: undirected graph  = (V,E)$
- Output: vertex subset  \subseteq V$
- Objective: minimise $|C|$
- Constraint: $\forall (u,v) \in E,\; u \in C \lor v \in C$

[REQUIREMENT] The MVP must not silently expand into a general-purpose solver for multiple optimisation problems.

---

## 0.4 MVP boundaries

[REQUIREMENT] The MVP critical path is original Phases 1–5:

| Original phase | MVP responsibility |
|---|---|
| Phase 1 — Foundation and problem specification | Structured problem specification for MVC |
| Phase 2 — Semantic Algorithm Representation | SAG representation of algorithms |
| Phase 3 — Candidate Generation and Evolution | Generate and evolve candidates |
| Phase 4 — Verification and Safe Execution | Correctness checks and controlled execution |
| Phase 5 — Evaluation and Experimentation | Reproducible experimental evidence |

[REQUIREMENT] Original Phases 6–8 are post-MVP:

| Original phase | Post-MVP responsibility |
|---|---|
| Phase 6 — Research Intelligence | System B literature and research assistance |
| Phase 7 — Knowledge Transfer and Adaptive Search | CDAT, DSM, SADC |
| Phase 8 — Publication and Advanced Research | Ablations, baselines, paper, IP investigation |

---

## 0.5 In scope for Phase 1 (this deliverable)

| Item | Description | Evidence label | Source reference |
|---|---|---|---|
| MVC problem specification | Formal input/output/objective/constraint | [REQUIREMENT] | PROMETHEUS blueprint, Stage 1 |
| SAG conceptual and formal model | Node/edge types, typing, control flow, invariants, complexity, transformation constraints, serialisation, executable mapping | [REQUIREMENT] | PROMETHEUS blueprint, Stage 2 |
| System context | External interfaces, trust boundaries | [REQUIREMENT] | PROMETHEUS blueprint, Section 7 |
| Subsystem decomposition | System A, System B, Shared Repository | [REQUIREMENT] | PROMETHEUS blueprint, Section 3 and 7 |
| MVP milestone plan | Original Phases 1–5 critical path | [REQUIREMENT] | PROMETHEUS blueprint, Section 9 |

---

## 0.6 Out of scope for Phase 1

| Item | Reason |
|---|---|
| Runnable implementation code | Design document only |
| Candidate generation implementation | Original Phase 3 / Phase 2 of the 5-phase plan |
| Verification execution | Original Phase 4 / Phase 3 of the 5-phase plan |
| Benchmark results | Original Phase 5 / Phase 3 of the 5-phase plan |
| System B implementation | Post-MVP, original Phase 6 |
| CDAT, DSM, SADC implementation | Post-MVP, original Phase 7 |

---

## 0.7 Deferred capabilities

| Capability | Deferred to |
|---|---|
| Neural program synthesis | Original Phase 3 (generation methods) |
| Symbolic synthesis | Original Phase 3 |
| Cross-domain transfer | Original Phase 7 |
| Adaptive discovery controller | Original Phase 7 |
| Research Intelligence retrieval | Original Phase 6 |
| Publication and patent investigation | Original Phase 8 |

---

## 0.8 Dependencies on unresolved research definitions

| Dependency | Status |
|---|---|
| SAG executable mapping semantics-preservation proof obligations | [OPEN QUESTION] — source states the mapping must be specified but does not provide the proof system |
| Exact PCSM constraint language | [OPEN QUESTION] — source describes workflow, not a formal constraint language |
| CDAT transfer-success criteria | [OPEN QUESTION] — source says do not claim success from one example |
| DSM retrieval and reuse rules | [OPEN QUESTION] — source describes storage but not retrieval policy |
| SADC adaptation policy | [OPEN QUESTION] — source says rule-based first, learned later |

---

**Open questions:** OQ-001 (SAG mapping proof obligations), OQ-002 (PCSM constraint language), OQ-003 (CDAT success criteria), OQ-004 (DSM retrieval policy), OQ-005 (SADC adaptation policy).  
**Assumptions introduced:** ASM-001 (Phase 1 produces Markdown design documents only; no code).  
**Traceability:** REQ-MVC-001, RC-001 (SAG), MOD-SAG, EXP-001, EXP-002.
