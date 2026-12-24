# Section 7 — Verification Design

**Section owner:** Phase 3 (Person 3)  
**Module owned:** `MOD-A-009` — Verification (`SYS-A-05`)  
**Status:** Phase 3 design draft — awaiting review  
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`  
**CODE-ADJACENT: CONTRACT ONLY** for all interface and schema definitions. No runnable verification code is included in this document.

---

## 7.0 Purpose, scope, and compatibility

[REQUIREMENT] This section specifies the formal verification architecture, state model, obligation taxonomy, MVC verification semantics, Z3 solver boundaries, counterexample management, proof management, rejection criteria, evidence model, and typed interface contracts for PROMETHEUS `SYS-A-05` (`MOD-A-009`).

[REQUIREMENT] This design preserves all frozen Phase 1 contracts ([19_phase1_handoff_freeze.md](19_phase1_handoff_freeze.md)) and aligns with Phase 2 PCSM ([06_evolution_and_pcsm.md](06_evolution_and_pcsm.md)) and `DEC-001` (SMT-LIB via Z3 for the MVC demonstrator).

[REQUIREMENT] Four verification properties are kept strictly distinct throughout this section and must never be conflated:

| Property | Formal meaning | What establishes it | What does NOT establish it |
|---|---|---|---|
| **Structural validity** | SAG conforms to well-formedness and typing rules (Section 5.4) | `MOD-A-004` (`IF-005`) returning `is_valid = true` | Unit tests alone; Z3 feasibility check |
| **Feasibility** | Candidate output $C$ satisfies problem constraint $\forall (u,v) \in E : u \in C \lor v \in C$ | Deterministic feasibility checker (per instance) or Z3 fixed-assignment check (bounded instance) | Structural validity alone; optimization over free variables |
| **Optimality** | Candidate output $C$ is feasible **and** $|C| = \min \{ |C'| : C' \text{ feasible for } G \}$ | Exact reference solver or Z3 `Optimize` proving no feasible $C'$ has $|C'| < |C|$ for instance $G$ | Feasibility alone; greedy heuristics; empirical comparison without exact bound |
| **Semantic correctness** | Executable candidate $P$ implements SAG semantics and satisfies postcondition across all valid inputs $G \in \mathcal{D}$ | Discharged `SAGToExecutableMapping` proof obligations (`OQ-001`/`OQ-012`) **plus** universal correctness proof over $\mathcal{D}$ | Finite unit/property tests; bounded Z3 instance checks |

---

## 7.1 Verification architecture

### 7.1.1 Component architecture

```mermaid
flowchart TB
    subgraph UP["Upstream (Phases 1 & 2)"]
        A004["MOD-A-004<br/>SAG Validation (IF-005)"]
        A005["MOD-A-005<br/>SAGToExecutable (IF-006)"]
        A008["MOD-A-008<br/>PCSM (Obligations & Decisions)"]
    end

    subgraph V["SYS-A-05 / MOD-A-009 — Verification"]
        VM["Verification Manager<br/>(pipeline orchestrator & state machine)"]
        POM["Proof Obligation Manager<br/>(obligation generation, tracking & discharge)"]
        TEI["Test Execution Interface<br/>(unit, property-based & assertion dispatch)"]
        Z3A["Z3 SMT Adapter<br/>(EXT-001: Z3ConstraintCheck)"]
        REF["Exact Reference Solver Adapter<br/>(bounded optimality oracle)"]
        CEM["Counterexample Manager<br/>(capture, classify, store, link)"]
        CRM["Candidate Rejection Mechanism<br/>(rejection rules & parent preservation)"]
        VEM["Verification Evidence Manager<br/>(immutable evidence bundle assembly)"]
    end

    subgraph DOWN["Execution & Repository"]
        A011["MOD-A-011<br/>Execution Sandbox (EXT-002)"]
        A012["MOD-A-012<br/>System A Repository Adapter"]
        REPO[("Shared Repository<br/>MOD-R-001..005")]
    end

    A004 -->|ValidationResult| VM
    A005 -->|ExecutableReference + MappingEvidence| VM
    A005 -->|IF-006 ExecutableReference| A011
    A008 -->|ProofObligationList + EvaluationEvidence| POM
    VM --> POM
    VM --> TEI
    VM --> Z3A
    VM --> REF
    TEI -->|execution dispatch — TBD Section 9| A011
    TEI --> CEM
    Z3A --> CEM
    REF --> CEM
    POM --> VM
    CEM --> CRM
    CEM --> VEM
    CRM --> VM
    VM --> VEM
    VEM -->|IF-013 via IF-007| A012
    A012 --> REPO
