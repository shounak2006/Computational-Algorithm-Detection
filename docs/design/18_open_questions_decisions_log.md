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

### OQ-017 — Downward verification-state revocation transitions (`T6`, `T7`)
- **Question:** Should the verification state machine formally permit downward revocation transitions from `Verified` (`T6`: `Verified → Rejected` on sound counterexample; `T7`: `Verified → Unverified` on invalidated proof/solver artifact without candidate fault)?
- **Why it matters:** Phase 1 freezes the four state names (`Verified`, `Tested`, `Unverified`, `Rejected`) but does not specify transition revocation semantics if a soundness flaw or hash mismatch is discovered after verification.
- **Affected subsystem:** System A — `MOD-A-009`; Section 7.2.
- **Source references:** `docs/design/05_sag_formal_specification.md` §5.10; `docs/design/07_verification.md` §7.2.3.
- **Available options:** (A) Permit both `T6` and `T7` with immutable audit trail. (B) Permit only `T6` (`Verified → Rejected`). (C) Keep `Verified` immutable and issue a new replacement `genome_id` for revocations.
- **Trade-offs:** A maximizes audit accuracy while separating candidate faults from artifact corruption. C keeps states strictly monotonic but requires deprecation pointers.
- **Recommendation:** A `[PROPOSED]`.
- **Evidence required:** Reviewer sign-off on Section 7.2.3 state-transition table.
- **Decision owner:** Taha + Phase 3 owner.
- **Status:** OPEN.

### OQ-018 — Non-termination (`CE-CAND-TERM`) rejection policy
- **Question:** Should a confirmed timeout or suspected non-termination witness (`CE-CAND-TERM`) transition a candidate to `Rejected`, or remain `Unverified`/`Tested` until a termination proof violation is established?
- **Why it matters:** Wall-clock timeout alone can reflect resource limits or slow valid algorithms rather than mathematical non-termination.
- **Affected subsystem:** System A — `MOD-A-009`, `MOD-A-011`; Section 7.7.2, Section 9.
- **Source references:** `docs/design/05_sag_formal_specification.md` §5.6 (`INV-TERM`); `docs/design/07_verification.md` §7.7.2.
- **Available options:** (A) Never reject on timeout alone; keep `Unverified`/`Tested` unless non-termination is formally witnessed. (B) Reject after exceeding a hard domain-specific time budget.
- **Trade-offs:** A preserves formal soundness. B simplifies search pruning but conflates slowness with incorrectness.
- **Recommendation:** A `[PROPOSED]`.
- **Evidence required:** Policy alignment between Section 7 and Section 9 execution limits.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-019 — Statistical test selection, sample sizes, and correction thresholds
- **Question:** What exact repetition counts, statistical hypothesis tests (e.g., Wilcoxon signed-rank vs paired $t$-test vs permutation test), significance level ($\alpha$), and multiple-comparison correction (e.g., Holm–Bonferroni) should govern benchmark comparisons?
- **Why it matters:** Without pre-registered statistical parameters, `EXP-005` and `EXP-006` risk post-hoc test selection bias or underpowered comparisons.
- **Affected subsystem:** System A — `MOD-A-010`; Section 8.6, Section 14.
- **Source references:** `docs/design/08_evaluation_benchmarking.md` §8.6.
- **Available options:** (A) Non-parametric paired tests (e.g., Wilcoxon signed-rank) with Holm–Bonferroni correction and bootstrap CIs. (B) Parametric paired $t$-tests when normality holds. (C) Effect-size + CI reporting without binary $p$-value cutoffs.
- **Trade-offs:** A avoids normality assumptions. B has higher power under normality. C avoids $p$-hacking pressure.
- **Recommendation:** A combined with effect-size & CI reporting `[PROPOSED]`.
- **Evidence required:** Pre-registration inside Section 14 experiment specifications.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-020 — Benchmark instance difficulty classification & adversarial generators
- **Question:** What formal criteria classify MVC benchmark instances into Small / Medium / Large / Adversarial tiers, and which specific adversarial graph generators should be standardized?
- **Why it matters:** Reproducible benchmarking and fair comparison (`EXP-005`) require objective tier boundaries rather than ad-hoc instance labeling.
- **Affected subsystem:** System A — `MOD-A-010`; Section 8.3, Section 14.
- **Source references:** `docs/design/08_evaluation_benchmarking.md` §8.3.1.
- **Available options:** (A) Define tiers by exact $|V|, |E|$, and edge density thresholds plus exact-solver tractability. (B) Define tiers purely by literature benchmark suite origin.
- **Trade-offs:** A is transparent and generator-agnostic; B aligns directly with published suites.
- **Recommendation:** A paired with pinned `OQ-013` dataset choices `[PROPOSED]`.
- **Evidence required:** Finalized `OQ-013` dataset manifest and tier definitions.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-021 — Default execution resource limits, concurrency caps, and infra-retry policy
- **Question:** What concrete numerical defaults should govern MVP execution profiles (`wall_clock_timeout_ms`, `cpu_timeout_ms`, memory/PID/FD/disk/output caps, `max_queue_depth`, `max_queue_wait_ms`, and `max_infra_retries`)?
- **Why it matters:** Section 9 intentionally avoids inventing universal numerical limits; concrete defaults are needed before sandbox implementation and reproducible MVP benchmarking.
- **Affected subsystem:** System A — `MOD-A-011`; Section 9.5, 9.10, Section 14.
- **Source references:** `docs/design/09_execution_safety.md` §9.2, §9.5, §9.10.
- **Available options:** (A) Derive conservative profile defaults from pinned `OQ-014` MVP hardware. (B) Separate profiles per workload (`VERIFICATION_TEST` vs `BENCHMARK_RUN`).
- **Trade-offs:** A is simpler; B prevents slow benchmarks from starving short verification checks.
- **Recommendation:** B anchored to `OQ-014` hardware `[PROPOSED]`.
- **Evidence required:** Measured baseline resource profiles on MVP hardware.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-022 — Raw execution stdout/stderr artifact retention policy
- **Question:** How long should raw `stdout`/`stderr` and partial-failure execution artifacts be retained, and what compression/archival tier applies?
- **Why it matters:** Unbounded retention risks storage exhaustion while premature deletion undermines auditability and failure reproduction.
- **Affected subsystem:** System A — `MOD-A-011`, Shared Repository (`MOD-R-001`); Section 9.8, Section 15.
- **Source references:** `docs/design/09_execution_safety.md` §9.8, §9.11.
- **Available options:** (A) Retain digests indefinitely + raw logs for a fixed window (exceptions for counterexamples). (B) Retain all bounded artifacts indefinitely for MVP.
- **Trade-offs:** A manages storage growth; B maximizes full audit replayability on small MVP datasets.
- **Recommendation:** B for small MVP runs, transitioning to A post-MVP `[PROPOSED]`.
- **Evidence required:** Expected MVP storage footprint estimate and Section 15 retention policy.
- **Decision owner:** Phase 3 owner + Phase 5 owner.
- **Status:** OPEN.

