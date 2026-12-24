# Section 18 — Open Questions and Decisions Log

**Section owner:** Phase 1 (Taha) initial consolidation; final owner Phase 5  
**Scope:** Consolidates all [OPEN QUESTION] and [ASSUMPTION] items raised in Sections 0, 1, 2, 3, 5, 17, 4 and any subsequent phase contributions.  
**Evidence labels:** [OPEN QUESTION] / [ASSUMPTION] / [DECISION]  
**Rule:** No unresolved question is silently closed here. To close an item, add a DEC-xxx entry with evidence reference and update the OQ status to CLOSED.

---

## 18.1 Open questions register

### OQ-001 — SAG executable mapping proof obligations
- **Question:** What proof obligations must be discharged to claim that a SAG-to-executable mapping preserves semantics?
- **Why it matters:** Section 5.11 requires a mapping contract but the source does not provide a proof system. Without this, no mapping can be honestly labelled "Verified".
- **Affected subsystem:** System A — MOD-A-005; Section 7 verification.
- **Source references:** PROMETHEUS blueprint Stage 2; Section 5.11.
- **Available options:** (A) No formal proof; testing only. (B) Per-node-type proof obligations discharged manually. (C) Automated proof with Z3 where tractable, manual elsewhere.
- **Trade-offs:** A is fast but weakens the Verified state. B is strong but expensive. C is pragmatic but needs maintenance.
- **Recommendation:** C, marked [PROPOSED].
- **Evidence required:** Worked example of a mapping proof for one MVC candidate.
- **Decision owner:** Taha + Phase 3 owner.
- **Status:** OPEN.

### OQ-002 — PCSM constraint language
- **Question:** What formal language expresses the constraints that guide PCSM mutation and evaluate proof obligations?
- **Why it matters:** Section 6 (Phase 2) and Section 7 (Phase 3) both depend on it. Without it, PCSM constraint evaluation is undefined.
- **Affected subsystem:** System A — MOD-A-008; MOD-A-009.
- **Source references:** PROMETHEUS blueprint Stage 4 and Stage 5; Section 6.
- **Available options:** (A) SMT-LIB expressions via Z3. (B) Domain-specific declarative constraint language. (C) Custom DSL translated to Z3.
- **Trade-offs:** A is standard but verbose. B has ecosystem cost. C is expressive but requires language maintenance.
- **Recommendation:** A initially [PROPOSED] (Z3 is source-recommended).
- **Evidence required:** One MVC feasibility constraint encoded and solved; one PCSM rejection flow worked through.
- **Decision owner:** Phase 2 owner.
- **Status:** CLOSED (DEC-001).
### OQ-003 — CDAT transfer-success criteria
- **Question:** What evidence qualifies as a "successful" cross-domain transfer?
- **Why it matters:** Source says "do not claim cross-domain generalization based on one successful example". Without formal criteria, EXP-004 is unfalsifiable.
- **Affected subsystem:** System A CDAT (post-MVP); EXP-004.
- **Source references:** PROMETHEUS blueprint Stage 7 and EXP-004.
- **Available options:** (A) Structural similarity score. (B) Verified transfer under target-domain verification. (C) Empirical improvement over target-domain baselines under comparable budget.
- **Trade-offs:** A is cheap but meaningless. B is necessary but not sufficient. C is the gold standard and must be measured.
- **Recommendation:** Both B and C required for "successful transfer"; A is only a pre-filter [PROPOSED].
- **Evidence required:** One worked transfer from graph to scheduling with verification and baseline comparison.
- **Decision owner:** Phase 4 owner + Phase 3 owner.
- **Status:** OPEN.