```

### 7.1.2 Component responsibilities

| Component | Status | Primary responsibility | Key inputs | Key outputs |
|---|---|---|---|---|
| **Verification Manager** | `[PROPOSED]` | Orchestrates staged pipeline; enforces verification state machine and prohibited transitions; blocks promotion without discharged obligations | `VerificationRequest` (`IF-011`), `SAGObject`, `ExecutableReference` | `VerificationResult` (`IF-012`), state transition record |
| **Proof Obligation Manager** | `[PROPOSED]` | Registers obligations from Phase 1 (`INV-*`), Phase 2 (`MOD-A-008` `ProofObligationList`), and Phase 3 (`OBL-*`); tracks discharge status per obligation | `ProofObligationList`, `AffectedInvariants`, mapping contract | `ObligationLedger` with per-obligation status |
| **Test Execution Interface** | `[PROPOSED]` | Dispatches unit tests, property-based tests, and runtime assertions through `MOD-A-011` (`EXT-002`) sandbox; collects pass/fail and traces | `ExecutableReference`, test suite spec, resource limits | `TestSuiteOutcome`, raw assertion results |
| **Z3 SMT Adapter** | `[REQUIREMENT]` (per `EXT-001`, `DEC-001`) | Translates supported obligations to SMT-LIB; invokes Z3 under pinned config and timeout; maps outcomes strictly to `{SAT, UNSAT, UNKNOWN, TIMEOUT, MALFORMED}` | SMT-LIB encoding, solver config, timeout | `Z3OutcomeRecord` (outcome, solver version, model/core if produced) |
| **Exact Reference Solver Adapter** | `[PROPOSED]` | Provides independent optimality oracle on bounded MVC instances (e.g., exhaustive search or exact IP/branch-and-bound) for optimality gap and verification | Graph instance $G=(V,E)$, resource budget | `ExactOptimumRecord` ($\|C^*\|$, witness $C^*$, solver status) |
| **Counterexample Manager** | `[PROPOSED]` | Captures, classifies, deduplicates, stores, and links counterexamples to exact candidate version/genome ID; distinguishes candidate failure from infrastructure failure | Failed test trace, `UNSAT`/refutation witness, uncovered edge | `CounterexampleRecord` (`IF-014`) |
| **Candidate Rejection Mechanism** | `[PROPOSED]` | Applies deterministic rejection criteria (Section 7.9); marks candidate `Rejected` without mutating parent SAG; logs rejection reason and evidence refs | Disconfirmed mandatory obligation, counterexample ref | `RejectionDecision`, immutable link to parent genome ID |
| **Verification Evidence Manager** | `[PROPOSED]` | Assembles immutable, hash-indexed evidence bundles (Section 7.10) and writes them through `MOD-A-012` (`IF-007`) | All component records | `VerificationEvidenceBundle` (`IF-013`) |

### 7.1.3 Candidate traversal through the verification pipeline

[PROPOSED] A candidate travels through five sequential gates. Failure at a gate prevents promotion to higher states; inconclusive solver/runtime outcomes halt promotion without automatic rejection.

1. **Gate 0 — Intake & Lineage Check:** Confirm `genome_id`, `provenance`, `lineage`, and `ProblemSpecification` reference are complete (`MOD-A-002`/`MOD-A-006`/`MOD-A-007`). Candidate enters in `Unverified`.
2. **Gate 1 — Structural Validity Check:** Invoke/verify `MOD-A-004` (`IF-005`) against the 7 well-formedness rules in Section 5.4. Structural failure routes to `Rejected` (structural invalidity).
3. **Gate 2 — Mapping & Obligation Registration:** Register all mandatory and optional obligations (`OBL-*`, `INV-*`, and `MOD-A-008` `ProofObligationList`). If `ExecutableReference` (`MOD-A-005`) is present, record `MappingEvidence` and register `OQ-001`/`OQ-012` mapping obligations as `UNRESOLVED` unless formally discharged.
4. **Gate 3 — Empirical Verification (Testing & Assertions):** Execute unit tests, property-based tests, runtime assertions, and feasibility checks on test instances via `MOD-A-011`.
   - Any confirmed mandatory feasibility/output/type violation on a valid input produces a counterexample and routes to `Rejected`.
   - Passing required test suites with no confirmed violations enables transition `Unverified → Tested`.
   - Infrastructure/sandbox failures do **not** reject the candidate; candidate remains `Unverified` with an infrastructure-failure record.
5. **Gate 4 — Formal Obligation Discharge (Proof & Solver Evaluation):** Evaluate supported obligations via Z3 (`EXT-001`) and/or exact reference solver (bounded instances) and/or formal proof checker (when available).
   - Transition to `Verified` is permitted **only** when **every mandatory obligation for the declared verification scope** is `DISCHARGED`.
   - `UNKNOWN` or `TIMEOUT` leaves the obligation `UNRESOLVED` and the candidate in its prior state (`Tested` or `Unverified`).

### 7.1.4 Integration with SAG and PCSM

- **With `MOD-A-002` / `MOD-A-004` (SAG):** Verification consumes `SAGObject` (`IF-004`) and `ValidationResult` (`IF-005`). It never alters the frozen node/edge vocabulary (Section 5.2–5.3).
- **With `MOD-A-005` (`SAGToExecutableMapping`):** Verification records `MappingEvidence`. Because `OQ-001` and `OQ-012` remain `OPEN`, semantics preservation of the executable mapping is explicitly tracked as an **undischarged obligation** rather than assumed.
- **With `MOD-A-008` (PCSM):** `MOD-A-008` performs **mutation-time** constraint screening (`Accepted / Rejected / Unresolved`). Passing PCSM makes a mutation *eligible for acceptance* into the candidate pool in state `Unverified`; it **never** marks a candidate `Tested` or `Verified` (Section 6.5.6, 6.9.7).

---

## 7.2 Verification state model

[REQUIREMENT] The four verification states frozen in Section 5.10 remain exact and distinct: `Verified`, `Tested`, `Unverified`, `Rejected`. No intermediate or merged state names are introduced into `SAGObject.verification_state`.

### 7.2.1 State specification

| State | Formal meaning | Entry conditions | Required evidence | Permitted operations | Exit conditions | Restrictions | Audit requirements |
|---|---|---|---|---|---|---|---|
| **`Unverified`** | Candidate exists with no sufficient empirical test pass and no confirmed mandatory violation, or has incomplete/inconclusive evidence | Initial state on creation (`MOD-A-006`, accepted `MOD-A-008` mutation); or return from infra failure | `genome_id`, `provenance`, `lineage`, `ProblemSpecification` ref | Structural validation, obligation registration, testing in sandbox, solver evaluation, evolution (flagged unverified), inspection | Pass required Gate 3 suite → `Tested`; confirmed mandatory violation → `Rejected`; full mandatory discharge of declared scope → `Verified` (only if all Gate 1–4 mandatory obligations discharged) | Cannot be reported as tested, feasible-in-general, optimal, or verified; cannot enter final `Verified` benchmark claims | Log creation event, parent lineage, and any inconclusive (`UNKNOWN`/`TIMEOUT`) or infra-failure records |
| **`Tested`** | Candidate passed required empirical test suites (unit, property-based, feasibility checks on declared test instances) with zero confirmed mandatory violations, but at least one mandatory formal proof obligation remains undischarged | Prior state `Unverified`; Gate 1 valid; Gate 3 executed successfully with 0 mandatory violations | Test suite manifest, test seeds, environment spec, `TestSuiteOutcome` (all mandatory tests pass), feasibility checker results, counterexample list = empty for mandatory checks | Benchmarking (`MOD-A-010`) labelled *Tested*, evolution, formal proof/solver evaluation, inspection | All mandatory obligations for declared verification scope discharged → `Verified`; new counterexample violating mandatory obligation → `Rejected` | **Must not** be promoted to `Verified` by additional tests alone; must carry explicit scope caveat ("empirical only") | Immutable append of test evidence bundle, seeds, exact test-set version hash, and state transition entry |
| **`Verified`** | Every mandatory verification obligation for the candidate's **explicitly declared verification scope** (e.g., *SAG-level invariant*, *bounded instance optimality*, or *full semantic correctness*) is formally `DISCHARGED` with inspectable evidence | Prior state `Unverified` or `Tested`; Gate 1 valid; all mandatory obligations in declared scope have status `DISCHARGED`; zero open mandatory counterexamples | Complete `ObligationLedger`, solver/proof artifacts (`EXT-001` version, SMT-LIB encoding hash, proof object or exact certificate), declared scope tag (`OQ-001`/`OQ-012` caveat if executable mapping not formally proved) | Benchmarking (`MOD-A-010`), evolution, repository citation, publication-grade reporting *within declared scope only* | Discovery of sound refutation (counterexample) against a claimed obligation or invalidated proof/solver soundness bug → `Rejected` (or `Unverified` only if external proof artifact is invalidated without candidate counterexample — see `[PROPOSED]` note in §7.2.2) | **Must not** generalize beyond declared verification scope (e.g., bounded Z3 optimality for $G_0$ ≠ universal correctness for all $G$) | Immutable append of full proof/solver certificate, encoding hash, solver version, verifier ID, and exact scope label |
| **`Rejected`** | Candidate violated at least one mandatory structural, type, input/output, feasibility, or invariant obligation, with preserved failure evidence | Prior state `Unverified`, `Tested`, or (rarely, on counterexample/soundness refutation) `Verified` | `RejectionDecision` citing violated obligation ID (`OBL-*`/`INV-*`), `CounterexampleRecord` or `ValidationResult` violation, candidate `genome_id` | Read-only inspection, failure diagnosis, negative-training/feedback analysis, archival | **Terminal for this `genome_id`.** Re-evaluation requires a **new candidate `genome_id`** (e.g., repaired mutation child preserving lineage to rejected sibling/parent) | Cannot be executed in production benchmarks as valid, cannot be promoted, cannot silently overwrite or mutate its parent SAG | Immutable append of rejection record, counterexample link, parent preservation proof, timestamp, and reason code |

### 7.2.2 State-transition diagram

```mermaid
stateDiagram-v2
    [*] --> Unverified : Candidate created / PCSM accepted mutation
    Unverified --> Tested : T1 — Gate 1 valid & Gate 3 mandatory tests pass
    Unverified --> Rejected : T2 — Gate 1 failure or confirmed mandatory violation
    Unverified --> Verified : T3 [PROPOSED] — Gate 1 valid & all mandatory obligations for scope discharged
    Tested --> Verified : T4 — All mandatory obligations discharged
    Tested --> Rejected : T5 — Counterexample violates mandatory obligation
    Verified --> Rejected : T6 [PROPOSED] — Sound counterexample refutes claimed obligation
    Verified --> Unverified : T7 [PROPOSED] — Proof artifact invalidated (no candidate fault)
    Unverified --> Unverified : T8 — UNKNOWN / TIMEOUT / infra failure (stay)
    Tested --> Tested : T9 — UNKNOWN / TIMEOUT / infra failure (stay)
    Rejected --> [*] : Terminal for genome_id (new child genome_id required)
