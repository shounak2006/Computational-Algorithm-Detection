# Section 13 — Discovery Storage and Memory (DSM) & Self-Adaptive Discovery Controller (SADC)

**Section owner:** Phase 5 (Person 5)
**Research contributions:** `RC-004` (DSM), `RC-005` (SADC)
**Scope status:** Post-MVP (original Phase 7); design specification only (`CODE-ADJACENT: CONTRACT ONLY`)
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`

---

## 13.1 Purpose and architectural placement

`[REQUIREMENT]` DSM and SADC are **post-MVP** System A capabilities (original Phase 7 per `17_mvp_milestone_plan.md` §17.7). They must **not** be treated as MVP prerequisites and must **not** bypass `MOD-A-012` / `MOD-R-001` or weaken any Phase 1–4 invariant.

| Component | Proposed Module ID | Repository directory | Primary responsibility | Research contribution |
|---|---|---|---|---|
| **DSM** (Discovery Storage and Memory) | `MOD-A-016` `[PROPOSED]` | `prometheus/discovery_memory/` | Index, store, and retrieve reusable discovery history, verified/tested motifs, mutation outcomes, and negative knowledge (rejected mutations, counterexamples, failed transfers) | `RC-004` |
| **SADC** (Self-Adaptive Discovery Controller) | `MOD-A-017` `[PROPOSED]` | `prometheus/adaptive_controller/` | Monitor discovery progress across windowed search budgets and dynamically reallocate budget across search strategies using bounded, auditable policies | `RC-005` |

```mermaid
flowchart TB
    ORCH["System A Orchestrator"] -->|"IF-031 / IF-032"| DSM["MOD-A-016: DSM (RC-004)"]
    ORCH -->|"IF-034 / IF-035 / IF-036"| SADC["MOD-A-017: SADC (RC-005)"]
    SADC -->|"read retrieval summary via repo"| REPO[("MOD-R-001..005 Shared Repository")]
    DSM -->|"all reads/writes via MOD-A-012"| ADAPTER["MOD-A-012: System A Repository Adapter"]
    SADC -->|"all reads/writes via MOD-A-012"| ADAPTER
    ADAPTER --> REPO
    CDAT["MOD-A-013..015: CDAT (Section 12)"] -.->|"negative knowledge via repo"| REPO
    VER["MOD-A-009: Verification"] -.->|"evidence & counterexamples via repo"| REPO
    EVAL["MOD-A-010: Evaluation"] -.->|"evaluation records via repo"| REPO
    EVO["MOD-A-007 / 008: Evolution & PCSM"] -.->|"mutation outcomes via repo"| REPO