### OQ-023 — Search-budget parity unit & stopping criteria for `EXP-001..003`
- **Question:** What canonical search-budget unit (wall-clock time, CPU-ms, or candidate-evaluation count — and how to account for Z3 solver overhead in `EXP-003`) should equalize treatment and control conditions in `EXP-001`, `EXP-002`, and `EXP-003`?
- **Why it matters:** Unequal or inconsistent budget accounting creates internal-validity bias (`TV-001`) and can artificially favor either proof-guided or unguided search.
- **Affected subsystem:** System A — `MOD-A-010`, `MOD-A-011`; Section 14.2–14.4.
- **Source references:** `docs/design/14_experiment_program.md` §14.2, §14.3, §14.4, §14.12 (`TV-001`).
- **Available options:** (A) Total wall-clock budget including solver time. (B) Total CPU-ms budget including solver CPU. (C) Fixed evaluation count supplemented by wall-clock cap.
- **Trade-offs:** A is realistic for end-to-end throughput; B reduces hardware noise slightly; C isolates sample efficiency while hiding solver cost unless reported alongside.
- **Recommendation:** A + report evaluation count and solver time separately `[PROPOSED]`.
- **Evidence required:** Pre-registered parity specification prior to running `EXP-001..003`.
- **Decision owner:** Phase 3 owner.
- **Status:** OPEN.

### OQ-024 — Canonical identifier format and generation scheme
- **Question:** What canonical format, prefixing convention, and generation scheme (e.g., UUIDv4/v7, ULID, or scoped sequential IDs) should govern `event_id`, `correlation_id`, `run_id`, and `audit_id` across modules?
- **Why it matters:** Consistent identifier formats prevent collisions (`OBS-THR-003`), simplify cross-module correlation, and enable reliable schema validation.
- **Affected subsystem:** Cross-cutting System A / Shared Repository; Section 15.5.
- **Source references:** `docs/design/15_observability_reproducibility.md` §15.5, §15.16 (`OBS-THR-003`).
- **Available options:** (A) Time-ordered globally unique IDs (e.g., ULID/UUIDv7) with type prefixes. (B) Random UUIDv4 with type prefixes. (C) Repository-assigned scoped sequential IDs.
- **Trade-offs:** A supports chronological sorting; B is simplest; C is compact but creates coordinator coupling.
- **Recommendation:** A `[PROPOSED]`.
- **Evidence required:** Agreement between Phase 1–5 owners prior to implementation.
- **Decision owner:** Phase 3 owner + Phase 5 owner.
- **Status:** OPEN.