```

### 7.2.3 Formal state-transition table

| ID | From | To | Trigger / guard condition | Required evidence | Status |
|---|---|---|---|---|---|
| `T1` | `Unverified` | `Tested` | Gate 1 passes AND all mandatory Gate 3 tests pass AND zero confirmed mandatory violations | `ValidationResult(valid)`, `TestSuiteOutcome(pass)`, seeds, environment ref | `[REQUIREMENT]` |
| `T2` | `Unverified` | `Rejected` | Gate 1 fails OR Gate 3/4 produces confirmed mandatory violation | `ValidationResult(violations)` OR `CounterexampleRecord` | `[REQUIREMENT]` |
| `T3` | `Unverified` | `Verified` | Gate 1 passes AND all mandatory obligations for declared verification scope are `DISCHARGED` | `ObligationLedger(all discharged)`, proof/solver artifacts, scope tag | `[PROPOSED]` (Note: requires no pending mandatory `OQ-001`/`OQ-012` gaps for executable-level claims) |
| `T4` | `Tested` | `Verified` | All mandatory obligations for declared verification scope are `DISCHARGED` (not merely more tests) | `ObligationLedger(all discharged)`, proof/solver artifacts, scope tag | `[REQUIREMENT]` |
| `T5` | `Tested` | `Rejected` | New counterexample (property test, fuzzer, Z3 refutation, exact oracle) violates a mandatory obligation | `CounterexampleRecord` linked to exact `genome_id` | `[REQUIREMENT]` |
| `T6` | `Verified` | `Rejected` | Sound counterexample refutes an obligation previously marked `DISCHARGED` (e.g., flawed encoding discovered) | `CounterexampleRecord` + encoding/proof flaw note | `[PROPOSED]` |
| `T7` | `Verified` | `Unverified` | External proof/solver artifact invalidated (e.g., hash mismatch, retracted solver version) **without** a candidate counterexample | `IntegrityReport` / solver-errata record; candidate fault = `false` | `[PROPOSED]` |
| `T8` | `Unverified` | `Unverified` | Solver returns `UNKNOWN`/`TIMEOUT`/`MALFORMED` OR sandbox/infrastructure failure | `Z3OutcomeRecord` or `InfraFailureRecord` (candidate NOT rejected) | `[REQUIREMENT]` |
| `T9` | `Tested` | `Tested` | Solver returns `UNKNOWN`/`TIMEOUT`/`MALFORMED` OR sandbox/infrastructure failure | `Z3OutcomeRecord` or `InfraFailureRecord` (prior `Tested` status retained) | `[REQUIREMENT]` |

[OPEN QUESTION] `OQ-017` — Phase 1 specifies the four verification states but does not define downward revocation transitions (`T6`, `T7`). These are explicitly labelled `[PROPOSED]` pending reviewer confirmation.

### 7.2.4 Prohibited transitions

| Prohibited transition | Reason |
|---|---|
| `Tested → Verified` via additional unit/property tests alone | Testing is empirical, not a formal proof obligation discharge |
| `Unverified → Verified` via PCSM `SAT` result alone | PCSM evaluates encoded mutation constraints, not full executable correctness |
| `Unverified → Rejected` on Z3 `UNKNOWN` or `TIMEOUT` | Inconclusive solver outcome is not a refutation |
| `Tested → Rejected` on Z3 `UNKNOWN`, `TIMEOUT`, or sandbox infra crash | Infrastructure/solver limits are not candidate failures |
| `Rejected → Unverified` / `Tested` / `Verified` (same `genome_id`) | Rejected state is terminal for an immutable `genome_id`; must create a new child genome |
| Direct write to `verification_state` bypassing `MOD-A-009` | Enforces evidence integrity and prevents unverified promotion |

### 7.2.5 Verification invariants (`INV-VER-001..005`)

[REQUIREMENT] The following invariants govern `MOD-A-009` and match `docs/design/04_module_register.md` §4.5:

| Invariant ID | Formal requirement | Enforcement point |
|---|---|---|
| `INV-VER-001` | Verification states remain exactly `{Verified, Tested, Unverified, Rejected}`; no intermediate, merged, or alternate state names are written to `SAGObject.verification_state`. | §7.2.1, `IF-012`, `IF-013` |
| `INV-VER-002` | Transition `Tested → Verified` (`T4`) requires formal discharge of all mandatory obligations for the declared `verification_scope`, never additional empirical tests alone. | §7.2.3, §7.2.4, §7.3.2 |
| `INV-VER-003` | Z3 outcomes `UNKNOWN`, `TIMEOUT`, and `MALFORMED`, as well as infrastructure failures (`CE-INFRA-*`), never cause a candidate to transition to `Rejected`. | §7.2.3 (`T8`/`T9`), §7.6.2, §7.7.2, §7.9 |
| `INV-VER-004` | Feasibility (`INV-FEAS` / `OBL-FEA-001`) and optimality (`INV-SPEC-002` / `OBL-OPT-001`) remain strictly separate properties and obligations. | §7.0, §7.3, §7.4.2 |
| `INV-VER-005` | A rejected candidate never mutates its parent SAG; parent preservation is verified across all rejection paths. | §7.1.2, §7.2.1, §7.9 |

---

## 7.3 Verification obligation taxonomy

[PROPOSED] Each obligation carries an ID `OBL-<CAT>-<NNN>`, a mandatory/optional classification, a verification scope (`SAG`, `MAPPING`, `INSTANCE`, or `UNIVERSAL`), and a link to Phase 1/2 invariants.

| Category | Obligation ID | Formal statement / requirement | Priority | Scope | Connected SAG / PCSM element | Primary verification technique |
|---|---|---|---|---|---|---|
| Structural validity | `OBL-STR-001` | SAG satisfies all 7 well-formedness rules in Section 5.4 | Mandatory | `SAG` | `INV-VAL-001`, `MOD-A-004` (`IF-005`) | Static structural validator |
| Type compatibility | `OBL-TYP-001` | Every node has one declared type and every edge connects compatible types | Mandatory | `SAG` | `INV-TYPE`, §5.2–5.4 (`OQ-011`) | Static type checker |
| Input validity | `OBL-INP-001` | Input graph matches `ProblemSpecification` schema (undirected, valid vertex/edge refs) | Mandatory | `INSTANCE` | `N-INPUT`, `MOD-A-001` | Schema & precondition check |
| Output validity | `OBL-OUT-001` | Returned $C$ is a finite subset of $V$ with no duplicates or out-of-range vertices | Mandatory | `INSTANCE` | `N-RETURN`, `INV-OUTPUT` | Postcondition check |
| Preconditions | `OBL-PRE-001` | Every governed `N-OP` / `N-CONTROL` satisfies declared node preconditions | Mandatory | `SAG`/`INSTANCE` | §5.7, `E-INV` | Assertions, invariant check |
| Postconditions | `OBL-PST-001` | Every governed `N-OP` / `N-RETURN` satisfies declared node postconditions | Mandatory | `SAG`/`INSTANCE` | §5.7, `INV-OUTPUT` | Assertions, property-based testing |
| Mathematical invariants | `OBL-INV-001` | Declared invariants preserved or explicitly re-obligated across mutation $A \to A'$ | Mandatory | `SAG` | §5.9, `MOD-A-008` | PCSM SMT-LIB check (`DEC-001`) |
| Termination | `OBL-TRM-001` | Every `N-CONTROL` loop declares a termination condition and halts within bound | Mandatory (bounded) / Optional (formal) | `SAG`/`INSTANCE` | `INV-TERM`, §5.5 | Sandbox timeout + variant check |
| Functional correctness | `OBL-FUN-001` | Executable candidate produces outputs matching specification for all inputs $G \in \mathcal{D}$ | Optional / Future (requires `OQ-001`/`OQ-012`) | `UNIVERSAL` | `MOD-A-005`, `INV-MAP-002` | Formal mapping + universal proof |
| Feasibility | `OBL-FEA-001` | $\forall (u,v) \in E : u \in C \lor v \in C$ | Mandatory | `INSTANCE` (MVP) | `INV-FEAS`, `INV-SPEC-001` | Deterministic checker, PBT, Z3 |
| Optimality | `OBL-OPT-001` | $C$ feasible **and** $\|C\| = \min \{ \|C'\| : C' \text{ feasible for } G \}$ | Optional (mandatory only when claiming optimality) | `INSTANCE` | `INV-SPEC-002` | Exact reference solver / Z3 `Optimize` |
| Complexity | `OBL-CMP-001` | Empirical runtime/space consistent with declared complexity claim (theoretical ≠ empirical) | Optional / Future | `INSTANCE` | §5.8 | Empirical profiling (`MOD-A-010`) |
| Runtime safety | `OBL-SAF-001` | Candidate executes without forbidden syscalls, OOM, unauthorized I/O, or escape | Mandatory | `INSTANCE` | `MOD-A-011` (`EXT-002`) | Sandboxed execution (Section 9) |
| Mapping preservation | `OBL-MAP-001` | Executable candidate faithfully implements validated SAG semantics | Optional / Future (`OQ-001`/`OQ-012`) | `MAPPING` | `MOD-A-005`, §5.11 | Pending proof system (`OQ-012`) |

[REQUIREMENT] No candidate with an undischarged **Mandatory** obligation for its claimed scope may enter `Verified`. Optional/future obligations must be recorded as `NOT_APPLICABLE` or `DEFERRED`, never silently treated as `DISCHARGED`.

### 7.3.2 Scope-to-mandatory-obligation matrix

`[PROPOSED]` Because not every verification claim spans the same domain, each `verification_scope` defines its exact mandatory obligation set. This table prevents premature `Verified` status via `T3` or `T4` without weakening or over-claiming guarantees.

| Verification scope | Mandatory obligations required for `Verified` | Required evidence | Conditions for discharge | Conditions preventing `Verified` status |
|---|---|---|---|---|
| **`SAG`** (static structural/invariant level) `[PROPOSED]` | `OBL-STR-001`, `OBL-TYP-001`, `OBL-INV-001` | `MOD-A-004` `ValidationResult(is_valid=true)`, type-check report, `MOD-A-008`/Z3 invariant check record (if mutated) | Static rules §5.4 pass; affected invariants evaluated with zero refutations and zero unresolved mandatory obligations | Any §5.4 violation; missing type (`OQ-011`) or grammar ambiguity (`OQ-010`) affecting checked node; `UNKNOWN`/`TIMEOUT` on a mandatory invariant check |
| **`MAPPING`** (SAG-to-executable correspondence) `[OPEN QUESTION: OQ-001, OQ-012]` | `OBL-STR-001`, `OBL-TYP-001`, `OBL-MAP-001` | Valid `SAGObject`, `MappingEvidence` (`MOD-A-005`), formal semantics-preservation proof artifact | **Currently unreachable** until a semantics-preservation proof system is defined and discharged under `OQ-001`/`OQ-012` | `OQ-001`/`OQ-012` remain `OPEN`; any node lacks declared executable correspondence (`INV-MAP-001`); empirical testing only |
| **`INSTANCE`** (single graph $G=(V,E)$ feasibility or bounded optimality) `[PROPOSED]` | `OBL-STR-001`, `OBL-TYP-001`, `OBL-INP-001`, `OBL-OUT-001`, `OBL-PRE-001`, `OBL-PST-001`, `OBL-TRM-001` (bounded), `OBL-FEA-001`, `OBL-SAF-001` *(plus `OBL-OPT-001` **only** when claiming instance optimality)* | Validated instance hash, sandbox execution trace (`MOD-A-011`), deterministic feasibility check or Z3 fixed-assignment `SAT` witness; exact oracle or Z3 `UNSAT` refutation certificate if claiming optimality | All listed mandatory obligations `DISCHARGED` for the specific graph instance $G$ (never generalized to other graphs) | Any uncovered edge (`CE-CAND-FEAS`); sandbox/infra failure (`CE-INFRA-*`); Z3 `UNKNOWN`/`TIMEOUT`/`MALFORMED`; claiming optimality without exact/Z3 refutation certificate (`ASM-009`) |
| **`UNIVERSAL`** (all valid graphs $G \in \mathcal{D}$) `[OPEN QUESTION: OQ-001, OQ-012]` | All `SAG` + `MAPPING` + `INSTANCE` mandatory obligations generalized over $\forall G \in \mathcal{D}$, plus `OBL-FUN-001` (and formal `OBL-TRM-001`) | Machine-checked or peer-reviewed formal proof covering all $G \in \mathcal{D}$ plus discharged `OBL-MAP-001` | **Currently unreachable** in MVP; requires formal proof system beyond bounded Z3 instance solving | Relying on finite unit/property tests; relying on bounded Z3 checks; unresolved `OQ-001`/`OQ-012` |

[REQUIREMENT] Achieving `Verified` at scope `SAG` or `INSTANCE` **never** implies `Verified` at scope `MAPPING` or `UNIVERSAL`. The exact `verification_scope` tag must accompany every displayed or reported `Verified` state.

---

## 7.4 Minimum Vertex Cover (MVC) verification specification

### 7.4.1 Mathematical formulation

Given an undirected graph $G = (V, E)$ (per frozen Section 0.3):

- **Candidate output:** A vertex subset $C \subseteq V$.
- **Feasibility constraint (`INV-FEAS`):**
  $$\mathrm{Feasible}(G, C) \iff C \subseteq V \;\land\; \forall \{u, v\} \in E,\; (u \in C \lor v \in C)$$
- **Optimality objective (`INV-SPEC-002`):**
  $$\mathrm{Optimal}(G, C) \iff \mathrm{Feasible}(G, C) \;\land\; \forall C' \subseteq V,\; \bigl(\mathrm{Feasible}(G, C') \implies |C| \le |C'|\bigr)$$

### 7.4.2 Strict separation of feasibility and optimality

| Check | Question answered | Example (Triangle $K_3$, $V=\{0,1,2\}$, $E=\{(0,1),(1,2),(0,2)\}$) | Outcome |
|---|---|---|---|
| **Invalid cover** | Fails `INV-FEAS` | $C = \{1\}$ (edge $(0,2)$ uncovered) | `Feasible = false`, **Rejected** |
| **Non-optimal feasible cover** | Satisfies `INV-FEAS`, fails `INV-SPEC-002` | $C = \{0,1,2\}$ ($\|C\|=3 > 2$) | `Feasible = true`, `Optimal = false` (eligible for `Tested`, **not** optimal) |
| **Optimal feasible cover** | Satisfies both `INV-FEAS` and `INV-SPEC-002` | $C = \{0,1\}$ ($\|C\|=2 = \|C^*\|$) | `Feasible = true`, `Optimal = true` (for $K_3$ only) |

[REQUIREMENT] A greedy vertex-cover algorithm may return a valid (feasible) vertex cover whose cardinality exceeds $|C^*|$. Passing `OBL-FEA-001` does **not** satisfy `OBL-OPT-001`.

### 7.4.3 MVC boundary and edge cases

| Edge case | Mathematical requirement | Expected verifier handling |
|---|---|---|
| Empty graph ($V = \emptyset, E = \emptyset$) | $C = \emptyset$ is feasible and optimal ($\|C\| = 0$) | Verify $C = \emptyset$ |
| No edges ($V \neq \emptyset, E = \emptyset$) | $C = \emptyset$ is uniquely optimal ($\|C\| = 0$); any $C \subseteq V$ is feasible | Check feasibility = true; optimality requires $\|C\| = 0$ |
| Isolated vertex ($v \in V, \deg(v) = 0$) | Including $v$ preserves feasibility but increases $\|C\|$ by 1 | Flag non-optimality if $v \in C$ |
| Self-loop $(v, v) \in E$ | Only $v \in C$ covers $(v, v)$ | Per `ProblemSpecification`: reject self-loop if schema forbids it, else require $v \in C$ |
| Disconnected components | Global cover is the disjoint union of component covers | Verifier checks every edge across all components |
| Duplicate vertices in raw output | Output set semantics require deduplicated $C \subseteq V$ | Reject or flag `OBL-OUT-001` violation per strict output contract |

---

## 7.5 Verification techniques

| Technique | Purpose | Inputs | Outputs | Limitations | Evidence produced | Failure conditions |
|---|---|---|---|---|---|---|
| **Unit testing** | Check deterministic behavior on curated graphs (incl. edge cases §7.4.3) | `ExecutableReference`, curated test cases | Pass/fail per case, trace | Finite inputs only; cannot prove universal correctness | `TestSuiteOutcome`, case logs | Assertion error, exception, timeout, wrong output |
| **Property-based testing (PBT)** | Randomly generate diverse graphs and check `INV-FEAS` / `INV-OUT` | `ExecutableReference`, graph generator, seed, trial count | Pass count or shrinking counterexample | Probabilistic; misses rare adversarial graphs | Seeded generator spec, shrunk counterexample | Any generated graph violates checked property |
| **Runtime assertions** | Enforce node pre/postconditions during execution | Instrumented executable, input instance | Pass or assertion violation trace | Only fires on executed paths; adds overhead | Assertion trace with `node_id` | Assertion fails at runtime |
| **Mathematical invariant checking** | Verify declared SAG invariants hold statically or after mutation | `SAGObject`, `INV-*` definitions | Invariant pass/violation/unresolved | Limited by expressiveness of invariant language | Invariant check record | Invariant contradicted or missing scope |
| **Z3 SMT solver (`EXT-001`)** | Evaluate SMT-LIB encodings of fixed-assignment feasibility or bounded optimization (`DEC-001`) | SMT-LIB formula, solver config, timeout | `SAT` / `UNSAT` / `UNKNOWN` / `TIMEOUT` / `MALFORMED` | Bounded encoding only; does not verify arbitrary executable code | SMT-LIB hash, solver version, outcome, model (if `SAT`) | `UNSAT` (for fixed assignment), `MALFORMED`, `TIMEOUT`, `UNKNOWN` |
| **Exact reference solver** | Compute true minimum $\|C^*\|$ on bounded instances as optimality oracle | Graph $G=(V,E)$, budget | Exact $\|C^*\|$, optimal witness $C^*$, status | Exponential worst-case scaling; limited to tractable sizes | Witness certificate, solver config, status | Timeout / memory limit (no oracle result) |
| **Proof management** | Track formal obligations, discharge proofs, and dependencies | `ObligationLedger`, proof artifacts | Discharged / unresolved ledger | Currently constrained by open `OQ-001`/`OQ-012` | Immutable proof manifest | Missing proof artifact, hash mismatch, unverified dependency |
| **Counterexample analysis** | Capture, classify, minimize, and link failure witnesses | Failed trace / uncovered edge / refutation model | Classified `CounterexampleRecord` | Minimizing large graphs may hit budget | Minimal witness, failure category, candidate link | Infrastructure failure misclassified as candidate fault |

---

## 7.6 Z3 verification boundaries and outcome matrix

### 7.6.1 Fundamental capability boundary

[REQUIREMENT] Z3 verifies **SMT-LIB formulas encoding mathematical constraints**, not arbitrary executable programs (Section 5.11, Section 6.6.4).

- **What Z3 CAN establish (for bounded MVC encodings):**
  - Given a graph $G=(V,E)$ and a **fixed** candidate assignment $\sigma(v) \in \{\text{true}, \text{false}\}$ for every $v \in V$: whether $\sigma$ satisfies $\bigwedge_{(u,v)\in E} (x_u \lor x_v)$.
  - Given a graph $G=(V,E)$ with **free** variables $x_v$ and cardinality objective (via `Optimize` or incremental bound checks): whether a feasible cover of size $\le k$ exists, and if `UNSAT` for $k = |C| - 1$, that $C$ is optimal for instance $G$.
- **What Z3 CANNOT establish:**
  - That an arbitrary Python/compiled executable implements the same function as the SAG or SMT encoding (`OQ-001`/`OQ-012`).
  - Universal correctness across all graphs $G$ from solving one or finitely many instances.
  - Termination or memory safety of arbitrary looping code.

[PROPOSED] **Note on Phase 2 prototype discrepancy:** In [experiment_02_pcsm_rejection.py](../../experiments/phase2/experiment_02_pcsm_rejection.py), every non-`sat` outcome is treated as `REJECTED`. Section 7 explicitly **forbids** this in `MOD-A-009`: only a sound refutation (`UNSAT` on a fixed-assignment feasibility encoding) triggers rejection; `UNKNOWN` and `TIMEOUT` never reject a candidate.

### 7.6.2 Z3 outcome matrix (`EXT-001` contract)

| Z3 outcome | What it establishes (fixed-assignment feasibility check) | What it establishes (optimality refutation: $\exists C'$ feasible with $\|C'\| < \|C\|$) | What it does NOT establish | Can candidate proceed? | Mandatory retained evidence |
|---|---|---|---|---|---|
| **`SAT`** | Candidate's fixed assignment satisfies all encoded feasibility clauses for instance $G$ | A strictly smaller feasible cover $C'$ exists → candidate $C$ is **not optimal** | Universal correctness; optimality (in feasibility mode); executable semantics | Feasibility mode: **Yes** (may satisfy `OBL-FEA-001` for $G$). Refutation mode: **Yes** for feasibility, **No** for optimality claim | SMT-LIB formula + hash, Z3 version, config, timeout, model witness |
| **`UNSAT`** | Candidate's fixed assignment contradicts at least one encoded constraint for instance $G$ | No feasible cover smaller than $\|C\|$ exists → candidate $C$ **is optimal for $G$** (assuming encoding soundness) | Universal optimality across other graphs; executable correctness | Feasibility mode: **No → `Rejected`**. Refutation mode: **Yes** (discharges `OBL-OPT-001` for $G$) | SMT-LIB formula + hash, Z3 version, unsat core (if produced), counterexample edge (if feasibility failure) |
| **`UNKNOWN`** | Nothing conclusive (solver could not decide within its heuristics/theory) | Nothing conclusive | Neither feasibility nor infeasibility; neither optimality nor non-optimality | **Do not reject; do not promote.** Obligation remains `UNRESOLVED`; retain prior state | SMT-LIB formula + hash, Z3 version, reason string (`reason_unknown`), config |
| **`TIMEOUT`** | Nothing conclusive (resource/time bound exhausted) | Nothing conclusive | Neither validity nor invalidity | **Do not reject; do not promote.** Obligation remains `UNRESOLVED`; retain prior state | SMT-LIB formula + hash, Z3 version, elapsed time, configured timeout |
| **`MALFORMED`** | Encoding failed parsing/type checking (infrastructure/encoder defect, **not** candidate defect) | Nothing conclusive | Does **not** indicate candidate is invalid | **Do not reject candidate.** Halt obligation; flag verification-infrastructure defect | Raw encoding, parser error message, encoder version, stack reference |

---

## 7.7 Counterexample management

### 7.7.1 Lifecycle

1. **Generate:** Triggered by failed unit test, shrunk PBT failure, failed runtime assertion, Z3 feasibility `UNSAT` (uncovered edge), or Z3 optimality refutation (`SAT` witness $C'$ with $|C'| < |C|$).
2. **Capture:** Serialize the exact input graph $G$ (with hash), candidate output $C$, expected invariant/obligation ID, failing witness (e.g., uncovered edge $(u,v)$ or smaller cover $C'$), and environment metadata.
3. **Classify:** Assign exactly one failure origin class (see §7.7.2).
4. **Store:** Persist immutably through `MOD-A-012` (`IF-014` → `IF-007`).
5. **Link:** Bind counterexample ID to the exact `genome_id`, `executable_id`, `obligation_id`, and `experiment_id` (if applicable).
6. **Diagnose:** Map uncovered edges, invalid vertex indices, or sub-optimal decisions back to candidate SAG nodes where mapping metadata permits.
7. **Reuse:** Retain confirmed candidate counterexamples as regression tests for descendant mutations (preventing regressions across evolution).

### 7.7.2 Candidate failure vs verification infrastructure failure

| Class | Origin | Associated obligation(s) | Instance ref required? | Description | Candidate state impact |
|---|---|---|---|---|---|
| `CE-CAND-STRUCT` | Candidate | `OBL-STR-001` | No (`SAG`-scope) | SAG violates Section 5.4 well-formedness rule | `Rejected` |
| `CE-CAND-TYP` | Candidate | `OBL-TYP-001` | No (`SAG`-scope) | Node/edge violates declared type compatibility (`INV-TYPE`) | `Rejected` |
| `CE-CAND-OUT` | Candidate | `OBL-OUT-001` | Yes | Output $C \not\subseteq V$, duplicate violation under strict schema, or malformed output | `Rejected` |
| `CE-CAND-PRE` | Candidate | `OBL-PRE-001` | Optional | Governed `N-OP`/`N-CONTROL` precondition violated | `Rejected` (if mandatory) |
| `CE-CAND-PST` | Candidate | `OBL-PST-001` | Yes | Governed `N-OP`/`N-RETURN` postcondition violated | `Rejected` (if mandatory) |
| `CE-CAND-INV` | Candidate | `OBL-INV-001` | Optional | Declared mathematical/structural invariant refuted across mutation or execution | `Rejected` (if mandatory) |
| `CE-CAND-FEAS` | Candidate | `OBL-FEA-001` | Yes | Valid input $G$ where $\exists (u,v) \in E : u \notin C \land v \notin C$ | `Rejected` |
| `CE-CAND-OPT` | Candidate | `OBL-OPT-001` | Yes | Valid input $G$ where feasible $C'$ exists with $\|C'\| < \|C\|$ | Does **not** reject feasibility; fails `OBL-OPT-001` only (rejects optimality claim) |
| `CE-CAND-TERM` | Candidate | `OBL-TRM-001` | Optional | Confirmed infinite loop / non-termination witness within stated domain | Remains `Unverified`/`Tested` unless domain bound proves violation (`OQ-018`) |
| `CE-INFRA-ENC` | Infrastructure | Any SMT-backed | No | `MALFORMED` SMT-LIB encoding or encoder bug | **No candidate rejection**; alert verifier |
| `CE-INFRA-SOLVER` | Infrastructure | Any solver-backed | No | Solver crash, unexpected exception, or version error | **No candidate rejection**; retry/escalate |
| `CE-INFRA-SANDBOX` | Infrastructure | `OBL-SAF-001` / Gate 3 | Optional | Container crash, host OOM, or scheduler kill unrelated to candidate | **No candidate rejection**; record infra fault |

[REQUIREMENT] Infrastructure failures (`CE-INFRA-*`) must **never** cause a candidate to transition to `Rejected`. Non-termination (`CE-CAND-TERM`) handling remains subject to `OQ-018`.

---

## 7.8 Proof management specification

[PROPOSED] Each proof obligation in `ObligationLedger` tracks the following fields:

| Field | Type / domain | Description |
|---|---|---|
| `obligation_id` | string | Unique ID (`OBL-*` or PCSM-assigned ID) |
| `genome_id` | string | Target candidate genome identifier |
| `obligation_category` | enum | Category from §7.3 taxonomy |
| `verification_scope` | enum | `SAG` / `MAPPING` / `INSTANCE` / `UNIVERSAL` |
| `priority` | enum | `MANDATORY` / `OPTIONAL` / `DEFERRED` |
| `status` | enum | `PENDING` / `DISCHARGED` / `REFUTED` / `UNRESOLVED` / `INFRA_FAILED` / `DEFERRED` |
| `discharge_method` | enum | `STATIC_CHECK` / `Z3_SMT` / `EXACT_ORACLE` / `MANUAL_PROOF` / `NONE` |
| `evidence_refs` | list[string] | Immutable artifact IDs (SMT-LIB hash, solver log, proof doc) |
| `solver_metadata` | object (nullable) | `{name, version, config, timeout_ms, outcome}` |
| `instance_ref` | string (nullable) | Graph instance ID/hash when scope is `INSTANCE` |
| `blocking_oq` | string (nullable) | e.g., `OQ-001`, `OQ-012` when discharge is currently blocked |

[REQUIREMENT] `MANUAL_PROOF` entries must reference a human-reviewed artifact with reviewer ID and timestamp. Automated solvers may only discharge obligations within their sound encoding scope.

---

## 7.9 Candidate rejection criteria

[REQUIREMENT] A candidate transitions to **`Rejected`** if and only if at least one of the following holds:

1. **Structural invalidity:** `MOD-A-004` (`IF-005`) reports ≥ 1 violation of the 7 rules in Section 5.4 (`CE-CAND-STRUCT`).
2. **Invalid output:** A valid input produces output failing `OBL-OUT-001` (`CE-CAND-OUT`).
3. **Feasibility violation:** A deterministic checker, test, PBT trial, or Z3 fixed-assignment `UNSAT` demonstrates an uncovered edge $(u,v) \in E$ (`CE-CAND-FEAS`).
4. **Sound mandatory-obligation refutation:** Any mandatory `OBL-*` / `INV-*` obligation is formally `REFUTED` with a verifiable counterexample.

**Explicit non-rejection rules:**
- Z3 returning `UNKNOWN`, `TIMEOUT`, or `MALFORMED` **never** rejects a candidate.
- Sandbox/host infrastructure failures (`CE-INFRA-*`) **never** reject a candidate.
- Non-optimality (`CE-CAND-OPT`) **never** rejects a candidate claiming *feasibility* only; it only falsifies an *optimality* claim.
- Rejection **never** mutates the candidate's parent SAG (preserving Phase 2 §6.7.7 invariant).

---

## 7.10 Verification evidence model

[REQUIREMENT] Per Section 3.3, verification evidence is **immutable and append-only** inside the Shared Repository (`MOD-R-001` via `MOD-A-012`).

| Field | Required | Description |
|---|---|---|
| `schema_id` | Yes | Schema identifier for verification evidence bundle (aligns with §5.10) |
| `evidence_id` | Yes | Unique immutable identifier |
| `schema_version` | Yes | Semantic version of evidence schema (`OQ-015`) |
| `genome_id` | Yes | Candidate SAG identifier |
| `executable_id` | Conditional | Required if `MOD-A-005` mapping was executed |
| `problem_spec_id` | Yes | Reference to `MOD-A-001` MVC specification |
| `lineage_refs` | Yes | Parent genome IDs and mutation/proposal IDs |
| `prior_state` | Yes | One of `{Unverified, Tested, Verified, Rejected}` |
| `resulting_state` | Yes | One of `{Unverified, Tested, Verified, Rejected}` |
| `verification_scope` | Yes | `SAG` / `MAPPING` / `INSTANCE` / `UNIVERSAL` |
| `obligation_ledger` | Yes | Full snapshot of obligations and statuses |
| `test_summary` | Conditional | `{suite_id: str, suite_hash: str, seeds: list[int], total: int, passed: int, failed: int, infra_errors: int}` |
| `solver_records` | Conditional | List of `{solver_name: str, solver_version: str, encoding_hash: str, mode: str, outcome: Z3OutcomeEnum, timeout_ms: int, elapsed_ms: int, reason_unknown: Optional[str], model_ref: Optional[ArtifactRef]}` |
| `oracle_records` | Conditional | List of `{oracle_name: str, instance_ref: ArtifactRef, optimal_size: Optional[int], witness_ref: Optional[ArtifactRef], status: str, elapsed_ms: int}` |
| `counterexample_refs` | Conditional | List of linked `CounterexampleRecord` IDs |
| `environment_ref` | Yes | Hardware/OS/Python/library snapshot |
| `integrity_hash` | Yes | Content hash verified by `MOD-R-005` (`IF-010`) |
| `timestamp_utc` | Yes | ISO-8601 UTC timestamp |

---

## 7.11 Verification interface contracts

`CODE-ADJACENT: CONTRACT ONLY`

### 7.11.0 Shared contract helper types

| Type name | Minimal typed structure |
|---|---|
| `ArtifactRef` | `{artifact_id: str, version: str, content_hash: str}` |
| `ScopeEnum` | `SAG \| MAPPING \| INSTANCE \| UNIVERSAL` |
| `StateEnum` | `Verified \| Tested \| Unverified \| Rejected` |
| `Z3OutcomeEnum` | `SAT \| UNSAT \| UNKNOWN \| TIMEOUT \| MALFORMED` |
| `FailureClassEnum` | `CE-CAND-STRUCT \| CE-CAND-TYP \| CE-CAND-OUT \| CE-CAND-PRE \| CE-CAND-PST \| CE-CAND-INV \| CE-CAND-FEAS \| CE-CAND-OPT \| CE-CAND-TERM \| CE-INFRA-ENC \| CE-INFRA-SOLVER \| CE-INFRA-SANDBOX` |
| `TestConfig` | `{suite_ids: list[str], pbt_trials: int, seeds: list[int], per_case_timeout_ms: int, memory_limit_mb: int}` |
| `SolverConfig` | `{solver_name: str, solver_version: str, encoding_format: str, timeout_ms: int, memory_limit_mb: int, mode: FEASIBILITY \| OPTIMALITY_REFUTATION}` |
| `CandidateOutputPayload` | `{raw_vertices: list[int \| str], cover_size: int, output_format: str}` |
| `CounterexampleWitness` | Tagged payload by `origin_class`: `StructuralWitness {rule_id, node_or_edge_ref, message}` \| `UncoveredEdgeWitness {u, v}` \| `SmallerCoverWitness {cover_vertices, cover_size, claimed_size}` \| `PredicateWitness {node_id, predicate_id, detail}` \| `InfraWitness {error_code, message, component}` |

### IF-011 — VerificationRequest

| Field | Content |
|---|---|
| Contract version | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-009` (Verification) |
| Consumers | System A Orchestrator (see §3.1 diagram; no module ID assigned), `MOD-A-008` (PCSM handoff) |
| Purpose | Submit a candidate SAG (and optional executable reference) for staged verification |
| Typed Input | `{contract_version: str, request_id: str, genome_id: str, sag_ref: ArtifactRef, executable_ref: Optional[ArtifactRef], problem_spec_ref: ArtifactRef, requested_scope: ScopeEnum, obligation_list: ProofObligationList, test_config: TestConfig, solver_config: SolverConfig}` |
| Typed Output | `{verification_job_id: str, accepted: bool, rejection_reason: Optional[str]}` |
| Preconditions | `genome_id` exists in repository; `problem_spec_ref` is valid MVC spec; caller authorized |
| Postconditions | Verification job queued/started; intake event logged; initial state confirmed `Unverified` if new |
| Error cases | Missing `genome_id`, invalid `problem_spec_ref`, unauthorized caller, malformed `solver_config`, incompatible `contract_version` |
| Side effects | Writes verification-job audit record via `MOD-A-012` |
| Dependencies | `IF-002`, `IF-004`, `IF-005`, `IF-006` (for executable ref provenance only; execution dispatch TBD Section 9), `EXT-001` |
| Verification obligations | Reject malformed requests without changing candidate state |