### OQ-004 — DSM retrieval and reuse policy
- **Question:** What retrieval policy should DSM use to surface previous discoveries for a new problem?
- **Why it matters:** Source says DSM preserves discovery history but does not specify how retrieval is triggered or which history is reusable.
- **Affected subsystem:** Post-MVP; DSM.
- **Source references:** PROMETHEUS blueprint Contribution 4.
- **Available options:** (A) Full-text similarity search. (B) Structural graph similarity on SAGs. (C) Feature-vector similarity with domain and verification-state filters.
- **Trade-offs:** A is cheap but ignores structure. B is expensive but semantically rich. C is balanced but needs a feature extractor.
- **Recommendation:** C initially [PROPOSED].
- **Evidence required:** Retrieval precision measurement on past search history.
- **Decision owner:** Phase 5 owner.
- **Status:** OPEN.

### OQ-005 — SADC adaptation policy
- **Question:** What adaptation policy should SADC apply to reallocate discovery budget across strategies?
- **Why it matters:** Source says "a practical first version can use rule-based adaptation; learned controllers come later". The first policy must be specified before SADC can be designed.
- **Affected subsystem:** Post-MVP; SADC.
- **Source references:** PROMETHEUS blueprint Contribution 5.
- **Available options:** (A) Rule-based heuristic (success rate thresholds). (B) Multi-armed bandit. (C) Learned policy.
- **Trade-offs:** A is source-suggested for MVP. B is theoretically sound but needs assumptions on stationarity. C requires data.
- **Recommendation:** A initially [PROPOSED].
- **Evidence required:** One search run showing budget reallocation effect.
- **Decision owner:** Phase 5 owner.
- **Status:** OPEN.

### OQ-006 — Permission model detail for researcher vs operator
- **Question:** What roles exist and what permissions does each have?
- **Why it matters:** Sections 1 and 3 assume role distinction, but the source does not list roles.
- **Affected subsystem:** Shared Repository — MOD-R-004.
- **Source references:** Section 1.1; Section 3.3.
- **Available options:** (A) Single authenticated user with full access. (B) Role-based: Researcher (read/write own artifacts), Operator (configure runtime, manage resources). (C) Full RBAC with delegation.
- **Trade-offs:** A is simple but unsafe. B matches Section 1.1 role distinction. C is overkill for MVP.
- **Recommendation:** B [PROPOSED].
- **Evidence required:** Permission matrix table in Section 1 and MOD-R-004.
- **Decision owner:** Taha + Phase 3 owner.
- **Status:** OPEN.

### OQ-007 — Literature source API keys and rate limits
- **Question:** Which literature sources are accessed, with what auth and rate-limit assumptions?
- **Why it matters:** System B retrieval depends on it; failure modes and caching strategy are undefined without it.
- **Affected subsystem:** Post-MVP; System B retrieval.
- **Source references:** PROMETHEUS blueprint Section 4.1.
- **Available options:** (A) OpenAlex free tier. (B) Paid tier for multiple sources. (C) Self-hosted mirror.
- **Trade-offs:** A has rate limits. B costs money. C requires maintenance.
- **Recommendation:** A initially [PROPOSED].
- **Evidence required:** Retrieval throughput measured under rate limits.
- **Decision owner:** Phase 4 owner.
- **Status:** OPEN.

### OQ-008 — Sandbox technology choice
- **Question:** Which isolation technology should run generated candidates?
- **Why it matters:** Source says "Docker alone should not be treated as a complete security guarantee". The isolation mechanism must be specified with its threat model.
- **Affected subsystem:** System A — MOD-A-011.
- **Source references:** PROMETHEUS blueprint Stage 9.
- **Available options:** (A) Docker container + resource limits. (B) Firecracker microVM. (C) Wasm-based isolation.
- **Trade-offs:** A is common and cheap but weaker isolation. B is stronger but complex. C has language/runtime restrictions.
- **Recommendation:** A + explicit resource limits as MVP baseline, with documented threat model [PROPOSED].
- **Evidence required:** Threat model document; escape-attempt test results.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-009 — Repository concurrency and conflict policy
- **Question:** How does the repository handle concurrent writes to the same artifact?
- **Why it matters:** System A and System B may write to the same artifact lineage in overlapping windows.
- **Affected subsystem:** Shared Repository — MOD-R-001.
- **Source references:** Section 3.3.
- **Available options:** (A) Optimistic concurrency with version check on write. (B) Pessimistic locking. (C) Append-only immutable version chain (no updates, only new versions).
- **Trade-offs:** A is simple but requires retry. B has deadlock risk. C is safest but limits in-place updates (only new versions).
- **Recommendation:** C for verification evidence; A for other artifacts [PROPOSED].
- **Evidence required:** Conflict-detection test; retry policy documented.
- **Decision owner:** Taha + Phase 5 owner.
- **Status:** OPEN.

