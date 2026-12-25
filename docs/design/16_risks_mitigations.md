# Section 16 — Risks and Mitigations

**Section owner:** Phase 5 (Person 5)
**Scope:** Project-wide technical, scientific, security, legal/IP, operational, and schedule risk register consolidating Phases 1–5.
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]`
**Note:** Severity/likelihood ratings are qualitative `[PROPOSED]` assessments based on documented design specs — **not** measured failure probabilities.

---

## 16.1 Risk scoring scale

| Dimension | Levels |
|---|---|
| **Likelihood** | `LOW` (rare under enforced controls) / `MEDIUM` (plausible without strict enforcement) / `HIGH` (expected to occur during development or evaluation) |
| **Impact** | `LOW` (minor rework) / `MEDIUM` (degraded reproducibility or delayed milestone) / `HIGH` (invalid scientific claim or milestone slip) / `CRITICAL` (false correctness claim, security breach, or architectural boundary violation) |

---

## 16.2 Consolidated risk register

### 16.2.1 Technical & formal-verification risks

| Risk ID | Risk description | Likelihood | Impact | Affected modules / OQs | Mitigation strategy | Residual status |
|---|---|---|---|---|---|---|
| `RSK-TEC-001` | **False `Verified` claim (unproved mapping gap):** Z3 verifies an abstract SMT encoding, while the executed program diverges from the encoding. | `HIGH` | `CRITICAL` | `MOD-A-005`, `MOD-A-009`, `OQ-001`, `OQ-012` | Keep `mapping_status = UNVERIFIED_MAPPING` until proof obligations are discharged; never equate SMT proof of encoding with executable correctness (§5.11, `INV-VER-002`). | Mitigated by policy; `OQ-001`/`OQ-012` remain `OPEN` |
| `RSK-TEC-002` | **Incomplete SAG grammar/type system causes downstream drift** between mutation operators (`MOD-A-007/008`) and verification obligations (`MOD-A-009`). | `MEDIUM` | `HIGH` | `MOD-A-002`, `MOD-A-004`, `OQ-010`, `OQ-011` | Version SAG schema (`OQ-015`); enforce strict `MOD-A-004` validation before any mutation or verification handoff. | Open (`OQ-010`, `OQ-011`) |
| `RSK-TEC-003` | **Z3 `UNKNOWN`/`TIMEOUT`/`MALFORMED` misclassified as candidate rejection**, silently pruning valid algorithms. | `MEDIUM` | `HIGH` | `MOD-A-008`, `MOD-A-009`, `OQ-018` | Enforce `INV-VER-003`: inconclusive solver outputs retain prior state (`Unverified`/`Tested`) and never trigger `Rejected`. | Mitigated in spec |
| `RSK-TEC-004` | **SADC oscillation or premature strategy starvation** degrades search performance below static baseline. | `MEDIUM` | `MEDIUM` | `MOD-A-017`, `OQ-005` | Enforce `min_strategy_floor_pct > 0`, `max_shift_per_window_pct`, `cooldown_windows`, and `RULE-SADC-005` rollback (§13.4.3). | Mitigated in spec |
| `RSK-TEC-005` | **DSM poisoning / stale-seed reuse** injects revoked or invalid candidates into new searches. | `LOW` | `HIGH` | `MOD-A-016`, `MOD-R-005`, `OQ-004`, `OQ-017` | Mandatory hash verification, `IF-012` live state re-check on retrieval, and re-verification invariant (`INV-DSM-002`). | Mitigated in spec |
| `RSK-TEC-006` | **Cross-system boundary erosion** (direct System A ↔ System B calls or private persistent state). | `MEDIUM` | `CRITICAL` | `MOD-A-012`, `MOD-B-006`, `MOD-R-004`, `ASM-004` | Architectural rule banning direct A↔B calls; enforce write-exclusive ownership at `MOD-R-004` (`INV-DM-002`). | Mitigated in spec |
| `RSK-TEC-007` | **Concurrent write conflicts / silent overwrites** corrupt lineage or evidence chains. | `MEDIUM` | `HIGH` | `MOD-R-001`, `MOD-R-002`, `OQ-009` | Append-only immutable writes for evidence/records; OCC version checks for versioned lineages; ban last-write-wins (§10.5.1). | Proposed resolution (`OQ-009`) |

### 16.2.2 Scientific & experimental validity risks

| Risk ID | Risk description | Likelihood | Impact | Affected modules / OQs | Mitigation strategy | Residual status |
|---|---|---|---|---|---|---|
| `RSK-SCI-001` | **Unfair budget parity** (omitting Z3 solver time or CDAT transfer overhead) biases `EXP-003` / `EXP-004` results. | `HIGH` | `HIGH` | `EXP-003`, `EXP-004`, `OQ-023` | Pre-register canonical budget unit including solver and transfer overhead; report search evaluations and solver time separately. | Open (`OQ-023`) |
| `RSK-SCI-002` | **Overgeneralization from a single demonstrator or pair** (MVC only, or `MVC → scheduling` only). | `HIGH` | `HIGH` | `RC-003`, `EXP-004`, `OQ-038`, `ASM-023` | Explicitly scope all claims to tested domains/instances; require multi-pair evidence before claiming general transfer (`INV-CDAT-006`). | Mitigated by claim discipline |
| `RSK-SCI-003` | **Post-hoc statistical fishing / silent dropping of timeouts** invalidates benchmark comparisons. | `MEDIUM` | `HIGH` | `MOD-A-010`, `EXP-005`, `EXP-006`, `OQ-019` | Pre-register statistical tests, splits, and seeds immutably (`ASM-014`); treat timeouts as right-censored events, never silent drops. | Open (`OQ-019`) |
| `RSK-SCI-004` | **Non-reproducible runtime/memory claims** due to unpinned hardware, OS, or random seeds. | `HIGH` | `MEDIUM` | `MOD-A-010`, `MOD-A-011`, `OQ-013`, `OQ-014` | Record `environment_ref`, `dataset_hash`, seeds, and measurement boundary in every `EvaluationRecord` (`ASM-010`, `ASM-013`). | Open (`OQ-013`, `OQ-014`) |
| `RSK-SCI-005` | **Fabricated or unanchored literature claims / citations** in System B research reports. | `MEDIUM` | `CRITICAL` | `MOD-B-002`, `MOD-B-003`, `MOD-B-005`, `OQ-028` | Hard-block export on `RI-ERR-CIT-*` (`BLOCKED_CITATION_ERROR`); require `span_ref` grounding and separate extracted vs. interpreted statements. | Mitigated in spec |
| `RSK-SCI-006` | **Conflating `EXPECTED_RESULT` or design proposals with completed experimental findings.** | `MEDIUM` | `CRITICAL` | `MOD-B-005`, `docs/design/20_publication_plan.md` | Mandatory evidence tags (`OBSERVED`, `PROVEN`, `TESTED`, `UNVERIFIED`, `EXPECTED_RESULT`, `HYPOTHESIS`) across artifacts and drafts. | Mitigated in spec |

### 16.2.3 Security, safety & isolation risks

| Risk ID | Risk description | Likelihood | Impact | Affected modules / OQs | Mitigation strategy | Residual status |
|---|---|---|---|---|---|---|
| `RSK-SEC-001` | **Sandbox escape or host resource exhaustion** from untrusted generated candidate code. | `MEDIUM` | `CRITICAL` | `MOD-A-011`, `EXT-002`, `OQ-008`, `OQ-021` | Deny-all network, read-only inputs, hard CPU/wall/memory/PID/FD/output caps, process-tree cleanup, and explicit threat model (§9). | Open (`OQ-008`, `OQ-021`) |
| `RSK-SEC-002` | **Prompt injection or adversarial content** in retrieved literature/patent PDFs corrupts System B extraction. | `MEDIUM` | `HIGH` | `MOD-B-002`, `MOD-B-003`, `ASM-017` | Treat `EXT-004` text as untrusted data; quarantine unanchored claims; never let System B trigger System A mutations. | Mitigated in spec |
| `RSK-SEC-003` | **Unauthorized artifact mutation or credential exposure** via `EXT-004` API keys or shared endpoints. | `LOW` | `HIGH` | `MOD-R-004`, `MOD-B-002`, `OQ-006`, `OQ-007` | Least-privilege RBAC (`OQ-006`), secret isolation outside repo artifacts, operator review gate for external provider keys. | Open (`OQ-006`, `OQ-007`) |

### 16.2.4 Legal, IP & compliance risks

| Risk ID | Risk description | Likelihood | Impact | Affected modules / OQs | Mitigation strategy | Residual status |
|---|---|---|---|---|---|---|
| `RSK-LEG-001` | **Patentability / legal-advice overclaim** (especially under Indian Patents Act §3(k) exclusions for algorithms/software). | `MEDIUM` | `HIGH` | `MOD-B-001`, `MOD-B-005`, `OQ-026`, `ASM-019` | Mandatory qualified patent-attorney review gate; System B outputs informational prior-art summaries only — zero legal advice or patentability claims. | Open (`OQ-026`) |
| `RSK-LEG-002` | **Terms-of-service / anti-bot violation** when querying literature or patent portals (Google Patents, WIPO, IP India). | `MEDIUM` | `MEDIUM` | `MOD-B-002`, `EXT-004`, `OQ-007`, `OQ-027` | Use authorized APIs or official exports only; respect rate limits; never bypass CAPTCHAs or paywalls; fallback to manual import. | Open (`OQ-007`, `OQ-027`) |

### 16.2.5 Schedule & scope risks

| Risk ID | Risk description | Likelihood | Impact | Affected modules / OQs | Mitigation strategy | Residual status |
|---|---|---|---|---|---|---|
| `RSK-SCH-001` | **Post-MVP scope creep** (System B, CDAT, DSM, SADC, or publication prep) delays the MVP critical path (original Phases 1–5). | `HIGH` | `HIGH` | Section 17, all phases | Enforce frozen phase boundary (`17_mvp_milestone_plan.md` §17.1): original Phases 6–8 are strictly post-MVP. | Mitigated by governance |
| `RSK-SCH-002` | **Unresolved high-dependency OQs block implementation start** (e.g., `OQ-008`, `OQ-010..014`). | `MEDIUM` | `HIGH` | Section 18 | Track explicit decision owners and closure evidence criteria in Section 18; prioritize MVP-blocking OQs before post-MVP OQs. | Active tracking in Section 18 |

---

## 16.3 Risk monitoring and escalation

1. Any `CRITICAL`-impact risk lacking an implemented control blocks progression of the affected phase from **Design** to **Production Execution** (or **Publication Claim**).
2. Newly discovered risks during implementation must be logged in Section 16 with the next unused `RSK-<CAT>-xxx` ID and linked to a corresponding `OQ-xxx` in Section 18 if unresolved.
3. No risk may be downgraded to `Closed` without linked verification evidence or a `DEC-xxx` entry in Section 18.

---

## 16.4 Traceability

- **Cross-phase docs:** `05_sag_formal_specification.md`, `06_evolution_and_pcsm.md`, `07_verification.md`, `08_evaluation_benchmarking.md`, `09_execution_safety.md`, `10_data_model.md`, `11_research_intelligence.md`, `12_cdat.md`, `13_dsm_sadc.md`, `14_experiment_program.md`, `15_observability_reproducibility.md`, `17_mvp_milestone_plan.md`, `18_open_questions_decisions_log.md`, `20_publication_plan.md`.
- **Related OQs:** `OQ-001`, `OQ-004`, `OQ-005`, `OQ-006`, `OQ-007`, `OQ-008`, `OQ-009`, `OQ-010..014`, `OQ-017..023`, `OQ-026..028`, `OQ-038`.