### IF-012 — VerificationResultRead

| Field | Content |
|---|---|
| Contract version | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-R-001` (sole provider; matches `IF-002` and `IF-004` repository-read pattern) |
| Consumers | `MOD-A-010`, `MOD-A-007`, `MOD-A-012` (System A reads), `MOD-B-006` (System B read-only via repository; never directly from `MOD-A-009`) |
| Purpose | Retrieve a candidate's latest persisted verification state, scope, and evidence references from the Shared Repository |
| Typed Input | `{contract_version: str, genome_id: str, version: Optional[str]}` |
| Typed Output | `{contract_version: str, genome_id: str, verification_state: StateEnum, verification_scope: ScopeEnum, obligation_summary: dict[str, int], counterexample_refs: list[str], evidence_refs: list[str], updated_at: str}` |
| Preconditions | Caller authorized for read (`MOD-R-004`) |
| Postconditions | Returns exact immutable state written by `MOD-A-009` via `IF-013`; never returns `Verified` unless all mandatory obligations in `verification_scope` are `DISCHARGED` |
| Error cases | `genome_id` not found, integrity check failure (`IF-010`), incompatible `contract_version` |
| Side effects | Read audit entry |
| Dependencies | `IF-008`, `IF-009`, `IF-010` |
| Verification obligations | State returned matches latest immutable evidence bundle; enforces System A/B boundary (Section 3.3–3.4) |

### IF-013 — VerificationEvidenceAppend

| Field | Content |
|---|---|
| Contract version | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-009` (Verification Evidence Manager) |
| Consumers | `MOD-A-012` → `MOD-R-001` |
| Purpose | Append an immutable verification evidence bundle to the Shared Repository |
| Typed Input | `VerificationEvidenceBundle` (schema in §7.10, incl. `schema_id`, `schema_version`) |
| Typed Output | `{contract_version: str, evidence_id: str, version: str, integrity_hash: str, persisted_at: str}` |
| Preconditions | Schema valid (`MOD-R-005`); no overwrite of existing `evidence_id` |
| Postconditions | Evidence stored immutably; linked to `genome_id` lineage |
| Error cases | Schema violation, duplicate `evidence_id`, integrity failure, permission denied, incompatible `contract_version` |
| Side effects | Repository append + audit log |
| Dependencies | `IF-007`, `IF-009`, `IF-010` |
| Verification obligations | Append-only immutability; hash verification succeeds on read-back |