### OQ-010 — Complete SAG grammar
- **Question:** What is the complete node/edge grammar for SAG?
- **Why it matters:** Section 5.2–5.3 list a proposed subset. Phase 2 mutation operators and Phase 3 verification obligations depend on the complete grammar.
- **Affected subsystem:** System A — MOD-A-002.
- **Source references:** PROMETHEUS blueprint Stage 2.
- **Available options:** (A) Extend the proposed tuple based on source examples. (B) Produce formal BNF from source if source has one — source does not. (C) Leave as tuple, refine when Phase 2/3 feedback arrives.
- **Trade-offs:** A is immediate but may need revision. B is not possible without source. C is honest but defers the design.
- **Recommendation:** A [PROPOSED], subject to Phase 2 and Phase 3 review.
- **Evidence required:** Phase 2 mutation operators expressible in the grammar; Phase 3 obligations expressible.
- **Decision owner:** Taha + Phase 2 owner + Phase 3 owner.
- **Status:** OPEN.

### OQ-011 — Complete SAG type system
- **Question:** What is the complete type system for SAG nodes and edges?
- **Why it matters:** Well-formedness and mutation validity depend on it.
- **Affected subsystem:** System A — MOD-A-004.
- **Source references:** Section 5.4.
- **Available options:** (A) Simple nominal types (input_graph, vertex_set, vertex, integer, boolean). (B) Dependent types. (C) Gradual typing.
- **Trade-offs:** A is fast and enough for MVC. B is expressive but complex. C is flexible but harder to verify.
- **Recommendation:** A for MVP [PROPOSED].
- **Evidence required:** MVC candidate SAGs fully typed under the system.
- **Decision owner:** Taha + Phase 3 owner.
- **Status:** OPEN.

### OQ-012 — Semantics-preservation proof obligations for SAG-to-executable mapping
- **Question:** What exactly must be proved (and how) to claim a SAG-to-executable mapping preserves semantics?
- **Why it matters:** Section 5.11 requires the contract but forbids claiming semantics preservation without proof obligations discharged. Without this question resolved, no mapping can honestly reach Verified.
- **Affected subsystem:** System A — MOD-A-005; Section 7.
- **Source references:** PROMETHEUS blueprint Stage 2; Section 5.11.
- **Available options:** (A) No proof; only empirical testing. (B) Per-node-type proof obligations discharged manually. (C) Hybrid: automated where Z3 supports the encoding; manual elsewhere.
- **Trade-offs:** A leaves Verified unreachable for mapping. B is strong but expensive. C matches OQ-001 recommendation.
- **Recommendation:** C [PROPOSED] — consistent with OQ-001.
- **Evidence required:** Worked example for one MVC mapping showing discharged obligations.
- **Decision owner:** Taha + Phase 3 owner.
- **Status:** OPEN.