### OQ-025 — Operational observability backend, retention, and cryptographic signing
- **Question:** What operational log/trace backend and retention duration (separate from `OQ-022` raw `stdout`/`stderr`) should be adopted, and is cryptographic signing / WORM storage required for audit integrity beyond hash-verified append-only repository semantics?
- **Why it matters:** Section 15 intentionally avoids inventing infrastructure products, retention periods, or unbacked tamper-proof claims.
- **Affected subsystem:** Cross-cutting System A / Shared Repository (`MOD-R-001..005`); Section 15.3, 15.13, 15.16.
- **Source references:** `docs/design/15_observability_reproducibility.md` §15.3, §15.13, §15.16 (`OBS-THR-001`).
- **Available options:** (A) Structured local/repository-backed logs + content hashes for MVP. (B) Dedicated observability stack + WORM/signed audit logs post-MVP.
- **Trade-offs:** A minimizes MVP complexity; B strengthens tamper resistance and queryability at higher operational cost.
- **Recommendation:** A for MVP, evaluating B post-MVP `[PROPOSED]`.
- **Evidence required:** Operational storage estimate and security review.
- **Decision owner:** Phase 3 owner + Phase 5 owner.
- **Status:** OPEN.

### OQ-026..OQ-038 — Consolidated from Phase 4 (`11_research_intelligence.md` §11.12, `12_cdat.md` §12.9)

| ID | Question (concise) | Affected module / section | Owner | Status |
|---|---|---|---|---|
| `OQ-026` | Indian Patents Act §3(k) legal boundary for `investigate_patent_potential` | `MOD-B-001`, `MOD-B-005` (§11.3.2, §11.11.4), §20 | Phase 4 + Legal/IP reviewer | `OPEN` |
| `OQ-027` | Patent provider access, ToS, and API licensing (Google Patents, WIPO, IP India) | `MOD-B-002` (§11.4.1), `EXT-004` | Phase 4 + `ACT-002` | `OPEN` |
| `OQ-028` | Extraction engine & calibration policy (`span_ref` verification, recall/precision audit) | `MOD-B-003` (§11.6, §11.11.2) | Phase 4 | `OPEN` |
| `OQ-029` | Exact `INCOMPATIBLE_CONDITIONS` comparison thresholds per domain | `MOD-B-004` (§11.7) | Phase 4 + Phase 3 | `OPEN` |
| `OQ-030` | Query ambiguity clarification policy (pause vs. flagged assumption) | `MOD-B-001` (§11.2.1) | Phase 4 | `OPEN` |
| `OQ-031` | Report export formats (Markdown, LaTeX, PDF) & embedded `citation_audit_report` hashes | `MOD-B-005` (§11.9.3) | Phase 4 | `OPEN` |
| `OQ-032` | Physical schema mapping for System B artifacts into Section 10 *(logical normalization provided in `10_data_model.md` §10.4.3; physical DB DDL deferred)* | `MOD-B-006`, `10_data_model.md`, `13_dsm_sadc.md` | Phase 5 + Phase 4 | `OPEN` *(logical spec supplied)* |
| `OQ-033` | Concrete target scheduling formulation (Option A/B/C) for `EXP-004` | `domains/scheduling/`, `MOD-A-014`, `EXP-004` | Phase 4 + Phase 3 | `OPEN` |
| `OQ-034` | Formal ID registration for `prometheus/transfer/` (`MOD-A-013..015`) in `04_module_register.md` | `04_module_register.md`, §12 | Phase 4 + Phase 5 + Taha | `OPEN` *(listed as `[PROPOSED]`)* |
| `OQ-035` | Structural similarity pre-filter metric for Layer-1 CDAT matching | `MOD-A-014` (§12.4, §12.5) | Phase 4 | `OPEN` |
| `OQ-036` | Target-domain scheduling primitive library (`N-OP` set) for `MOD-A-015` | `MOD-A-015` (§12.6), `OQ-010`, `OQ-011` | Phase 4 + Phase 2 + Taha | `OPEN` |
| `OQ-037` | Target-domain scheduling benchmark datasets & difficulty tiers for `EXP-004` | `EXP-004` (§12.8) | Phase 3 + Phase 4 | `OPEN` |
| `OQ-038` | Multi-pair generalization bar beyond `(MVC → scheduling)` | `RC-003`, `EXP-004`, §20 | Phase 4 + Phase 3 + PI | `OPEN` |