### IF-014 — CounterexampleRecord

| Field | Content |
|---|---|
| Contract version | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-009` (Counterexample Manager) |
| Consumers | `MOD-A-012` → `MOD-R-001` (read by `MOD-A-007`, `MOD-A-008`, `MOD-A-010` via repository) |
| Purpose | Record a structured, classified counterexample or infrastructure failure witness |
| Typed Input | `{contract_version: str, counterexample_id: str, genome_id: str, obligation_id: str, origin_class: FailureClassEnum, input_instance_ref: Optional[ArtifactRef], candidate_output: Optional[CandidateOutputPayload], witness: CounterexampleWitness, environment_ref: Optional[ArtifactRef], timestamp_utc: str}` |
| Typed Output | `{contract_version: str, counterexample_id: str, artifact_ref: ArtifactRef, persisted_at: str}` |
| Preconditions | `origin_class` is in `FailureClassEnum`; `genome_id` exists; `input_instance_ref` present whenever `origin_class` requires an instance (see §7.7.2) |
| Postconditions | Counterexample persisted immutably and linked to `genome_id` |
| Error cases | Missing required `input_instance_ref` for instance-scoped class, invalid `origin_class`, malformed `witness`, broken `genome_id` reference, incompatible `contract_version` |
| Side effects | Triggers `Rejected` evaluation per §7.9 for any confirmed mandatory violation in `{CE-CAND-STRUCT, CE-CAND-TYP, CE-CAND-OUT, CE-CAND-PRE, CE-CAND-PST, CE-CAND-INV, CE-CAND-FEAS}` (and `CE-CAND-OPT` only when optimality is claimed as mandatory). Never triggers `Rejected` for `CE-INFRA-*` or `CE-CAND-TERM` (`OQ-018`) |
| Dependencies | `IF-007`, `MOD-R-003` |
| Verification obligations | `CE-INFRA-*` never causes candidate rejection; all §7.9 rule 4 mandatory refutations map to a valid `CE-CAND-*` class |

---

## 7.12 Open questions, assumptions, and traceability

**Open questions retained (still OPEN — NOT closed by Section 7):**
- `OQ-001` / `OQ-012` — Semantics-preservation proof obligations for `SAGToExecutableMapping` (leaves `OBL-MAP-001` and `OBL-FUN-001` non-discharged until resolved).
- `OQ-010` — Complete SAG grammar.
- `OQ-011` — Complete SAG type system.
- `OQ-015` — Interface contract schema versioning (`IF-011..014` require semver alignment).
- `OQ-016` — `IF-006` consumer coordination ownership between Phase 1 (`MOD-A-005`) and Phase 3 (`MOD-A-011`).

**New open questions introduced (logged in Section 18):**
- `OQ-017` — Formal acceptance of downward verification-state revocation transitions (`T6`: `Verified → Rejected`, `T7`: `Verified → Unverified`).
- `OQ-018` — Exact policy for treating confirmed timeout/non-termination (`CE-CAND-TERM`) as `Rejected` vs remaining `Unverified`/`Tested`.

**Assumptions introduced (logged in Section 18):**
- `ASM-008` — The MVC deterministic feasibility checker is treated as a trusted, independently unit-tested oracle for `OBL-FEA-001`.
- `ASM-009` — Bounded optimality claims require an independent exact oracle or Z3 `Optimize`/`UNSAT` refutation certificate with pinned solver version.

**Traceability:** `MOD-A-004`, `MOD-A-005`, `MOD-A-008`, `MOD-A-009`, `MOD-A-011`, `MOD-A-012`, `MOD-R-001..005`, `SYS-A-05`, `EXT-001`, `IF-002`, `IF-004..014`, `INV-VER-001..005`, `INV-FEAS`, `INV-TYPE`, `INV-TERM`, `INV-OUTPUT`, `INV-SPEC-001`, `INV-SPEC-002`, `INV-VAL-001`, `INV-MAP-001`, `INV-MAP-002`, `DEC-001`, `OQ-001`, `OQ-010`, `OQ-011`, `OQ-012`, `OQ-015`, `OQ-016`, `OQ-017`, `OQ-018`, `ASM-003`, `ASM-008`, `ASM-009`.