```

`[REQUIREMENT]` **Zero direct System B coupling:** Neither `MOD-A-016` nor `MOD-A-017` may call System B directly or maintain a private database bypassing `MOD-R-001`.

---

## 13.2 Architectural invariants

| Invariant ID | Statement | Applies to |
|---|---|---|
| `INV-DSM-001` | Every `DSMMemoryEntry` is immutable, append-only, and linked by `(artifact_id, artifact_version, integrity_hash)` to an existing repository artifact. | `MOD-A-016` |
| `INV-DSM-002` | DSM **never** promotes a candidate's `verification_state`; retrieved memory entries are **hints/seeds only** and must pass `MOD-A-004` and `MOD-A-009` independently. | `MOD-A-016` |
| `INV-DSM-003` | Negative knowledge (rejected PCSM mutations, `CounterexampleRecord`s, `TRANSFER_REJECTED` records from CDAT §12.7.4) is preserved with full failure stage and reason code — never silently pruned. | `MOD-A-016` |
| `INV-DSM-004` | Disabling DSM (`dsm_enabled = false`) degrades gracefully to cold-start empty-memory behavior without breaking `MOD-A-006..011`. | `MOD-A-016`, `EXP-006` |
| `INV-SADC-001` | SADC **never** modifies verification thresholds, proof obligations, PCSM constraints, sandbox limits, or repository integrity rules. | `MOD-A-017` |
| `INV-SADC-002` | Every strategy retains a non-zero minimum exploration floor (`min_strategy_floor_pct > 0`) unless explicitly disabled by experiment config. | `MOD-A-017` |
| `INV-SADC-003` | Every budget reallocation is bounded per window (`max_shift_per_window_pct`), rate-limited by `cooldown_windows`, logged as an immutable `SADCAdaptationEvent`, and reversible. | `MOD-A-017` |
| `INV-SADC-004` | Disabling SADC (`sadc_enabled = false`) reverts strictly to a deterministic static/uniform allocation baseline without breaking discovery execution. | `MOD-A-017`, `EXP-006` |

---

## 13.3 Discovery Storage and Memory — DSM (`MOD-A-016` `[PROPOSED]`)

### 13.3.1 Memory taxonomy

DSM indexes five append-only entry kinds (`DSMMemoryEntry`, Section 10.4.4):

| `entry_kind` | Source artifact(s) | Purpose in reuse |
|---|---|---|
| `DISCOVERY` | `SAGObject` (`Tested` or `Verified`) + `EvaluationRecord` | Seed future searches with structurally validated high-performing strategies |
| `NEGATIVE_KNOWLEDGE` | `PCSMDecision` (`Rejected`), `CounterexampleRecord` (`CE-CAND-*`) | Avoid re-exploring mutations or structures already proven invalid or infeasible |
| `MUTATION_PATTERN` | `MutationProposal` + outcome deltas | Track which structural operators succeed or regress under specific graph features |
| `TRANSFER_OUTCOME` | CDAT `TransferMappingHypothesis` (`TRANSFER_REJECTED` or `ADAPTED_UNVERIFIED` + target eval) | Preserve cross-domain transfer history using the exact §12.7.4 schema (`{transfer_id, source_domain, target_domain, source_pattern_id, mapping_id, rejection_stage, rejection_reason_code, counterexample_ref?, eval_record_ref?}`) |
| `FAILURE_SIGNATURE` | `ExecutionResult` (`EXEC-CAND-*`, `EXEC-CTRL-*`) | Flag recurring non-termination/OOM patterns separately from `EXEC-INFRA-*` faults |

> **`[REQUIREMENT]` Infrastructure fault exclusion:** `EXEC-INFRA-*` and `EVAL-INFRA-*` records must **never** be indexed as `NEGATIVE_KNOWLEDGE` or `FAILURE_SIGNATURE` penalties against algorithmic structures.

### 13.3.2 Retrieval and reuse policy (`OQ-004` proposed resolution)

**Proposed approach (Option C from `OQ-004`):** Feature-vector similarity combined with **mandatory domain and verification-state filters**.

1. **Hard pre-filters (must match before scoring):**
   - `domain_id` filter (exact match for intra-domain reuse; explicit opt-in flag for cross-domain CDAT candidate lookup).
   - `verification_state_snapshot` filter (e.g., `exclude_rejected = true` when retrieving positive seeds; `entry_kind = NEGATIVE_KNOWLEDGE` when querying avoid-lists).
   - `schema_version` compatibility check (`OQ-015`).
2. **Feature vector representation (`[PROPOSED]`):**
   - Structural SAG features: node-type histogram (`N-INPUT`, `N-OP`, `N-CONTROL`, `N-INVARIANT`, `N-RETURN`), edge-type counts, loop depth, invariant IDs attached.
   - Problem context features: domain class, size tier (`OQ-020`), density bucket (for graph problems).
3. **Composite ranking score (positive seed retrieval):**
   $$\text{score}(q, e) = w_s \cdot \text{sim}_{\text{cos}}(\mathbf{f}_q, \mathbf{f}_e) + w_v \cdot \text{state\_weight}(e) + w_p \cdot \text{norm\_quality}(e) - w_r \cdot \text{redundancy}(e)$$
   - Where $w_s, w_v, w_p, w_r \ge 0$ are **configurable policy weights** stored in the experiment/DSM config (not magic constants).
   - `state_weight`: strictly orders `Verified` > `Tested` > `Unverified`; `Rejected` is excluded from positive seeds.
4. **Negative-knowledge lookup (avoid-list matching):**
   - Exact structural signature hash match or high-similarity threshold match against `NEGATIVE_KNOWLEDGE` / `TRANSFER_OUTCOME` (`TRANSFER_REJECTED`).
   - Returns an **advisory warning or soft down-weight** unless the exact immutable constraint violation applies to the identical `(domain_id, mutation_operator, signature)` tuple.
5. **Re-verification rule (`INV-DSM-002`):**
   - Any retrieved seed injected into a new search starts as a new candidate referencing `parent_refs = [source_artifact_ref]` and **must** undergo `MOD-A-004` validation and `MOD-A-009` verification independently.

### 13.3.3 DSM retrieval contract (`CODE-ADJACENT: CONTRACT ONLY`)

```text
FUNCTION dsm_retrieve(request: DSMQueryRequest) -> DSMQueryResponse:
    IF NOT config.dsm_enabled:
        RETURN empty_response(status="DISABLED_FALLBACK")
    candidates = repo_filter(
        domain_id=request.domain_id,
        entry_kinds=request.entry_kinds,
        allowed_states=request.allowed_verification_states,
        exclude_infra_faults=TRUE
    )
    scored = [
        (entry, compute_score(request.feature_vector, entry, request.weights))
        FOR entry IN candidates
    ]
    top_k = sort_desc(scored)[:request.top_k]
    query_record = repo_append_via_MOD_A_012(DSMQueryRecord(request, top_k))
    RETURN DSMQueryResponse(entries=top_k, query_record_ref=query_record.ref, status="OK")