### OQ-039 — Formal ID registration for DSM/SADC (`MOD-A-016..017`, `IF-031..036`)
- **Question:** Confirm `MOD-A-016` (`prometheus/discovery_memory/` — DSM), `MOD-A-017` (`prometheus/adaptive_controller/` — SADC), and `IF-031..036` as permanent post-MVP System A identifiers in `04_module_register.md`.
- **Why it matters:** Preserves stable ID governance (`ASM-007`) and avoids collisions with Phase 4's `MOD-A-013..015` and `IF-021..030`.
- **Affected subsystem:** System A (post-MVP) — `13_dsm_sadc.md`, `04_module_register.md`.
- **Source references:** `docs/design/13_dsm_sadc.md` §13.1, §13.5.
- **Available options:** (A) Approve `MOD-A-016..017` and `IF-031..036` as proposed. (B) Group DSM/SADC under a single ID.
- **Recommendation:** A `[PROPOSED]`.
- **Evidence required:** Phase 1/Taha + Phase 5 sign-off.
- **Decision owner:** Taha + Phase 5 owner.
- **Status:** OPEN.

### OQ-040 — Publication venue selection & post-MVP experimental scope
- **Question:** Which target venue and experimental scope (MVP-only `RC-001/002` vs. combined with post-MVP `RC-003/004/005`) should anchor the primary manuscript?
- **Why it matters:** Determines whether `EXP-004` and full `EXP-006` block initial submission or form a follow-on paper.
- **Affected subsystem:** Publication Plan (`20_publication_plan.md`).
- **Source references:** `docs/design/20_publication_plan.md` §20.6.
- **Available options:** (A) Submit MVP paper (`RC-001/002`, `EXP-001..003`, `EXP-005`) first; follow-on paper for `RC-003..005`. (B) Wait for full post-MVP suite.
- **Recommendation:** A `[PROPOSED]`.
- **Evidence required:** Completed MVP results passing `PUB-GATE-01..05`.
- **Decision owner:** PI + Phase 5 owner.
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
| ASM-008 | The MVC deterministic feasibility checker is treated as a trusted, independently unit-tested oracle for `OBL-FEA-001` | Section 7.3, 7.4 | Active |
| ASM-009 | Bounded optimality claims require an independent exact oracle or Z3 `Optimize`/`UNSAT` refutation certificate with pinned solver version | Section 7.4, 7.6 | Active |
| ASM-010 | Wall-clock timing and peak memory measurements are environment-bound and non-portable across unpinned hardware | Section 8.5, 8.7, 8.8 | Active |
| ASM-011 | Heuristic baselines (`BL-001..003`) are not assumed optimal; `MET-COR-004` optimality gap requires a proven optimal reference | Section 8.4, 8.5 | Active |
| ASM-012 | Host OS/hypervisor beneath the configured sandbox runtime is operated by trusted `ACT-002` personnel under baseline patch management | Section 9.4, 9.6 | Active |
| ASM-013 | Deterministic candidate execution under pinned seeds/digests does not guarantee identical wall-clock timings or bitwise reproducibility across heterogeneous hardware/OS environments | Section 9.12 | Active |
| ASM-014 | Pre-registered experiment configs, splits, and seed lists are frozen prior to execution and stored immutably in `MOD-R-001` | Section 14.1, 14.10, 14.12 | Active |
| ASM-015 | Participating execution, verification, and evaluation hosts maintain reasonably synchronized UTC system clocks for coarse event ordering, while causal ordering relies on explicit parent/request/lineage references | Section 15.7, 15.16, 15.17 | Active |
| ASM-016 | `citation_manager/` and `explanation_engine/` operate as internal subcomponents of `MOD-B-005`, and `memory/` operates as an ephemeral session-scoped facade inside `MOD-B-006`, preserving the 6 frozen `MOD-B-*` IDs | Section 11 (`MOD-B-001..006`) | Active |
| ASM-017 | External literature/patent content retrieved via `EXT-004` may be incomplete, paywalled, retracted, OCR-noisy, or adversarial and is never trusted without validation | `MOD-B-002`, `MOD-B-003` | Active |
| ASM-018 | Qualitative confidence tags assigned by System B are heuristic and non-probabilistic unless calibrated separately | `MOD-B-003..005` | Active |
| ASM-019 | Patent-source outputs are strictly informational prior-art aids and cannot substitute for qualified legal/IP review | `MOD-B-001`, `MOD-B-005`, §20 | Active |
| ASM-020 | `prometheus/transfer/` resides inside post-MVP System A under proposed IDs `MOD-A-013..015`, reading System B hypotheses strictly via `MOD-A-012` / `MOD-R-001` | Section 12 | Active |
| ASM-021 | Target-domain scheduling instances used in `EXP-004` are finite DAGs; cyclic dependency graphs are rejected at `OBL-INP-T-001` | `domains/scheduling/`, `EXP-004` | Active |
| ASM-022 | A target-domain exact solver (MILP/CP) exists or can be configured for small instances if `OBL-OPT-T-001` is reported; otherwise optimality remains `NOT_COMPUTABLE` (`ASM-011`) | `EXP-004` (§12.7.2, §12.8) | Active |
| ASM-023 | Positive transfer gains on `(MVC → scheduling)` do not generalize to unrelated domains without independent experiments | `RC-003`, `EXP-004`, §20 | Active |
| ASM-024 | `prometheus/discovery_memory/` (`MOD-A-016`) and `prometheus/adaptive_controller/` (`MOD-A-017`) are post-MVP System A modules interacting with the Shared Repository exclusively via `MOD-A-012` | Section 13 | Active |
| ASM-025 | Phase 5 delivers design specifications and contract-level pseudocode only (`CODE-ADJACENT: CONTRACT ONLY`); runnable DSM/SADC implementation awaits MVP runtime completion | Sections 10, 13, 16, 20 | Active |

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

