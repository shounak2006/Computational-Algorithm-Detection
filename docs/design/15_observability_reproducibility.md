# 15. Observability, Auditability and Reproducibility

**Section owner:** Phase 3 (Person 3)  
**Status:** Phase 3 design draft — awaiting independent audit and approval  
**Primary demonstrator:** Minimum Vertex Cover (MVC)  
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`  
**CODE-ADJACENT: CONTRACT ONLY** — No runnable code, logging pipelines, dashboards, database schemas, monitoring products, or deployment configurations are included in this document.

---

## 15.1 Purpose and scope

[REQUIREMENT] This section specifies the cross-cutting observability, auditability, evidence provenance, and scientific reproducibility contracts for PROMETHEUS across Phase 3 (`MOD-A-009`, `MOD-A-010`, `MOD-A-011`) and their integration with Phase 1/2 modules (`MOD-A-001..008`, `MOD-A-012`) and the Shared Knowledge and Experiment Repository (`MOD-R-001..005`).

Four distinct concepts are maintained separately:

| Concept | Purpose | What it is NOT |
|---|---|---|
| **Operational observability** | Observe internal runtime health, lifecycle progress, queues, and faults | Scientific evidence of algorithm quality or correctness |
| **Auditability** | Reconstruct who/what performed an action, when, with which inputs/configs, and why an outcome was recorded | Real-time performance monitoring |
| **Evidence provenance** | Link every artifact and claim to its generating process, parent lineage, and source inputs | Informal log text without structured refs |
| **Scientific reproducibility** | Capture sufficient versioned specs, seeds, digests, and environment metadata to re-run and verify results | Merely retaining console logs |

**Delegations preserved:** Formal verification semantics remain in Section 7 (`MOD-A-009`); evaluation metrics (`MET-*`), baselines (`BL-001..005`), and statistical design remain in Section 8 (`MOD-A-010`); sandbox execution, resource governance, and `THR-001..014` remain in Section 9 (`MOD-A-011`); experiment hypotheses and protocols remain in Section 14 (`EXP-001..006`).

---

## 15.2 Design principles

1. **Traceability `[REQUIREMENT]`:** Every recorded outcome must link back through explicit identifiers to its request, candidate lineage, dataset, config, and environment.
2. **Provenance preservation `[REQUIREMENT]`:** Generating modules emit provenance at creation; downstream consumers preserve references without rewriting history.
3. **Evidence integrity `[REQUIREMENT]`:** Content digests (`integrity_hash`, `content_hash`) are verified by `MOD-R-005` (`IF-010`). Tamper-proofing beyond hash-verified append-only repository semantics is **not** claimed without a defined cryptographic/storage mechanism.
4. **Reproducibility `[REQUIREMENT]`:** Archive the full context needed to re-execute or independently scrutinize experiments, explicitly flagging unavailable dependencies.
5. **Separation of operational and scientific evidence `[REQUIREMENT]`:** Operational logs/alerts never substitute for `VerificationEvidenceBundle` (`IF-013`) or `EvaluationRecord` (`IF-016`).
6. **Failure transparency `[REQUIREMENT]`:** Candidate, execution-control, solver-inconclusive, and infrastructure failures remain explicitly categorized and visible.
7. **Justified non-repudiation caveats `[PROPOSED]`:** Attribution records identify originating module/actor (`ACT-001`/`ACT-002`/`MOD-*`), but legal-grade non-repudiation is not claimed in MVP without PKI/signing infrastructure.
8. **Minimal coupling `[REQUIREMENT]`:** No new central observability orchestrator is created; modules emit structured records via their existing ownership boundaries.
9. **Repository-mediated exchange `[REQUIREMENT]`:** The Shared Repository (`MOD-R-001..005`) is the sole boundary between System A and System B. System B never consumes internal System A runtime events directly.
10. **Version-aware interpretation `[REQUIREMENT]`:** Records carry schema/config/contract version references (`OQ-015`) so historical evidence is interpreted under its original contract.

---

## 15.3 Observability architecture

```mermaid
flowchart TB
    subgraph PROD["System A Event & Evidence Producers (existing ownership)"]
        A006["MOD-A-006<br/>Synthesis"]
        A007["MOD-A-007<br/>Evolution & Lineage"]
        A008["MOD-A-008<br/>PCSM & Obligations"]
        A009["MOD-A-009<br/>Verification & IF-014"]
        A010["MOD-A-010<br/>Evaluation & MET-*"]
        A011["MOD-A-011<br/>Execution & Cleanup"]
    end

    subgraph ADAPT["Adapter & Shared Repository Boundary"]
        A012["MOD-A-012<br/>System A Repository Adapter"]
        R["MOD-R-001..005<br/>Shared Repository<br/>(Versioning, Lineage, Access, Integrity)"]
    end

    subgraph CONS["Authorized Consumers"]
        ACT2["ACT-002<br/>System Operator (audit & health)"]
        ACT1["ACT-001<br/>Researcher (evidence & repro)"]
        ORCH["System A Orchestrator<br/>(§3.1 diagram; no module ID)"]
        B006["MOD-B-006<br/>System B Adapter (read-only)"]
    end

    A006 & A007 & A008 & A009 & A010 & A011 -->|structured events & immutable records| A012
    A012 -->|IF-007 / IF-013 / IF-014 / IF-016| R
    R -->|IF-008 / IF-012 / IF-017| ORCH
    R -->|authorized read| ACT1
    R -->|authorized audit/health read| ACT2
    R -->|read-only shared artifacts| B006
