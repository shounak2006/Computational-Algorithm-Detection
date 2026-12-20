# Section 17 — MVP Milestone Plan

**Section owner:** Taha (Phase 1)  
**MVP demonstrator:** Minimum Vertex Cover  
**MVP critical path:** original Phases 1–5  
**Numbering note:** This section uses the original 8-phase numbering from the PROMETHEUS blueprint. The 5-phase team plan maps: 5-Phase 1 = Original 1+2; 5-Phase 2 = Original 3; 5-Phase 3 = Original 4+5; 5-Phase 4 = Original 6+CDAT; 5-Phase 5 = Original 7 (DSM+SADC) + Original 8.  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]

---

## 17.1 MVP dependency diagram

```mermaid
flowchart LR
    P1[Original Phase 1 - Foundation and problem specification] --> P2[Original Phase 2 - Semantic Algorithm Representation]
    P2 --> P3[Original Phase 3 - Candidate Generation and Evolution]
    P3 --> P4[Original Phase 4 - Verification and Safe Execution]
    P4 --> P5[Original Phase 5 - Evaluation and Experimentation]
    P5 --> P6[Original Phase 6 - Research Intelligence - POST-MVP]
    P5 --> P7[Original Phase 7 - Knowledge Transfer and Adaptive Search - POST-MVP]
    P7 --> P8[Original Phase 8 - Publication and Advanced Research - POST-MVP]
```

[REQUIREMENT] Phases 6–8 must not be treated as MVP prerequisites or allowed to displace the Phases 1–5 critical path.

---

## 17.2 Original Phase 1 — Foundation and problem specification (MVP)

| Field | Content |
|---|---|
| Objective | Accept a graph problem and convert it into a structured specification |
| Tasks | Repository setup; Python environment; FastAPI backend skeleton; Pydantic problem specifications; graph input and validation; initial benchmark dataset |
| Dependencies | None |
| Modules | MOD-A-001 Problem Specification; MOD-A-012 System A Repository Adapter |
| Research contribution | Foundation for RC-001 (SAG); REQ-MVC-001 (MVC formal specification, Section 0.3) |
| Experiment contribution | Prerequisite for EXP-001 (provides the MVC problem specification). EXP-001 itself is enabled at the end of original Phase 5. |
| Deliverables | Working system that accepts a graph problem and produces a structured specification |
| Verification obligations | Specification satisfies MVC formal definition (Section 0.3); INV-SPEC-001, INV-SPEC-002 |
| Reproducibility requirements | Problem specification versioned; dataset identity recorded when dataset is created |
| Exit criteria | MVC specification is validated and stored; invalid inputs are rejected with typed errors |
| Failure conditions | Specification cannot be validated; dataset missing |
| Blocked by | OQ-013 (MVP benchmark dataset), OQ-010 and OQ-011 (SAG grammar and type system, for downstream) |
| Deferred work | Multiple problem domains |

---

## 17.3 Original Phase 2 — Semantic Algorithm Representation (MVP)

| Field | Content |
|---|---|
| Objective | Represent algorithms structurally and inspectably |
| Tasks | Define Algorithm IR; typed nodes; graph dependencies; control-flow structures; preconditions/postconditions; serialisation and validation |
| Dependencies | Original Phase 1 specification |
| Modules | MOD-A-002 SAG Representation; MOD-A-003 SAG Serialization; MOD-A-004 SAG Validation |
| Research contribution | RC-001 (SAG) |
| Experiment contribution | Prerequisite for EXP-002 (provides the SAG representation mutation acts on). EXP-002 itself is enabled at the end of original Phase 5. |
| Deliverables | Algorithms can be represented and inspected structurally |
| Verification obligations | Well-formedness (Section 5.4), type consistency, invariant presence |
| Reproducibility requirements | SAG serialisation version and lineage recorded |
| Exit criteria | A valid SAG can be created, serialised, reloaded and validated; invalid structures are rejected with rule IDs |
| Failure conditions | Invalid structure is accepted without rejection |
| Blocked by | OQ-010 (complete SAG grammar), OQ-011 (complete SAG type system) |
| Deferred work | Full executable mapping proof obligations (OQ-012) |

---

## 17.4 Original Phase 3 — Candidate Generation and Evolution (MVP)