## 18.8 Phase 5 final consolidation summary

**Consolidated by:** Phase 5 (Person 5)
**Date:** 2026-12-25
**Scope:** End-of-design-phase reconciliation across Sections 0–20.

### Totals & status snapshot

| Register | Total entries | Status breakdown |
|---|---|---|
| Open Questions (`OQ-001..040`) | 40 | **1 CLOSED** (`OQ-002` via `DEC-001`); **39 OPEN** (none silently closed) |
| Assumptions (`ASM-001..025`) | 25 | **25 Active** (including Phase 4 `ASM-016..023` & Phase 5 `ASM-024..025`) |
| Decisions (`DEC-xxx`) | 1 | `DEC-001` (Phase 2 — SMT-LIB via Z3 for PCSM MVC demonstrator) |

### Phase 5 owned OQs — proposed design resolutions (awaiting empirical evidence / sign-off for `DEC-xxx`)

| OQ | Phase 5 deliverable | Proposed resolution | Still requires to close |
|---|---|---|---|
| `OQ-004` | `13_dsm_sadc.md` §13.3.2 | Option C — feature-vector similarity + mandatory domain/verification-state filters | Measured retrieval precision on real search history |
| `OQ-005` | `13_dsm_sadc.md` §13.4.2 | Option A — bounded rule-based heuristic adaptation (`RULE-SADC-001..005`) | Observed budget reallocation run |
| `OQ-009` | `10_data_model.md` §10.5.1 | Option C (append-only) for immutable records + Option A (OCC) for versioned lineages | Conflict-detection test & Taha sign-off |
| `OQ-032` | `10_data_model.md` §10.4.3 | Logical normalization of all System B artifacts (`RI-*`) supplied | Physical DB DDL choice during implementation |
| `OQ-034` / `OQ-039` | `04_module_register.md` | `MOD-A-013..017` and `IF-021..036` registered as `[PROPOSED]` | Taha + Phase 4 + Phase 5 sign-off |

### Verification of non-contradiction

- **Phase 1 frozen items preserved:** SAG vocabulary/fields (§5.2, §5.3, §5.10), four verification states (`Verified`, `Tested`, `Unverified`, `Rejected`), MVC formal spec (§0.3), System A/B repository-only boundary (§3.1–3.4), and original Phases 1–5 MVP vs. 6–8 post-MVP split (§17).
- **No fabricated results:** Zero experimental outcomes invented; all planned experiments (`EXP-001..006`) remain explicitly unexecuted aside from the three Phase 2 standalone Z3 checks supporting `DEC-001`.

---

**Open questions:** `OQ-039`, `OQ-040` introduced in Phase 5; `OQ-026..038` consolidated from Phase 4.
**Assumptions introduced:** `ASM-024`, `ASM-025` (plus `ASM-016..023` consolidated from Phase 4).
**Traceability:** `OQ-001..040`, `ASM-001..025`, `DEC-001`, Sections 0–20.