```

No external observability product, queue broker, or bypass evidence store is mandated or invented (`[OPEN QUESTION: OQ-025]`).

---

## 15.4 Event and evidence model

[REQUIREMENT] Three artifact tiers remain strictly distinct:
- **Event record:** Lightweight chronological fact describing that an action or transition occurred (operational visibility).
- **Evidence artifact:** Immutable, hash-verified record supporting a verification, execution, evaluation, or audit claim (e.g., `VerificationEvidenceBundle`, `CounterexampleRecord`, `ExecutionResult`, `EvaluationRecord`).
- **Scientific conclusion:** Interpreted claim (e.g., `hypothesis_verdict` in Section 14 §14.13) derived from evidence artifacts and explicitly tagged with limitations and scope.

| Event category | Purpose | Originating module(s) | Core identifiers | Key contextual fields | Associated evidence | Expected consumers |
|---|---|---|---|---|---|---|
| Discovery lifecycle | Track end-to-end discovery run start/stop | System A Orchestrator (§3.1) | `experiment_id`, `run_id`, `correlation_id` | Problem spec ref, budget policy, status | Run summary record | `ACT-001`, `ACT-002` |
| Candidate synthesis | Record initial SAG generation | `MOD-A-006` | `genome_id`, `problem_spec_id`, `correlation_id` | Generator policy, seed, timestamp | `SAGObject` + provenance | `MOD-A-007`, `MOD-A-009`, `ACT-001` |
| Evolution & mutation | Record structural edits, crossover & lineage | `MOD-A-007` | `genome_id`, `parent_genome_ids`, `mutation_proposal_id` | Operator ID, generation index | Evolved `SAGObject` + lineage | `MOD-A-008`, `MOD-A-010`, `ACT-001` |
| PCSM & proof-related | Record invariant screening & Z3 mutation checks | `MOD-A-008` | `mutation_proposal_id`, `genome_id`, `obligation_id` | Affected invariants, Z3 outcome, decision | `EvaluationEvidence` (`§6.7.6`) | `MOD-A-009`, `ACT-001` |
| Execution lifecycle | Track `IF-018..020` states, limits & cleanup | `MOD-A-011` | `execution_id`, `request_id`, `correlation_id`, `genome_id` | `ExecutionStateEnum`, `CleanupStatusEnum`, `EXEC-*` | `ExecutionResult` (§9.8) | `MOD-A-009`, `MOD-A-010`, `ACT-002` |
| Verification | Record gate outcomes, state transitions & counterexamples | `MOD-A-009` | `verification_job_id`, `genome_id`, `obligation_id`, `evidence_id` | Prior/new state, scope, Z3 outcome, `CE-*` | `VerificationEvidenceBundle` (`IF-013`), `IF-014` | `MOD-A-010` (via `IF-012`), `ACT-001`, `MOD-B-006` (via repo) |
| Evaluation | Record benchmark jobs, metrics & failures | `MOD-A-010` | `evaluation_id`, `candidate_genome_id`, `benchmark_id` | `dataset_ref`, `baseline_refs`, `EVAL-*` | `EvaluationRecord` (`IF-016`) | `MOD-A-007`/`ORCH`/`MOD-B-006` (via `IF-017`) |
| Experiment lifecycle | Track `EXP-001..006` pre-registration & completion | System A Orchestrator / `MOD-A-010` | `experiment_id`, `experiment_version`, `run_id` | Orthogonal outcomes (§14.13), split refs | Experiment report artifact | `ACT-001`, `MOD-B-006` (via repo) |
| Repository persistence | Record writes, reads, version chains & integrity checks | `MOD-A-012` / `MOD-R-001..005` | `artifact_id`, `version`, `content_hash`, `caller_id` | Operation type, auth decision, integrity pass/fail | Audit & lineage records (`MOD-R-003`/`004`/`005`) | `ACT-002`, `MOD-R-005` |
| Infrastructure & control | Capture host/worker/solver/storage faults & cancels | `MOD-A-011`, `MOD-A-009`, `MOD-A-010`, `MOD-R-*` | `correlation_id`, `execution_id`, component ID | Fault code (`EXEC-INFRA-*`, `CE-INFRA-*`, `EVAL-INFRA-*`) | Diagnostic snapshot | `ACT-002` |

---

## 15.5 Correlation and identity strategy

Reuses all established identifiers verbatim; canonical string/UUID format standardization remains open under **`OQ-024`**.

| Identifier | Purpose | Scope / Uniqueness | Issuing authority | Primary relationships |
|---|---|---|---|---|
| `experiment_id` | Identifies a registered experiment (`EXP-001..006` or run family) | Global | Experiment registration (`§14.10`) | Groups multiple `run_id`s and `evaluation_id`s |
| `run_id` | Identifies one concrete execution of an experiment protocol | Unique within `experiment_id` | System A Orchestrator | Links seeds, configs, and resulting evaluations |
| `genome_id` | Canonical candidate SAG identifier (`§5.10`) | Global | `MOD-A-006` / `MOD-A-007` | Anchors lineage, verification, execution, evaluation |
| `parent_genome_ids` | Lineage link to parent candidate(s) (both for crossover) | References existing `genome_id`s | `MOD-A-007` / `MOD-R-003` | Forms immutable ancestry DAG |
| `execution_id` | Identifies one bounded sandbox execution attempt (`§9.8`) | Global | `MOD-A-011` (`IF-018`) | Links `request_id`, `retry_of_execution_id`, `ExecutionResult` |
| `verification_job_id` | Identifies one staged verification request (`IF-011`) | Global | `MOD-A-009` | Produces `evidence_id` (`IF-013`) & optional `counterexample_id` (`IF-014`) |
| `evaluation_job_id` | Identifies one evaluation job/request lifecycle (`IF-015`) | Global | `MOD-A-010` (`IF-015`) | Correlates request intake to one or more resulting `evaluation_id`s |
| `evaluation_id` | Identifies one immutable persisted evaluation record (`§8.9`, `IF-016`) | Global | `MOD-A-010` (`IF-016`) | Links `genome_id`, `benchmark_id`, `verification_evidence_ref` (produced under an `evaluation_job_id`) |
| `artifact_id` (+ `version`) | Identifies any versioned repository artifact (`MOD-R-001`/`002`) | Global (`artifact_id` + `version`) | `MOD-R-001` | Referenced everywhere via `ArtifactRef` (`§7.11.0`) |
| `event_id` | Identifies one structured observability/audit event | Global (or scoped per stream — `OQ-024`) | Emitting module | Chronological log/audit entry key |
| `correlation_id` | Propagates end-to-end across modules for a workflow | Scoped per workflow trace | Initiating caller / Orchestrator | Connects events, `IF-018..020`, `IF-011`, `IF-015` |

---

## 15.6 Logging, metrics, and tracing

### 15.6.1 Structured logging
Every structured log entry includes: `event_id`, `timestamp_utc` (ISO-8601 UTC), `severity` (`DEBUG | INFO | WARN | ERROR | CRITICAL`), `originating_module`, `event_category` (§15.4), `correlation_id`, relevant domain IDs, concise message, optional `failure_code` (existing `CE-*`/`EXEC-*`/`EVAL-*`), and redacted diagnostic references. **No secrets, credentials, or ambient host env values may be logged.**

### 15.6.2 Operational metrics vs scientific metrics
- **Operational metrics (Section 15):** Execution queue depth, worker utilization, request counts, `EXEC-INFRA-*` / `CE-INFRA-*` / `EVAL-INFRA-*` fault counts, cleanup failure counts, repository write latency/errors, missing-audit counts.
- **Scientific evaluation metrics (Section 8 — NOT redefined here):** `MET-COR-001..004`, `MET-PRF-001..005`, `MET-QUA-001..003`, `MET-QUA-004a/b`, `MET-DSC-001..002`, `MET-DSC-003a/b`, `MET-DSC-004..005`, `MET-REP-001..004`.

No numeric alert thresholds or service-level objectives (SLOs) are invented in this design.

### 15.6.3 Tracing
Distributed/workflow tracing connects `correlation_id` across System A Orchestrator → `MOD-A-006..011` → `MOD-A-012` → `MOD-R-001..005`, enabling full reconstruction of repository-mediated handoffs (including `MOD-A-010 → IF-016 → MOD-R-001 → IF-017 → Orchestrator → IF-011 → MOD-A-009`).

---

## 15.7 Auditability and audit records

`CODE-ADJACENT: CONTRACT ONLY` — `[PROPOSED]`

| Field | Required | Description |
|---|---|---|
| `audit_id` | Yes | Unique audit entry identifier |
| `actor_or_module_id` | Yes | `ACT-001`/`ACT-002` or `MOD-*` initiating action |
| `action` | Yes | Specific operation (e.g., `STATE_TRANSITION`, `EXECUTION_DISPATCH`, `RECORD_APPEND`, `ACCESS_DENIED`) |
| `timestamp_utc` | Yes | ISO-8601 UTC timestamp (chronological ordering relies on synchronized host clocks; skew caveat noted) |
| `correlation_id` / domain IDs | Yes | Links to `experiment_id`, `genome_id`, `execution_id`, `evaluation_id`, `verification_job_id` |
| `input_refs` / `output_refs` | Conditional | `ArtifactRef` lists for consumed/produced artifacts |
| `config_and_policy_refs` | Conditional | `ArtifactRef` to `EvaluationConfig`, `ResourcePolicy`, `SolverConfig`, etc. |
| `outcome` | Yes | Explicit status / decision / failure code |
| `evidence_refs` | Conditional | Links to immutable evidence bundles |
| `schema_and_contract_version` | Yes | Version refs (`OQ-015`) |
| `supersedes_audit_id` | Optional | Used for corrections — historical records are **never** silently overwritten |
| `provenance_hash` | Yes | Digest checked by `MOD-R-005` |

- **Append-only expectations:** Verification (`IF-013`), counterexample (`IF-014`), and evaluation (`IF-016`) records are append-only inside `MOD-R-001`. Corrections append a new record referencing `supersedes_audit_id`.
- **Missing/incomplete evidence:** Gaps must be explicitly recorded (`MISSING_EVIDENCE` / `INCOMPLETE_AUDIT`), never silently filled.
- **Accountability:** Access checks (`MOD-R-004` / `IF-009`) log both allowed and denied decisions.

---

## 15.8 Evidence provenance and lineage

```mermaid
flowchart LR
    SPEC["ProblemSpec<br/>(MOD-A-001)"] --> CAND["SAG Candidate<br/>(MOD-A-006)"]
    CAND --> EVOL["Evolved SAG<br/>(MOD-A-007 + lineage)"]
    EVOL --> PCSM["PCSM Evidence<br/>(MOD-A-008)"]
    EVOL --> EXEC["ExecutionResult<br/>(MOD-A-011, IF-018/019)"]
    PCSM --> VER["VerificationEvidenceBundle<br/>(MOD-A-009, IF-013)"]
    EXEC --> VER
    VER --> EVAL["EvaluationRecord<br/>(MOD-A-010, IF-016)"]
    EXEC --> EVAL
    EVAL --> EXP["Experiment Report<br/>(Section 14, §14.13)"]
    VER --> EXP