| Field | Content |
|---|---|
| Objective | Generate and evolve algorithmic candidates |
| Tasks | Initial algorithm templates; candidate population generation; node mutation; subgraph mutation; crossover; selection; executable candidate generation |
| Dependencies | Original Phase 2 SAG representation |
| Modules | MOD-A-006 Candidate Synthesis; MOD-A-007 Evolution and Mutation; MOD-A-008 Proof-Constrained Structural Mutation (PCSM) |
| Research contribution | RC-002 (PCSM) |
| Experiment contribution | Prerequisite for EXP-002 (evolution) and EXP-003 (PCSM). EXP-003 also needs original Phase 4 verification. |
| Deliverables | PROMETHEUS can evolve algorithmic candidates |
| Verification obligations | Mutation preserves declared invariants or records affected obligations |
| Reproducibility requirements | Parent lineage, mutation history, random seed recorded |
| Exit criteria | A population of candidates can be generated, transformed and stored with lineage; mutation operates on SAG not source strings |
| Failure conditions | Mutation operates on source-code strings; lineage lost |
| Blocked by | OQ-002 (PCSM constraint language), OQ-010 (SAG grammar) |
| Deferred work | Neural and symbolic synthesis at scale |

---

## 17.5 Original Phase 4 — Verification and Safe Execution (MVP)

| Field | Content |
|---|---|
| Objective | Test and reject candidates based on explicit correctness conditions |
| Tasks | Vertex-cover feasibility checker; property-based testing; Z3 integration for supported constraints; verification states; isolated execution; timeouts and resource limits |
| Dependencies | Original Phase 3 candidate generation |
| Modules | MOD-A-009 Verification; MOD-A-011 Execution Sandbox |
| Research contribution | Operational verification; supports RC-002 (PCSM) |
| Experiment contribution | Prerequisite for EXP-001 (verification), EXP-003 (proof-guided search). |
| Deliverables | Candidates can be tested and rejected based on explicit correctness conditions |
| Verification obligations | Feasibility invariant checked; Verified/Tested/Unverified/Rejected assigned correctly |
| Reproducibility requirements | Solver version, configuration, execution limits recorded |
| Exit criteria | A feasible candidate can be marked Tested; an infeasible candidate is Rejected with evidence |
| Failure conditions | Tested candidate is promoted to Verified without discharged obligation |
| Blocked by | OQ-008 (sandbox technology), OQ-012 (mapping proof obligations) |
| Deferred work | General program verification beyond supported encodings |

---

## 17.6 Original Phase 5 — Evaluation and Experimentation (MVP)

| Field | Content |
|---|---|
| Objective | Produce reproducible experimental evidence |
| Tasks | Greedy and exact baselines; runtime profiling; memory measurement; experiment configurations; random seeds; statistical comparisons; benchmark reports |
| Dependencies | Original Phase 4 verification |
| Modules | MOD-A-010 Evaluation; MOD-A-012 System A Repository Adapter |
| Research contribution | Operational evaluation; supports all experiments |
| Experiment contribution | EXP-001, EXP-002, EXP-003, EXP-005, EXP-006 fully enabled here. EXP-004 remains post-MVP (original Phase 7). |
| Deliverables | Reproducible experimental evidence |
| Verification obligations | Correctness and efficiency evaluated separately |
| Reproducibility requirements | Dataset hash, environment, seed, candidate lineage, raw measurements recorded |
| Exit criteria | A benchmark report can be generated and reproduced from stored artifacts |
| Failure conditions | Results cannot be traced to candidate lineage and environment |
| Blocked by | OQ-013 (benchmark dataset), OQ-014 (hardware environment) |
| Deferred work | Large-scale cross-domain experiments |

---

## 17.7 Post-MVP phases

| Original phase | Deferred scope | Why deferred |
|---|---|---|
| Phase 6 | System B Research Intelligence | Depends on MVP repository artifacts and verification evidence |
| Phase 7 | CDAT, DSM, SADC | Depends on sufficient MVP experiment history |
| Phase 8 | Publication and IP investigation | Depends on validated MVP results and ablations |

---

## 17.8 MVP constraint summary

| Constraint | Status |
|---|---|
| Minimum Vertex Cover is first demonstrator | [REQUIREMENT] |
| Original Phases 1–5 are critical path | [REQUIREMENT] |
| Original Phases 6–8 are post-MVP | [REQUIREMENT] |
| No promise that all five research contributions are fully implemented in MVP | [REQUIREMENT] |
| No time estimates without [ESTIMATE] label | [REQUIREMENT] |

---

**Open questions:** OQ-013 (benchmark dataset), OQ-014 (hardware environment), OQ-010, OQ-011, OQ-002, OQ-008, OQ-012.  
**Assumptions introduced:** ASM-006 (Phase 1 deliverable is design documents and repository scaffold; implementation begins in later engineering phases).  
**Traceability:** REQ-MVC-001, RC-001, RC-002, EXP-001..EXP-006, DEC-MVP-001.
