# Section 3 — Subsystem Decomposition

**Section owner:** Taha (Phase 1)  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]

---

## 3.1 System A — Algorithm Discovery Engine

```mermaid
flowchart TB
    A0[System A Orchestrator] --> A1[Problem Understanding]
    A0 --> A2[SAG Representation]
    A0 --> A3[Synthesis and Evolution]
    A0 --> A4[Proof-Constrained Mutation]
    A0 --> A5[Verification]
    A0 --> A6[Evaluation]
    A0 --> A7[Execution]
    A0 --> A8[Repository Adapter]
    A8 --> REPO[(Shared Repository)]
```

| Subsystem ID | Name | Purpose | Responsibilities | Inputs | Outputs | Data ownership | Invariants | Research mapping |
|---|---|---|---|---|---|---|---|---|
| SYS-A-01 | Problem Understanding | Convert human description to formal spec | Parse, validate, store problem specification | Natural-language problem, graph input | Structured problem spec | Problem specs | Spec must satisfy formal MVC definition | REQ-MVC-001 |
| SYS-A-02 | SAG Representation | Typed computational graph representation | Node/edge typing, well-formedness, serialisation | Candidate structure | Validated SAG | SAG artifacts | Type consistency, invariant presence | RC-001 (SAG) |
| SYS-A-03 | Synthesis and Evolution | Generate and transform candidates | Template generation, mutation, crossover, selection | SAG population, fitness | New candidate SAGs | Candidate lineage | Mutation operates on SAG, not source strings | RC-002 (PCSM) |
| SYS-A-04 | Proof-Constrained Mutation | Constraint-guided transformation | Identify affected invariants, generate proof obligations, reject invalid mutations | Mutation proposal, invariants | Accepted/rejected mutation with obligations | Proof obligation records | No mutation accepted as Verified without discharged obligation | RC-002 (PCSM) |
| SYS-A-05 | Verification | Check correctness obligations | Feasibility, optimality where supported, state assignment | Candidate, obligation set | Verification state and evidence | Verification records | Verified / Tested / Unverified / Rejected must remain distinct | Operational |
| SYS-A-06 | Evaluation | Measure performance | Runtime, memory, solution quality, scalability | Candidate, benchmark instance | Metrics and comparison | Evaluation records | Correctness and efficiency evaluated separately | Operational |
| SYS-A-07 | Execution | Run candidates safely | Sandboxing, limits, monitoring | Candidate program, limits | Execution result and audit log | Execution records | Generated code is never automatically safe | Operational |
| SYS-A-08 | Repository Adapter | Enforce integration boundary | Read/write artifacts through repository contract | Artifact operations | Artifact identifiers and versions | No private data store | All external communication goes through repository | Operational |

[REQUIREMENT] System A must not directly call System B.

---

## 3.2 System B — Research Intelligence

```mermaid
flowchart TB
    B0[System B Orchestrator] --> B1[Research Query Engine]
    B0 --> B2[Literature Retrieval]
    B0 --> B3[Knowledge Extraction]
    B0 --> B4[Research Reasoning]
    B0 --> B5[Report Generation]
    B0 --> B6[Repository Adapter]
    B6 --> REPO[(Shared Repository)]
```

| Subsystem ID | Name | Purpose | Responsibilities | Inputs | Outputs | Data ownership | Invariants | Research mapping |
|---|---|---|---|---|---|---|---|---|
| SYS-B-01 | Research Query Engine | Understand research queries | Identify topic, concepts, depth, mode | Natural-language query | Structured query | Query records | Depth and mode are separate settings | Operational |
| SYS-B-02 | Literature Retrieval | Acquire sources | Query academic sources, deduplicate, version | Structured query | Document metadata and documents | Literature records | Never fabricate citations | RC-003 (CDAT support) |
| SYS-B-03 | Knowledge Extraction | Extract claims and methods | Identify objectives, methods, datasets, results, limitations | Documents | Extracted claims with provenance | Extraction records | Extracted statements must be distinguished from interpretations | RC-003 |
| SYS-B-04 | Research Reasoning | Compare, find gaps, propose hypotheses | Methodology comparison, gap representation, hypothesis generation | Extracted claims | Hypotheses, gap analyses | Research artifacts | Gaps must not be represented as confirmed without evidence | RC-003 |
| SYS-B-05 | Report Generation | Produce research reports | Evidence-linked report with expected-results labelling | Research artifacts | Report artifact | Report records | Expected results must never be presented as completed | Operational |
| SYS-B-06 | Repository Adapter | Enforce integration boundary | Write research artifacts to repository | Artifact operations | Artifact identifiers | No private data store | System B must not mutate System A candidates | Operational |

[REQUIREMENT] System B must not directly mutate System A's algorithm candidates.

---

## 3.3 Shared Knowledge and Experiment Repository

```mermaid
flowchart LR
    A[System A] -->|write candidate, evidence| R[(Shared Repository)]
    B[System B] -->|write research artifact| R
    R -->|read problem spec| A
    R -->|read experiment result| B
```

| Artifact type | Owner | Write permission | Read permission | Versioning | Integrity requirement |
|---|---|---|---|---|---|
| Problem specification | System A | System A | System A, System B | Versioned | Valid against formal definition |
| SAG artifact | System A | System A | System A, System B | Versioned with lineage | Type-consistent, invariants present |
| Candidate record | System A | System A | System A, System B | Versioned with parent lineage | Provenance complete |
| Verification evidence | System A | System A | System A, System B | Immutable append | Linked to obligation |
| Evaluation record | System A | System A | System A, System B | Immutable append | Environment and seed recorded |
| Research hypothesis | System B | System B | System A, System B | Versioned | Supporting sources recorded |
| Experiment proposal | System B | System B | System A, System B | Versioned | Testability and falsification conditions recorded |

[REQUIREMENT] The repository must not become an undocumented shared runtime or unrestricted command bus. If asynchronous processing is needed, specify artifacts and state transitions.

---

## 3.4 Cross-system interaction rule

| Interaction | Permitted mechanism | Example |
|---|---|---|
| System A needs a research question | Repository artifact written by System B | Research hypothesis artifact with testability conditions |
| System B needs experiment results | Repository artifact written by System A | Evaluation record with metrics and environment |
| System A needs literature evidence | Repository artifact written by System B | Extracted claim with source citation |
| System B needs candidate status | Repository artifact written by System A | Verification record with state and evidence |

No direct A-to-B or B-to-A command is permitted.

---

**Open questions:** OQ-009 (repository concurrency and conflict policy).  
**Assumptions introduced:** ASM-004 (artifact ownership is write-exclusive to the owning system).  
**Traceability:** REQ-ARCH-001, RC-001, RC-002, RC-003, MOD-REPO.