```

Evidence types remain strictly non-interchangeable:
- **Feasibility evidence** (`OBL-FEA-001`) ≠ **Optimality evidence** (`OBL-OPT-001`, exact certificate).
- **Execution evidence** (`ExecutionResult` exit `0`) ≠ **Correctness proof**.
- **Performance evidence** (`MET-PRF-*`) ≠ **Verification status** (`Verified`/`Tested`/`Unverified`/`Rejected`).
- **Research evidence** (System B literature claims via `MOD-B-006`) ≠ **System A empirical results**.

---

## 15.9 Reproducibility framework

### 15.9.1 Reproducibility bundle checklist
To reproduce a discovery or evaluation experiment, archive via `MOD-R-001`:
1. Experiment definition & pre-registered protocol version (Section 14).
2. Exact experiment, verification, evaluation, baseline, and execution configurations (`config_hash`).
3. Candidate `genome_id`, `SAGObject`, `ExecutableReference` (`artifact_digest`), and parent lineage.
4. Dataset ID, version, split, `content_hash`, and `instance_ref` (`OQ-013`).
5. All random seeds (generation, evolution, baseline, test).
6. Search budgets, `ResourcePolicy`, and `TimeoutPolicy` (`OQ-021`, `OQ-023`).
7. Environment fingerprint: OS, kernel, arch, runtime, dependency lock hash, solver version (e.g., Z3 per `DEC-001`), hardware info (`OQ-014`).
8. Statistical methodology reference (`OQ-019`).
9. Output artifacts, failure/censoring counts, and `integrity_hash`.

### 15.9.2 Reproducibility levels

| Level | Meaning | Claimable when |
|---|---|---|
| **Exact reproducibility** | Bit-identical outputs & identical intermediate traces | Deterministic code, pinned env/seed/hardware, empirically confirmed (not promised universally — `ASM-013`) |
| **Computational reproducibility** | Consistent computed results/metrics from archived artifacts, configs, and seeds | All checklist items (§15.9.1) available and runnable |
| **Statistical reproducibility** | Consistent statistical conclusions across repeated independent seeds/trials | Pre-registered protocol (`OQ-019`) reproduced with matching effect direction/CIs |
| **Partial reproducibility** | Some outputs reproduced, while others differ/unavailable (e.g., missing raw stdout or different hardware) | Discrepancies and missing items explicitly documented |
| **Non-reproducible** | Required artifacts, dependencies, datasets, or environments are missing/unavailable | Recorded honestly as `NON_REPRODUCIBLE` with cause |

---

## 15.10 Configuration and version management

Every observability, audit, and reproducibility artifact records applicable versions for: experiment spec, candidate (`genome_id` + lineage), module & interface contracts (`contract_version`), algorithm/SAG schema (`schema_id`, `schema_version`), dataset (`dataset_version` + hash), execution policy (`isolation_profile_id`), verification config (`SolverConfig`, `TestConfig`), evaluation config (`EvaluationConfig`), and audit/event schema.

**`OQ-015` remains `OPEN`** — this section does not finalize semantic versioning rules. Incompatible or missing versions must trigger explicit error/warning records (`VERSION_MISMATCH` / `VERSION_MISSING`), never silent coercion.

---

## 15.11 Failure reporting and diagnostic evidence

[REQUIREMENT] Section 15 creates **zero competing failure taxonomies**. It preserves exact existing ownership and prefixes:

- **Section 7 (`MOD-A-009`):** `CE-CAND-*` and `CE-INFRA-*` (linked via `IF-014`).
- **Section 8 (`MOD-A-010`):** `EVAL-CAND-*`, `EVAL-EXEC-*`, `EVAL-INFRA-*`, `EVAL-CFG-*`, `EVAL-DATA-*`, `EVAL-MEAS-*`, `EVAL-STAT-*` (linked via `IF-016`).
- **Section 9 (`MOD-A-011`):** `EXEC-CAND-*`, `EXEC-CTRL-*`, `EXEC-INFRA-*` (linked via `ExecutionResult` / `IF-019`).

Solver outcomes `UNKNOWN`, `TIMEOUT`, and `MALFORMED` are logged distinctly and **never** automatically reported as candidate invalidity. Infrastructure failures (`CE-INFRA-*`, `EXEC-INFRA-*`, `EVAL-INFRA-*`) are **never** recorded as scientific evidence against a candidate.

---

## 15.12 Repository integration and data exchange

[REQUIREMENT] All cross-system and durable artifact exchange routes strictly through `MOD-A-012` → `MOD-R-001..005`.
- Existing contracts reused verbatim: `IF-007` (`ArtifactWrite`), `IF-008` (`ArtifactRead`), `IF-009` (`AuthorizationCheck`), `IF-010` (`IntegrityCheck`), `IF-012` (`VerificationResultRead`, sole provider `MOD-R-001`), `IF-013` (`VerificationEvidenceAppend`), `IF-014` (`CounterexampleRecord`, sole emitter `MOD-A-009`), `IF-015` (`EvaluationRequest`), `IF-016` (`EvaluationRecordAppend`), `IF-017` (`EvaluationResultRead`, sole provider `MOD-R-001`).
- **No new repository bypass store or direct System A ↔ System B path is introduced.**
- **No new `IF-*` interface is introduced in Section 15**; `MOD-A-012` persists observability/audit/repro artifacts through existing `IF-007`/`IF-008` patterns.

---

## 15.13 Retention, integrity, and access considerations

- **Retention:** Concrete durations and archival tiers for raw execution logs (`stdout`/`stderr`) and operational logs remain **`OPEN`** (`OQ-022`, `OQ-025`). Digests and core evidence metadata should outlive disposable operational traces where policy permits.
- **Integrity:** Hash verification via `MOD-R-005` (`IF-010`). Detected corruption or missing evidence must quarantine the artifact and flag `INTEGRITY_VIOLATION` / `MISSING_EVIDENCE` rather than serving corrupted data as valid.
- **Access control & secrets:** Enforced by `MOD-R-004` (`IF-009`, `OQ-006`). Logs, audit entries, and reproducibility bundles must redact credentials, API keys, tokens, and private host paths. No specific encryption algorithm or vendor KMS is invented here.

---

## 15.14 Monitoring, alerting, and operational diagnostics

[PROPOSED] Conceptual diagnostic categories (no numeric thresholds or tool choices invented):
- **Operational alerts (for `ACT-002`):** Module unavailability, repeated `EXEC-INFRA-*` / `CE-INFRA-*` / `EVAL-INFRA-*`, repository write/integrity failures, `CLEANUP_FAILED` slot quarantines, missing/corrupt audit entries, version mismatches.
- **Scientific outcomes (for `ACT-001`):** Experiment progress, orthogonal outcomes (§14.13), verification-state distributions (`Verified`/`Tested`/`Unverified`/`Rejected`).
- **Candidate failures:** `CE-CAND-*`, `EVAL-CAND-*`, `EXEC-CAND-*` (kept strictly distinct from operational alerts).

---

## 15.15 Reproducibility and audit workflow

```mermaid
sequenceDiagram
    participant ORCH as System A Orchestrator (§3.1)
    participant A678 as MOD-A-006 / 007 / 008
    participant A11 as MOD-A-011 (Sandbox)
    participant A9 as MOD-A-009 (Verification)
    participant A10 as MOD-A-010 (Evaluation)
    participant A12 as MOD-A-012 (Adapter)
    participant R as MOD-R-001..005 (Repo)

    ORCH->>A12: 1–2. Register experiment & pin config refs
    A12->>R: Persist experiment & config refs (IF-007)
    A678->>A12: 3–4. Persist SAG candidates, lineage & PCSM evidence
    A12->>R: Store versioned artifacts (IF-007)
    A9->>A11: 5–6. Dispatch bounded tests (IF-018 [PROPOSED]) & collect events
    A9->>A12: 7. Append VerificationEvidenceBundle (IF-013) / IF-014
    A10->>A11: 5–6. Dispatch benchmark runs (IF-018 [PROPOSED]) & collect events
    A10->>A12: 8. Append EvaluationRecord (IF-016)
    A12->>R: Persist immutable records (IF-007 + IF-010 integrity)
    ORCH->>R: 9. Retrieve results (IF-012 / IF-017) & record §14.13 outcomes
    Note over ORCH,R: 11. Later researcher/auditor reconstructs full chain via correlation_id & ArtifactRefs