```

### 13.3.4 DSM failure modes and recovery

| Failure code | Condition | Behavior |
|---|---|---|
| `DSM-ERR-REPO-UNAVAILABLE` | `MOD-A-012` / `MOD-R-001` unreachable | Log warning; return `empty_response(status="FALLBACK_COLD_START")` so discovery does not crash |
| `DSM-ERR-SCHEMA-MISMATCH` | Stored entry uses incompatible `schema_version` | Skip incompatible entry; record skipped count in `DSMQueryRecord` |
| `DSM-ERR-CORRUPT-HASH` | `MOD-R-005` integrity mismatch | Quarantine entry; emit alert event; **never** serve corrupted entry as seed |
| `DSM-ERR-STALE-STATE` | Referenced candidate was later revoked (`T6`/`T7`, `OQ-017`) | Re-check current state via `IF-012` before returning positive seed; exclude if now `Rejected` |

---

## 13.4 Self-Adaptive Discovery Controller — SADC (`MOD-A-017` `[PROPOSED]`)

### 13.4.1 Controlled strategy pool

SADC reallocates compute budget (measured in the canonical parity unit defined by `OQ-023`) across named discovery strategies:

| Strategy ID | Description | Dependency |
|---|---|---|
| `STRAT-TEMPLATE` | Initial/template-based candidate synthesis (`MOD-A-006`) | MVP core |
| `STRAT-EVO-MUT` | Structural mutation & crossover (`MOD-A-007`) | MVP core |
| `STRAT-PCSM-GUIDED` | Proof-constrained structural mutation (`MOD-A-008`) | MVP core |
| `STRAT-DSM-SEED` | DSM-seeded candidate injection (`MOD-A-016`) | Post-MVP (`dsm_enabled = true`) |
| `STRAT-CDAT-TRANSFER` | Cross-domain pattern transfer (`MOD-A-013..015`) | Post-MVP (`cdat_enabled = true`) |

### 13.4.2 Adaptation policy (`OQ-005` proposed resolution)

**Proposed MVP/first-version approach (Option A from `OQ-005`):** Transparent, deterministic **rule-based heuristic adaptation** over fixed evaluation windows. Multi-armed bandits (Option B) and learned controllers (Option C) are deferred until sufficient run history exists.

**Windowed observables (read exclusively via `MOD-A-012` / `MOD-R-001`):**
- `feasibility_rate(s, w)`: fraction of strategy `s` candidates passing feasibility in window `w`.
- `verified_or_tested_gain(s, w)`: new distinct `Tested`/`Verified` candidates per budget unit.
- `stagnation_windows(s)`: consecutive windows with zero improvement in incumbent solution quality or novelty.
- `rejection_rate(s, w)`: fraction of proposals rejected by `MOD-A-008` or `MOD-A-009` (`CE-CAND-*` only; **never** `EXEC-INFRA-*`).
- `dsm_hit_rate(w)`: fraction of `STRAT-DSM-SEED` retrievals yielding non-duplicate feasible candidates.

**Rule set (`RULE-SADC-001..005`, configurable thresholds):**

| Rule ID | Condition | Action | Safety bound |
|---|---|---|---|
| `RULE-SADC-001` | `verified_or_tested_gain(s, w)` is top-ranked and `>= θ_high` | Increase allocation to strategy `s` by `Δ_up` | Capped by `max_shift_per_window_pct`; sum = 100% |
| `RULE-SADC-002` | `stagnation_windows(s) >= θ_stag` | Decay allocation to strategy `s` by `Δ_down`; redistribute to under-explored strategies | Never drop below `min_strategy_floor_pct` |
| `RULE-SADC-003` | `rejection_rate(s, w) >= θ_rej` (candidate faults only) | Shift budget away from `s` toward `STRAT-PCSM-GUIDED` or `STRAT-TEMPLATE` | Never alter PCSM/verification strictness |
| `RULE-SADC-004` | Global `stagnation_windows >= θ_global_stag` | Trigger exploration boost (re-weight toward `min_strategy_floor_pct` / uniform) | Logged with `trigger="STAGNATION_RESET"` |
| `RULE-SADC-005` | Post-adaptation window quality regresses by `> θ_rollback` vs. previous window | **Rollback** to previous allocation snapshot and activate `cooldown_windows` | Prevents oscillation / runaway degradation |

### 13.4.3 Stability, oscillation guards, and fallback

- **Minimum exploration floor:** `min_strategy_floor_pct` (configurable; e.g., must be `> 0` for all enabled strategies) prevents premature strategy starvation.
- **Step cap & cooldown:** Allocation delta per window is capped by `max_shift_per_window_pct`, followed by `cooldown_windows` before another adjustment to the same strategy.
- **Deterministic tie-breaking:** Rules evaluate in deterministic priority order (`RULE-SADC-005` → `004` → `003` → `002` → `001`), using run seed for any remaining ties.
- **Safe fallback:** If telemetry is missing, incomplete, or dominated by `EXEC-INFRA-*`/`EVAL-INFRA-*` errors, SADC holds the previous valid allocation (or reverts to `static_uniform` if no prior valid window exists) and sets `fallback_active = true`.

### 13.4.4 SADC control-loop contract (`CODE-ADJACENT: CONTRACT ONLY`)

```text
FUNCTION sadc_update_allocation(run_id, window_index, prev_alloc, policy) -> SADCAdaptationEvent:
    IF NOT config.sadc_enabled:
        RETURN static_event(allocation=policy.static_allocation, fallback_active=TRUE, reason="DISABLED")
    metrics = repo_read_window_metrics(run_id, window_index, exclude_infra_faults=TRUE)
    IF metrics.insufficient_sample:
        RETURN hold_event(prev_alloc, fallback_active=TRUE, reason="INSUFFICIENT_TELEMETRY")
    IF check_rollback_trigger(metrics, policy):
        new_alloc = prev_alloc.previous_snapshot
        rules = ["RULE-SADC-005"]
    ELSE:
        new_alloc, rules = apply_bounded_rules(prev_alloc, metrics, policy)
    new_alloc = enforce_floors_and_normalize(new_alloc, policy.min_strategy_floor_pct, policy.max_shift_per_window_pct)
    event = repo_append_via_MOD_A_012(SADCAdaptationEvent(run_id, window_index, metrics, prev_alloc, new_alloc, rules))
    RETURN event