### OQ-013 — Benchmark dataset for MVP
- **Question:** Which graph instances form the MVP benchmark?
- **Why it matters:** EXP-001, EXP-002, EXP-005 depend on dataset. Source does not specify.
- **Affected subsystem:** System A evaluation; EXP-001, EXP-002, EXP-005.
- **Source references:** PROMETHEUS blueprint Section 8.2 and EXP section.
- **Available options:** (A) DIMACS graph instances. (B) SNAP datasets. (C) Synthetic graphs (Erdős–Rényi, Barabási–Albert) with declared generator and seed.
- **Trade-offs:** A is standard for vertex cover. B is large-scale. C allows full control of size and structure.
- **Recommendation:** A + C for MVP; B reserved for post-MVP [PROPOSED].
- **Evidence required:** Dataset identity, version, hash, splits recorded in repository.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-014 — Hardware environment for MVP evaluation
- **Question:** What hardware and OS configuration will measure runtime and memory?
- **Why it matters:** Source says empirical runtime is environment-dependent; reproducibility requires the environment recorded.
- **Affected subsystem:** System A evaluation; EXP-005.
- **Source references:** PROMETHEUS blueprint Stage 6.
- **Available options:** (A) Single workstation. (B) Small cluster. (C) Cloud compute with pinned instances.
- **Trade-offs:** A is cheap. B is reproducible but expensive. C is flexible but cost variable.
- **Recommendation:** A for MVP with environment fully recorded [PROPOSED].
- **Evidence required:** Environment specification artifact recorded with each experiment.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-015 — Interface contract schema versioning
- **Question:** How are interface contracts versioned when a module expands a stub?
- **Why it matters:** Phase 2–5 will each expand their modules; without a versioning rule, consumer modules may face breaking changes silently.
- **Affected subsystem:** Section 4.8 interface registry.
- **Source references:** Section 4.9.
- **Available options:** (A) Semantic version on interface contracts. (B) Version tied to module version. (C) No versioning until Phase 5.
- **Trade-offs:** A is standard. B is simpler but coarser. C risks silent breakage.
- **Recommendation:** A [PROPOSED].
- **Evidence required:** Version bump visible in interface registry; consumer modules notified.
- **Decision owner:** Taha + Phase 2/3/4/5 owners.
- **Status:** OPEN.

### OQ-016 — IF-006 consumer coordination between Phase 2 and Phase 3
- **Question:** Who owns the coordination of IF-006 (SAGToExecutable) between MOD-A-005 (Phase 1 producer) and MOD-A-011 (Phase 3 consumer)?
- **Why it matters:** A cross-phase interface without clear ownership risks silent drift.
- **Affected subsystem:** Interface registry; MOD-A-005; MOD-A-011.
- **Source references:** Section 4.8.
- **Available options:** (A) Producer (Phase 1) owns the contract; Phase 3 conforms. (B) Consumer (Phase 3) owns the contract. (C) Joint ownership with a shared contract document.
- **Trade-offs:** A is common. B matches "consumer needs". C is collaborative but slower.
- **Recommendation:** A [PROPOSED] with periodic review by Phase 3.
- **Evidence required:** Phase 3 confirms the contract is usable for sandbox handoff.
- **Decision owner:** Taha + Phase 3 owner.
- **Status:** OPEN.

---

## 18.2 Assumptions register

| ID | Assumption | Scope | Status |
|---|---|---|---|
| ASM-001 | Phase 1 produces Markdown design documents only; no runnable code | Phase 1 deliverable | Active |
| ASM-002 | Authentication is required for human actors in the target system | Section 1.1 | Active |
| ASM-003 | Z3 is the initial SMT solver (per source) | Section 2.2 | Active |
| ASM-004 | Artifact ownership is write-exclusive to the owning system | Section 3.3, MOD-R-004 | Active |
| ASM-005 | The proposed SAG tuple and typing rules are a starting formalisation, subject to OQ-010 and OQ-011 | Section 5.1 | Active |
| ASM-006 | Phase 1 deliverable is the design documents and repository scaffold; implementation begins in original Phase 1/2 tasks | Section 17 | Active |
| ASM-007 | Module IDs are stable once assigned; expanding a module does not create a new ID | Section 4.9 | Active |

[REQUIREMENT] An assumption stays active until a DEC-xxx entry cites evidence and changes its status to `Resolved` or `Refuted`.

---

## 18.3 Source contradictions

**None found in Phase 1 scope.**

Both source documents (the PROMETHEUS blueprint and the master design prompt) agree on:

- Phases 1–8 and their definitions.
- The four verification states (Verified / Tested / Unverified / Rejected).
- The named research contributions (SAG / PCSM / CDAT / DSM / SADC).
- The MVP critical path (Phases 1–5).
- The Minimum Vertex Cover demonstrator.
- System A / System B separation with the Shared Repository as the only communication boundary.

