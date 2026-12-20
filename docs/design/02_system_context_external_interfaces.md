# Section 2 — System Context and External Interfaces

**Section owner:** Taha (Phase 1)  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]

---

## 2.1 System context diagram

```mermaid
flowchart LR
    R[Researcher / Operator] -->|problem spec, queries| UI[PROMETHEUS UI]
    UI --> A[System A - Algorithm Discovery Engine]
    UI --> B[System B - Research Intelligence]
    A -->|read/write artifacts| REPO[(Shared Knowledge and Experiment Repository)]
    B -->|read/write artifacts| REPO
    A --> Z3[Z3 SMT Solver]
    A --> SBX[Execution Sandbox]
    A --> BENCH[Benchmark Environment]
    B --> LIT[Literature Sources]
    REPO --> A
    REPO --> B
    A -.->|PROHIBITED direct call| B
    B -.->|PROHIBITED direct call| A
```

[REQUIREMENT] The only permitted communication path between System A and System B is through the Shared Knowledge and Experiment Repository. Direct System A-to-System B calls are prohibited.

---

## 2.2 External interface register

| Interface ID | External system | Owner | Purpose | Input | Output | Trust level | Failure modes | Reproducibility implications |
|---|---|---|---|---|---|---|---|---|
| EXT-001 | Z3 SMT solver | System A | Check supported logical constraints | SMT encoding of constraints | SAT / UNSAT / UNKNOWN / timeout | Trusted tool, bounded encoding | Timeout, unsupported theory, malformed encoding | Solver version and configuration must be recorded |
| EXT-002 | Execution sandbox | System A | Run generated candidates under resource limits | Candidate program, resource limits | Exit status, stdout/stderr, metrics | Isolated, untrusted code | Timeout, OOM, crash, escape attempt | Container image, limits, runtime version must be recorded |
| EXT-003 | Benchmark environment | System A | Provide input instances and measurement | Graph instances, configuration | Runtime, memory, solution quality | Controlled | Missing instance, corrupted dataset | Dataset identity, version/hash, split must be recorded |
| EXT-004 | Literature sources | System B | Retrieve publication metadata and documents | Query, identifiers | Metadata, documents | Untrusted external | API failure, missing document, rate limit | Retrieval timestamp, source identifier, document hash must be recorded |
| EXT-005 | Shared Repository | System A and B | Persist and version artifacts | Artifact write requests | Artifact identifiers, read results | Integration boundary | Write conflict, integrity failure | Artifact version, provenance, lineage must be recorded |

---

## 2.3 Prohibited interfaces

| Prohibited path | Reason |
|---|---|
| System A -> System B direct API call | Violates architectural separation |
| System B -> System A candidate mutation | System B must not mutate System A state |
| System A or B -> repository private database access outside contract | Violates integration boundary |
| Hidden message queue between A and B | Undocumented communication |

---

## 2.4 Interface contract example — EXT-001 (Z3)

CODE-ADJACENT: CONTRACT ONLY

| Field | Content |
|---|---|
| Contract name | Z3ConstraintCheck |
| Owner | System A - Verification module |
| Inputs | Encoding identifier, formal constraint set, solver configuration, timeout |
| Outputs | Result status (SAT / UNSAT / UNKNOWN / TIMEOUT / MALFORMED), evidence reference |
| Preconditions | Encoding is well-formed and within the supported theory |
| Postconditions | Result is recorded with solver version and configuration |
| Errors | Timeout, unsupported theory, malformed encoding |
| Side effects | Evidence record written to repository |
| Verification obligations | Result must not be interpreted as proof of executable correctness beyond the encoded model |

---

**Open questions:** OQ-007 (literature source API keys and rate limits), OQ-008 (sandbox technology choice).  
**Assumptions introduced:** ASM-003 (Z3 is the initial SMT solver per source).  
**Traceability:** REQ-EXT-001, MOD-VERIFY, RC-002 (PCSM), EXP-003.