```

---

## 13.5 Proposed interfaces (`IF-031`..`IF-036`)

| Interface ID | Contract name | Provider | Consumer(s) | Purpose |
|---|---|---|---|---|
| `IF-031` | `DSMIndexEntry` `[PROPOSED]` | `MOD-A-016` | System A Orchestrator | Index a persisted repository artifact (discovery, negative knowledge, transfer outcome) into DSM |
| `IF-032` | `DSMRetrieve` `[PROPOSED]` | `MOD-A-016` | System A Orchestrator, `MOD-A-006`, `MOD-A-007` (via Orchestrator) | Query DSM with hard filters & feature vector; returns ranked references + `DSMQueryRecord` ref |
| `IF-033` | `DSMDisableAndReset` `[PROPOSED]` | `MOD-A-016` | Experiment Harness (`EXP-006`), `ACT-002` | Cleanly toggle `dsm_enabled` and isolate/clear ephemeral query cache without touching repository records |
| `IF-034` | `SADCRecommendAllocation` `[PROPOSED]` | `MOD-A-017` | System A Orchestrator | Compute bounded next-window budget allocation from repository telemetry |
| `IF-035` | `SADCLogAndRollback` `[PROPOSED]` | `MOD-A-017` | System A Orchestrator, `ACT-002` | Persist `SADCAdaptationEvent` or execute deterministic rollback to prior allocation |
| `IF-036` | `SADCDisableHook` `[PROPOSED]` | `MOD-A-017` | Experiment Harness (`EXP-006`), `ACT-002` | Toggle `sadc_enabled = false` to revert deterministically to static/uniform budget allocation |

---

## 13.6 Unblocking `EXP-006` — Formal Ablation Hooks & Matrix (`14_experiment_program.md` §14.7)

This section supplies the exact formal evidence requested by `14_experiment_program.md` §14.7:
- **Disablement hooks:** `IF-033` (`dsm_enabled`) and `IF-036` (`sadc_enabled`), plus existing phase flags for `PCSM` (`MOD-A-008`) and `CDAT` (`MOD-A-013..015`).
- **Fallback behaviors:**
  - `DSM` disabled → returns empty seed set and empty avoid-list (`status="DISABLED_FALLBACK"`); discovery runs cold-start.
  - `SADC` disabled → uses fixed pre-registered `static_allocation` (e.g., uniform over enabled strategies); zero dynamic re-weighting.
- **Dependency isolation guarantees:**
  - Disabling `DSM` **never** deletes or hides repository records in `MOD-R-001`.
  - Disabling `SADC` **never** modifies `MOD-A-008` constraint checking, `MOD-A-009` verification strictness, or `MOD-A-011` sandbox limits.
  - Safety-critical modules (`MOD-A-004`, `MOD-A-009`, `MOD-A-011`, `MOD-A-012`) are **non-ablatable** (`PROHIBITED` per §14.7).

### Proposed `EXP-006` ablation matrix (status: `DESIGN READY — PENDING OQ-013/014/019/023 & RUNTIME IMPLEMENTATION`)

| Variant ID | `SAG` (`RC-001`) | `PCSM` (`RC-002`) | `CDAT` (`RC-003`) | `DSM` (`RC-004`) | `SADC` (`RC-005`) | Isolation / ablation purpose |
|---|---|---|---|---|---|---|
| `ABL-000` (Full) | ON | ON | ON *(post-MVP)* | ON | ON | Full post-MVP system reference |
| `ABL-001` (No SADC) | ON | ON | ON *(post-MVP)* | ON | **OFF** (`IF-036`) | Isolates marginal contribution of adaptive budget control vs. static allocation |
| `ABL-002` (No DSM) | ON | ON | ON *(post-MVP)* | **OFF** (`IF-033`) | ON | Isolates marginal contribution of discovery memory & negative knowledge |
| `ABL-003` (No DSM, No SADC) | ON | ON | OFF | **OFF** | **OFF** | MVP-core baseline matching original Phase 1–5 critical path |
| `ABL-004` (No PCSM) | ON | **OFF** (unconstrained evo) | OFF | OFF | OFF | Isolates PCSM value (mirrors `EXP-003` control under shared `EXP-006` harness) |
| `ABL-005` (No CDAT) | ON | ON | **OFF** | ON | ON | Isolates cross-domain transfer contribution (`EXP-004` alignment) |
| `ABL-NEG-ONLY` | ON | ON | OFF | **Positive-only** (no neg. knowledge) | OFF | Isolates value of negative-knowledge pruning inside `RC-004` |

> **No fabricated results:** All ablation rows above are **experimental specifications only**. Zero experiments have been executed; expected differences must be labeled `EXPECTED_RESULT`.

---

## 13.7 Traceability

- **Research contributions:** `RC-004` (DSM), `RC-005` (SADC)
- **Proposed modules:** `MOD-A-016` (DSM), `MOD-A-017` (SADC)
- **Proposed interfaces:** `IF-031..036`
- **Reused modules/interfaces:** `MOD-A-012`, `MOD-R-001..005`, `IF-007`, `IF-008`, `IF-012`, `IF-017`
- **Invariants:** `INV-DSM-001..004`, `INV-SADC-001..004`
- **Open questions addressed:** `OQ-004` (proposed Option C), `OQ-005` (proposed Option A)
- **Unblocks (design level):** `EXP-006` (`14_experiment_program.md` §14.7)
- **Cross-phase alignment:** `10_data_model.md` §10.4.4, `12_cdat.md` §12.7.4