No contradictory statements were identified during Phase 1.

---

## 18.4 Missing definitions (source gaps)

| Gap | Impact | Related OQ |
|---|---|---|
| Complete SAG node/edge grammar | Blocks final mutation operator and obligation design | OQ-010 |
| Complete SAG type system | Blocks well-formedness completeness | OQ-011 |
| Semantics-preservation proof obligations | Blocks Verified status for mapping | OQ-001, OQ-012 |
| PCSM constraint language | Resolved for the MVC demonstrator by DEC-001; broader constraint-language support remains outside the current decision. | OQ-002 |
| CDAT transfer-success criteria | Blocks EXP-004 falsifiability | OQ-003 |
| DSM retrieval policy | Blocks DSM implementation | OQ-004 |
| SADC adaptation policy | Blocks SADC implementation | OQ-005 |
| MVP benchmark dataset | Blocks EXP-001, EXP-002, EXP-005 | OQ-013 |
| MVP hardware environment | Blocks reproducibility for EXP-005 | OQ-014 |

---

## 18.5 Unresolved System A / System B boundaries

| Item | Status | Notes |
|---|---|---|
| Direct A → B call prohibition | [REQUIREMENT] | Enforced by MOD-A-012 and MOD-B-006 |
| Repository-mediated async workflow artifacts | [OPEN QUESTION] | Only synchronous artifact reads/writes are defined in Phase 1; async patterns would need artifact schemas and state transitions |
| Cross-system read permission for verification evidence | [PROPOSED] | Section 3.3 permits read; MOD-R-004 formalises it |
| Research-gap artifact consumption by System A | [PROPOSED] | System A would read System B's gap artifact via repository; not designed in Phase 1 |

---

## 18.6 Decisions register

### DEC-001 — Adopt SMT-LIB via Z3 for PCSM Constraints

- **Decision ID:** DEC-001
- **Decision statement:** Adopt Option A (SMT-LIB expressions evaluated using Z3) as the constraint representation and evaluation approach for the MVC demonstrator in PCSM.
- **Evidence reference:**
  - `experiments/phase2/experiment_01_mvc_z3.md`
  - `experiments/phase2/experiment_02_pcsm_rejection.md`
  - `experiments/phase2/experiment_03_smtlib_test.md`
- **Source reference:** `docs/design/06_evolution_and_pcsm.md`, Section 6.6.
- **Affected sections:** Section 6.6; MOD-A-008 in `docs/design/04_module_register.md`.
- **Affected OQs closed:** OQ-002.
- **Decision owner:** Phase 2 owner.
- **Date:** 2026-12-24

[REQUIREMENT] A DEC-xxx entry must include: decision ID, decision statement, evidence reference, source reference, affected sections, affected OQs closed (if any), decision owner, date.

Phase 1 did not close any OQ. Phase 2 has closed OQ-002 through DEC-001. Further decisions are expected from Phase 2 (mutation operator vocabulary) and Phase 3 (verification obligation taxonomy, Z3 encoding scope).

---

## 18.7 Coordination protocol for Phases 2–5

1. Read this section before starting your phase.
2. Add new OQ entries with the next unused ID (currently OQ-017 onward).
3. Add new ASM entries with the next unused ID (currently ASM-008 onward).
4. Add DEC-xxx entries when you decide an OQ or confirm an ASM. Do not delete the OQ; change its status to `CLOSED` with a DEC reference.
5. If you discover a contradiction between sources, add it to 18.3.
6. If you discover a missing definition, add it to 18.4.
7. Report new OQs and DECs to the group chat before the next commit.

---

**Open questions:** none new in this consolidation beyond the 16 listed.  
**Assumptions introduced:** none new beyond ASM-007.  
**Traceability:** OQ-001..016, ASM-001..007, DEC-001, Sections 0, 1, 2, 3, 4, 5, 6, 17.