```

---

## 15.16 Security and threat considerations

*(Overlapping sandbox/execution threats `THR-001..014` remain owned by Section 9 §9.6.)*

| Threat ID | Threat scenario | Impact | Mitigation principle | Detection / evidence | Residual risk / OQ |
|---|---|---|---|---|---|
| `OBS-THR-001` | Log/audit tampering or deletion | False scientific or safety record | Append-only repo + `MOD-R-005` digests | `IF-010` hash mismatch alert | No PKI/WORM mandate yet (`OQ-025`) |
| `OBS-THR-002` | Secrets/credentials leaked into logs | Unauthorized access | Allowlist redaction before write | Redaction audit review | Novel secret formats |
| `OBS-THR-003` | `correlation_id` spoofing / collision | Misattributed evidence | Scoped/unique ID generation (`OQ-024`) | Duplicate-ID check | Format/signing open (`OQ-024`) |
| `OBS-THR-004` | Missing / dropped failure events | Survivorship bias / blind spots | Mandatory terminal event emission | Count parity audit (`IF-018` vs results) | Collector outage window |
| `OBS-THR-005` | False attribution of `EXEC-INFRA-*` to candidate | Unjust candidate rejection | Strict taxonomy preservation (§15.11) | Cross-check `origin_class` | Policy enforcement bugs |
| `OBS-THR-006` | Clock skew across hosts/workers | Scrambled event chronology | UTC ISO-8601 + explicit causal parent refs | Skew checks / causal DAG | Minor wall-clock drift |
| `OBS-THR-007` | Artifact corruption post-persistence | Broken reproducibility | Periodic `MOD-R-005` hash checks | `INTEGRITY_VIOLATION` event | Bit-rot before next scan |
| `OBS-THR-008` | Unauthorized System B read of internal logs | Boundary violation | `MOD-B-006` reads only `MOD-R-001` | `MOD-R-004` access audit | Misconfigured ACLs (`OQ-006`) |

---

## 15.17 Assumptions and constraints

- `[REQUIREMENT]` All cross-system and durable evidence access passes exclusively through `MOD-A-012` / `MOD-B-006` → `MOD-R-001..005`.
- `[REQUIREMENT]` Existing verification (`Verified`/`Tested`/`Unverified`/`Rejected`), failure (`CE-*`/`EXEC-*`/`EVAL-*`), and metric (`MET-*`) definitions remain authoritative.
- `[PROPOSED]` Structured events use JSON-compatible conceptual records with ISO-8601 UTC timestamps and `correlation_id` propagation.
- `[ASSUMPTION]` **`ASM-015`** — Participating execution/verification/evaluation hosts maintain reasonably synchronized UTC system clocks sufficient for coarse event ordering, while causal ordering relies on explicit parent/request/lineage references.

---

## 15.18 Open questions and decision dependencies

**Existing open questions retained (`OPEN` — NOT closed):**
- `OQ-006` — Permission model detail (`ACT-001` vs `ACT-002`).
- `OQ-013` — MVP benchmark dataset selection.
- `OQ-014` — MVP hardware environment specification.
- `OQ-015` — Interface contract schema versioning.
- `OQ-019` — Statistical methodology parameters.
- `OQ-021` — Resource limits, concurrency caps, and `max_infra_retries`.
- `OQ-022` — Raw `stdout`/`stderr` retention policy.
- `OQ-023` — Search-budget parity unit & stopping criteria.

**New open questions introduced (logged in Section 18):**
- **`OQ-024`** — Canonical identifier format and generation scheme (`event_id`, `correlation_id`, `run_id`, `audit_id`, and global vs scoped uniqueness).
- **`OQ-025`** — Operational observability storage/backend, log retention duration (beyond `OQ-022` raw outputs), and whether cryptographic signing/WORM storage is required post-MVP.

---

## 15.19 Traceability matrix

| Requirement / Concern | Module(s) | Interface(s) | Source section | Evidence / Artifact | Open question |
|---|---|---|---|---|---|
| Operational vs scientific separation | `MOD-A-009`, `010`, `011` | `IF-013`, `016`, `019 [PROP]` | §15.1, §15.6 | Events vs evidence bundles | `OQ-025` |
| End-to-end correlation & IDs | All System A | `IF-011..020` | §15.5 | `correlation_id` + domain IDs | `OQ-024` |
| Immutable verification audit | `MOD-A-009`, `MOD-A-012` | `IF-012`, `013`, `014` | Sec 7, §15.7–15.8 | `VerificationEvidenceBundle` | `OQ-015` |
| Immutable evaluation audit | `MOD-A-010`, `MOD-A-012` | `IF-015`, `016`, `017` | Sec 8, §15.7–15.8 | `EvaluationRecord` | `OQ-015`, `019` |
| Execution diagnostics & cleanup | `MOD-A-011`, `MOD-A-012` | `IF-018..020 [PROP]` | Sec 9, §15.11 | `ExecutionResult` + `CleanupStatusEnum` | `OQ-008`, `021`, `022` |
| Experiment reconstruction | Orchestrator, `MOD-R-001..005` | `IF-007`, `008`, `012`, `017` | Sec 14, §15.9, §15.15 | Reproducibility bundle + §14.13 report | `OQ-013`, `014`, `019`, `023` |
| Integrity & access control | `MOD-R-004`, `MOD-R-005` | `IF-009`, `010` | Sec 3.3, §15.13, §15.16 | Auth & integrity audit records | `OQ-006`, `025` |

---

## 15.20 Design summary

Section 15 completes Phase 3's design specification by unifying operational observability, immutable auditability, provenance/lineage tracking, failure transparency, and scientific reproducibility **without** duplicating module responsibilities, redefining approved metrics or verification states, inventing infrastructure/thresholds, or bypassing the Shared Repository (`MOD-A-012` → `MOD-R-001..005`). Implementation awaits formal approval of Phase 3 and resolution of the tracked open questions (`OQ-006`, `008`, `013..015`, `019`, `021..025`).
