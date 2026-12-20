# Section 1 — Actors, Stakeholders, and Primary Use Cases

**Section owner:** Taha (Phase 1)  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]

---

## 1.1 Actor register

| Actor ID | Actor | Type | Responsibilities | Allowed actions | Trust boundary |
|---|---|---|---|---|---|
| ACT-001 | Researcher | Human | Submit problems, review candidates, inspect evidence | Create problem specs, read repository artifacts, trigger experiments | Authenticated user |
| ACT-002 | System operator | Human | Configure runtime, monitor execution | Manage resources, start/stop jobs, review audit logs | Privileged operator |
| ACT-003 | System A — Algorithm Discovery Engine | System | Generate, evolve, verify, evaluate candidates | Read problem specs, write candidate records and verification evidence | System A boundary |
| ACT-004 | System B — Research Intelligence | System | Retrieve literature, extract knowledge, propose hypotheses | Read research queries, write research artifacts | System B boundary |
| ACT-005 | Shared Knowledge and Experiment Repository | System | Persist and version artifacts | Read/write according to artifact ownership | Integration boundary |
| ACT-006 | SMT solver (Z3) | External tool | Check supported logical constraints | Receive encoding, return SAT/UNSAT/UNKNOWN | External tool boundary |
| ACT-007 | Execution sandbox | External environment | Run generated candidates under limits | Execute code, enforce CPU/memory/time limits | Isolation boundary |
| ACT-008 | Benchmark environment | External environment | Provide datasets and measurement | Serve input instances, record runtime/memory | Controlled environment |
| ACT-009 | Literature sources | External service | Provide publication metadata and documents | Serve metadata and documents | Untrusted external |

[REQUIREMENT] Human stakeholders do not all have the same permissions. Researcher and operator are distinct roles.

---

## 1.2 Primary use cases

### UC-001 — Define a Minimum Vertex Cover problem

| Field | Content |
|---|---|
| Actor | Researcher |
| Preconditions | Researcher is authenticated |
| Trigger | Researcher enters a problem description |
| Main workflow | 1. Researcher describes MVC. 2. System converts description to structured mathematical specification. 3. Specification is validated. 4. Specification is stored in the repository. |
| Alternative workflows | If validation fails, the specification is returned with errors and not stored as valid. |
| Outputs | Validated MVC problem specification artifact |
| Failure conditions | Malformed graph input, missing objective, missing constraint |
| Verification obligations | Specification must satisfy the MVC formal definition in Section 0.3 |

### UC-002 — Represent an algorithm as a SAG

| Field | Content |
|---|---|
| Actor | System A |
| Preconditions | A valid problem specification exists |
| Trigger | A candidate algorithm structure is available |
| Main workflow | 1. Operations, dependencies, control flow, invariants, pre/postconditions, complexity annotations and transformation constraints are encoded. 2. SAG is validated against typing rules. 3. SAG is serialised and stored with provenance. |
| Alternative workflows | If well-formedness fails, the candidate is recorded as invalid and not eligible for evolution. |
| Outputs | Validated SAG artifact with lineage and verification state |
| Failure conditions | Type mismatch, missing invariant, invalid control-flow structure |
| Verification obligations | Well-formedness, type consistency, invariant presence |

### UC-003 — Inspect a candidate's verification status

| Field | Content |
|---|---|
| Actor | Researcher |
| Preconditions | A candidate record exists in the repository |
| Trigger | Researcher opens the verification view |
| Main workflow | 1. System retrieves verification state and evidence. 2. Researcher sees Verified / Tested / Unverified / Rejected with the evidence that supports it. |
| Alternative workflows | If no evidence exists, the state is Unverified. |
| Outputs | Read-only verification evidence view |
| Failure conditions | Missing evidence record |
| Verification obligations | State must not be displayed as Verified unless the proof obligation is discharged |

### UC-004 — Propose a research hypothesis from literature

| Field | Content |
|---|---|
| Actor | System B |
| Preconditions | Literature metadata is available |
| Trigger | Researcher submits a research query |
| Main workflow | 1. System retrieves documents. 2. Extracts claims, methods, results, limitations. 3. Proposes a hypothesis with supporting sources and falsification conditions. 4. Stores the hypothesis artifact in the repository. |
| Alternative workflows | If source evidence is insufficient, the hypothesis is marked [PROPOSED] and not treated as confirmed. |
| Outputs | Research hypothesis artifact with provenance |
| Failure conditions | Fabricated citation, unsupported claim |
| Verification obligations | Every claim must reference a retrieved source |

[REQUIREMENT] System B must not directly mutate System A's candidate state. Use cases that cross the boundary must write a repository artifact.

---

**Open questions:** OQ-006 (permission model detail for researcher vs operator).  
**Assumptions introduced:** ASM-002 (authentication is required for human actors in the target system).  
**Traceability:** REQ-MVC-001, RC-001, MOD-REPO, EXP-001.
