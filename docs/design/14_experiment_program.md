# Section 14 — Experiment Program

**Section owner:** Phase 3 (Person 3)  
**Status:** Phase 3 design draft — awaiting independent audit and approval  
**Primary demonstrator:** Minimum Vertex Cover (MVC)  
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`  
**CODE-ADJACENT: CONTRACT ONLY** — No experiment code, executed runs, fabricated datasets, fabricated sample sizes, or fabricated numerical results are included in this document.

---

## 14.0 Purpose and research objectives

[REQUIREMENT] This section defines the six-experiment research program evaluating whether PROMETHEUS can autonomously discover, evolve, verify, and evaluate algorithmic candidates under a controlled, falsifiable, reproducible scientific protocol.

- **Approved architecture preserved:**
  - `MOD-A-009` (Verification — Section 7): owns `Verified / Tested / Unverified / Rejected`, feasibility vs optimality separation, and `IF-014`.
  - `MOD-A-010` (Evaluation — Section 8): owns evaluation orchestration, `MET-*` catalogue, `BL-001..005`, and immutable `EvaluationRecord`s (`IF-016` / `IF-017`).
  - `MOD-A-011` (Execution — Section 9): owns isolated bounded execution (`IF-018..020 [PROPOSED]`), separating execution outcome from cleanup status.
  - `MOD-A-012` / `MOD-R-001..005` (Shared Repository): sole persistence and cross-system boundary.
- **MVP vs post-MVP scope (per Section 17):**
  - **MVP-executable (once implemented):** `EXP-001`, `EXP-002`, `EXP-003`, `EXP-005` (and MVP-scoped core ablations of `EXP-006` once Section 13 defines DSM/SADC interactions).
  - **Post-MVP / dependency-blocked:** `EXP-004` (blocked on Phase 4 / Person 4 Section 12 `CDAT` & `OQ-003`) and full `EXP-006` (blocked on Phase 5 / Person 5 Section 13 `DSM`/`SADC` & `OQ-004`/`OQ-005`).
- **Central falsifiability stance:** Every experiment states an explicit null hypothesis ($H_0$) and alternative hypothesis ($H_1$). Evidence showing no improvement, higher invalid rates, or prohibitive overhead **contradicts** the corresponding research claim and must be reported honestly.

### 14.0.1 Master experiment register

| ID | Title | Primary research contribution | MVP status | External dependency |
|---|---|---|---|---|
| `EXP-001` | Autonomous Algorithm Discovery | `RC-001` (SAG), end-to-end discovery | MVP-scoped | `OQ-013`, `OQ-014`, `OQ-019`, `OQ-020` |
| `EXP-002` | Structural Evolution | `RC-001` (SAG), `RC-002` (PCSM) | MVP-scoped | `MOD-A-007` exact operators, `OQ-013`, `OQ-019` |
| `EXP-003` | Proof-Guided Search | `RC-002` (PCSM) | MVP-scoped | `DEC-001`, `OQ-001`/`OQ-012` (mapping scope), `OQ-018`, `OQ-019` |
| `EXP-004` | Cross-Domain Transfer | `RC-003` (`CDAT`) | **Dependency-blocked** | **Phase 4 / Person 4 Section 12 (`CDAT`)**, `OQ-003` |
| `EXP-005` | Baseline Comparison | Empirical benchmarking | MVP-scoped | `OQ-013`, `OQ-014`, `OQ-019`, `OQ-020` |
| `EXP-006` | Ablation Study | Component attribution (`RC-001..005`) | **Partially dependency-blocked** | **Phase 5 / Person 5 Section 13 (`DSM`/`SADC`)**, `OQ-004`, `OQ-005` |

---

## 14.1 Experimental framework

### 14.1.1 Common lifecycle

`[PROPOSED]` Every experiment follows the same 9-phase protocol:
1. **Protocol registration** (freeze hypothesis, datasets, splits, baselines, seeds, metrics, stopping rules before execution).
2. **Environment & config validation** (pin hardware/software/solver versions via `MOD-A-010`/`MOD-A-011`).
3. **Control & baseline preparation** (prepare identical budgets, inputs, and limits for control/treatment/baselines).
4. **Randomization & repeated execution** (execute across pre-registered independent seeds via `MOD-A-011`).
5. **Verification & classification** (route candidates through `MOD-A-009`; keep `Verified`/`Tested`/`Unverified`/`Rejected` and `EXEC-INFRA-*` separate).
6. **Data collection & immutable persistence** (append `EvaluationRecord` via `IF-016` and `VerificationEvidenceBundle` via `IF-013`).
7. **Statistical analysis** (apply Section 8 §8.6 methodology once `OQ-019` parameters are finalized).
8. **Validity & sensitivity review** (inspect censoring, outliers, hardware drift, and threats to validity).
9. **Reporting & archival** (publish structured report including negative/inconclusive results).

### 14.1.2 Standard specification template

Each experiment specification below covers: Experiment ID & objective, research question, $H_0$ / $H_1$, inputs & dataset requirements, candidate population, baselines, independent / dependent / controlled variables, experimental procedure, Section 8 `MET-*` metrics, statistical analysis, acceptance & failure criteria, reproducibility requirements, dependencies, and threats to validity.

No universal sample sizes, $\alpha$ thresholds, or numerical success cutoffs are hardcoded here (`[OPEN QUESTION: OQ-019]`).

---

## 14.2 `EXP-001` — Autonomous Algorithm Discovery

- **Objective & research question:** Evaluate whether PROMETHEUS can autonomously synthesize, verify, and execute feasible and useful MVC algorithmic candidates from a valid `ProblemSpecification` (`MOD-A-001`).
- **Hypotheses (`[PROPOSED]`):**
  - **$H_0$:** The autonomous discovery pipeline yields no statistically meaningful rate of feasible, non-trivial candidates above an unguided/random baseline under equal search budget.
  - **$H_1$:** The autonomous discovery pipeline generates feasible, verified/tested MVC candidates with higher discovery rate (`MET-DSC-003a`, `MET-DSC-003b`) or better feasible quality under equal budget.
- **Candidate population & pipeline states:** Strictly distinguish five non-overlapping funnel counts: **generated** (`MOD-A-006`) → **executable** (`MOD-A-005`) → **tested** (`MOD-A-009` `Tested`) → **verified** (`MOD-A-009` `Verified` + scope tag) → **rejected** (`MOD-A-009` `Rejected`). Generation ≠ discovery.
- **Search space & stopping conditions:** Bounded SAG vocabulary (Section 5, `OQ-010`/`OQ-011`) over MVC. Stops on configured generation count, evaluation budget, or wall-clock cap (`OQ-021`, `OQ-023`).
- **Variables:**
  - *Independent:* Discovery pipeline condition (PROMETHEUS synthesis vs random/unguided generator control).
  - *Dependent:* `MET-COR-001`, `MET-COR-002`, `MET-COR-003` (per scope), `MET-DSC-001`, `MET-DSC-003a`, `MET-DSC-003b`, `MET-DSC-004`, `MET-QUA-001`, structural diversity (unique normalized SAG count `[PROPOSED]`), `MET-REP-001`.
  - *Controlled:* `ProblemSpecification`, dataset split, search budget, `MOD-A-011` resource limits, hardware (`OQ-014`), seed list.
- **Baselines:** Random valid-SAG baseline (control) + `BL-001..005` reference anchors (Section 8.4).
- **Dataset:** MVC benchmark manifest (`[OPEN QUESTION: OQ-013, OQ-020]`), held-out test split untouched during search.
- **Statistical analysis:** Per §14.9 (`OQ-019`).
- **Acceptance vs failure criteria:** Hypothesis supported only if feasible/tested/verified discovery metrics exceed control without violating `INV-VER-*` or leaking held-out instances. Fails if zero feasible candidates emerge, invalid candidates inflate counts, or results fail repeatability.
- **Reproducibility & dependencies:** Requires pinned SAG schema, generator seeds, `MOD-A-006`/`009`/`010`/`011`. Depends on `OQ-010`, `OQ-011`, `OQ-013`, `OQ-014`, `OQ-019`, `OQ-020`, `OQ-023`.

---

## 14.3 `EXP-002` — Structural Evolution

- **Objective & research question:** Evaluate whether SAG-based structural evolution (`MOD-A-007`) produces measurable improvements in solution quality, feasibility preservation, or algorithmic properties over generations.
- **Hypotheses (`[PROPOSED]`):**
  - **$H_0$:** Structural evolution across generations yields no measurable improvement in best feasible solution quality (`MET-DSC-005`) or discovery efficiency compared to static/non-evolutionary sampling under equal evaluation budget.
  - **$H_1$:** Structural evolution improves feasible solution quality, survival rate, or quality-per-budget across generations without relying solely on increased structural complexity.
- **Variables:**
  - *Independent:* Evolutionary regime (structural mutation + crossover + selection vs static repeated synthesis control; operator-level conditions once Phase 2 specifies exact eligibility rules).
  - *Dependent:* `MET-DSC-002`, `MET-DSC-005`, `MET-COR-001`, `MET-COR-002`, `MET-QUA-001`, `MET-QUA-004a`, `MET-QUA-004b`, `MET-PRF-001`, `MET-PRF-002`, SAG node/edge complexity count (tracked separately so bloat ≠ improvement), lineage depth, structural diversity.
  - *Controlled:* Initial seed population, total evaluation budget, dataset split, resource limits, random seeds.
- **Lineage & provenance:** Every offspring records parent `genome_id`(s) (both parents for crossover), mutation operator ID, `MutationProposal` ID, and generation index (`06_evolution_and_pcsm.md` §6.8).
- **Dataset & baselines:** Same MVC benchmark (`OQ-013`, `OQ-020`); control = non-evolutionary resampling under identical budget; reference anchors `BL-001..003`.
- **Acceptance vs failure criteria:** Improvement must be demonstrated on feasible quality/performance **after accounting for structural complexity growth** (no credit for mere representation bloat). Fails if evolution degrades feasibility, loses lineage, or yields no gain over static resampling.
- **Dependencies:** `MOD-A-007` exact mutation operator specs (Phase 2 §6.9.3), `OQ-013`, `OQ-014`, `OQ-019`, `OQ-020`, `OQ-023`.

---

## 14.4 `EXP-003` — Proof-Guided Search

- **Objective & research question:** Evaluate whether integrating PCSM constraints and formal verification obligations (`MOD-A-008` + `MOD-A-009` + Z3 per `DEC-001`) into candidate search improves candidate quality/validity or reduces wasted search effort compared to non-proof-guided search.
- **Hypotheses (`[PROPOSED]`):**
  - **$H_0$:** Proof-guided search produces no reduction in invalid candidates (`MET-COR-002`) and no improvement in `MET-COR-003` / `MET-DSC-004` relative to unguided search under equal wall-clock/evaluation budget.
  - **$H_1$:** Proof-guided search reduces wasted evaluations on invalid mutations and improves verified/feasible yield, net of solver overhead.
- **Experimental conditions:**
  - *Treatment:* Evolution with `MOD-A-008` PCSM gating + `MOD-A-009` obligation verification (`DEC-001` SMT-LIB via Z3).
  - *Control:* Identical evolution pipeline with proof-guided constraint gating disabled (post-hoc testing/verification still logged identically for fair measurement).
- **Solver-outcome discipline (Section 7 §7.6.2):** Record `SAT`, `UNSAT`, `UNKNOWN`, `TIMEOUT`, and `MALFORMED` counts separately. **`UNKNOWN`, `TIMEOUT`, and `MALFORMED` must never be counted as candidate invalidity or proof of failure.** Track `CE-INFRA-*` / `EXEC-INFRA-*` separately from candidate rejections.
- **Variables:**
  - *Independent:* Search guidance mode (proof-guided vs unguided).
  - *Dependent:* `MET-COR-001`, `MET-COR-002`, `MET-COR-003` (per scope), `MET-DSC-002`, `MET-DSC-003a`, `MET-DSC-003b`, `MET-DSC-004`, `MET-PRF-005`, solver verification overhead (`elapsed_ms`), Z3 outcome distribution (`SAT`/`UNSAT`/`UNKNOWN`/`TIMEOUT`/`MALFORMED`), `CE-INFRA-*` rate.
  - *Controlled:* Total wall-clock / compute budget (including solver time in treatment budget for fairness!), initial population, mutation operators, dataset split, seeds, Z3 version/config.
- **Acceptance vs failure criteria:** Must report **both** candidate-quality benefits **and** total verification overhead. Fails to support $H_1$ if solver overhead erases search savings, or if `UNKNOWN`/`TIMEOUT` rates dominate without net benefit.
- **Dependencies:** `DEC-001`, `OQ-001`/`OQ-012` (mapping proof scope), `OQ-013`, `OQ-014`, `OQ-018`, `OQ-019`, `OQ-021`, `OQ-023` (canonical search-budget parity unit & stopping criteria across `EXP-001..003`).

---

## 14.5 `EXP-004` — Cross-Domain Transfer (`DEPENDENCY-BLOCKED`)

- **Objective & intended research question:** Investigate whether knowledge or algorithmic structures learned in one problem domain (e.g., MVC) can improve discovery quality or efficiency in a distinct target domain.
- **CRITICAL DEPENDENCY:** **Blocked pending Phase 4 / Person 4 Section 12 — Cross-Domain Algorithm Transfer (`CDAT`)** and **`OQ-003`** (transfer-success criteria).
- **What IS defined now (non-invented):**
  - Provisional evaluation dimensions: target-domain feasibility (`MET-COR-001`), verified discovery rate per scope (`MET-DSC-003b`), target-domain baseline comparison (`MET-QUA-004a`/`004b`), and search efficiency vs cold-start target-domain discovery (`MET-DSC-004`).
  - Evidence required from Section 12 before finalizing `EXP-004`: formal `CDAT` representation, transfer operators, source/target domain pair definitions, mapping assumptions, and `OQ-003` falsifiable success criteria.
- **Explicitly NOT defined here:** Transfer operators, similarity metrics, target-domain datasets, hypotheses thresholds, or any claim that transfer has been demonstrated.
- **Status:** **`BLOCKED (Section 12 CDAT & OQ-003)`**.

---

## 14.6 `EXP-005` — Baseline Comparison

- **Objective & research question:** Objectively compare PROMETHEUS-discovered MVC candidates against the five established Section 8 baselines under identical inputs, environments, and resource budgets.
- **Hypotheses (`[PROPOSED]`):**
  - **$H_0$:** Selected PROMETHEUS-discovered feasible candidates do not achieve superior solution quality, runtime, or Pareto position relative to `BL-001..005` on matched MVC instances under equal resource budgets.
  - **$H_1$:** At least one verified/tested PROMETHEUS-discovered candidate achieves improved feasible solution quality (`MET-QUA-004a`/`004b`), runtime (`MET-PRF-001`), memory (`MET-PRF-002`), or non-dominated Pareto position (`§8.10`) without sacrificing feasibility.
- **Baselines (from Section 8 §8.4):**
  - `BL-001` Greedy maximum-degree selection *(heuristic; not guaranteed optimal)*.
  - `BL-002` Randomized greedy variants *(heuristic; repeated seeds required)*.
  - `BL-003` Local-search approaches *(heuristic; budget-dependent)*.
  - `BL-004` Exact integer programming *(proven optimum **only** when solver reports `OPTIMAL` status)*.
  - `BL-005` Exhaustive search *(small instances only; proven optimum upon complete enumeration)*.
- **Fairness & status rules:**
  - Invalid / `Rejected` candidates are **excluded** from performance/quality rankings (never ranked above feasible solutions).
  - Keep **feasible** solutions strictly separate from **proven-optimal** solutions (`ASM-011`).
  - `MET-COR-004` (optimality gap) and `MET-QUA-003` (approximation ratio) are computed **only** on instances with proven $|C^*|$; missing/inconclusive exact-solver outcomes yield `null / NOT_COMPUTABLE` (never fabricated or replaced by a heuristic incumbent).
  - Enforce identical `MOD-A-011` resource limits, timeout policies, measurement boundaries, and hardware (`OQ-014`).
- **Variables:**
  - *Independent:* Algorithm identity (PROMETHEUS candidate(s) vs `BL-001..005`).
  - *Dependent:* `MET-COR-001..004`, `MET-PRF-001`, `MET-PRF-002`, `MET-PRF-004`, `MET-PRF-005`, `MET-QUA-001..003`, `MET-QUA-004a`, `MET-QUA-004b`, `MET-REP-001..003`, Pareto front membership.
  - *Controlled:* Dataset splits (`held_out_test`), `ResourcePolicy`, `TimeoutPolicy`, hardware, measurement boundary, random seeds.
- **Dependencies:** `OQ-013`, `OQ-014`, `OQ-019`, `OQ-020`, `OQ-021`.

---

## 14.7 `EXP-006` — Ablation Study (`PARTIALLY DEPENDENCY-BLOCKED`)

- **Objective & intended research question:** Measure the individual and interactive contribution of each major PROMETHEUS mechanism to discovery quality, verification success, efficiency, and reliability via controlled removal or disabling.
- **CRITICAL DEPENDENCY:** **Full ablation design is blocked pending Phase 5 / Person 5 Section 13 (`DSM`/`SADC`)** and **`OQ-004`/`OQ-005`**.
- **What IS defined now (non-invented):**
  - Provisional evaluation dimensions: `MET-COR-001..003`, `MET-DSC-002`, `MET-DSC-003a`, `MET-DSC-003b`, `MET-DSC-004`, `MET-DSC-005`, `MET-QUA-001`, `MET-PRF-001`, `MET-REP-001..004`.
  - Architectural constraint: Components may **not** be blindly disabled if doing so breaks mandatory safety or integrity invariants (e.g., disabling `MOD-A-011` isolation or `MOD-A-012` repository boundary is prohibited).
  - Evidence required from Section 13 before finalizing `EXP-006`: formal `DSM` and `SADC` interfaces, disablement hooks, fallback behaviors, and dependency isolation guarantees.
- **Explicitly NOT defined here:** `DSM` retrieval mechanics, `SADC` adaptation rules, final ablation matrix rows, or component-removal outcomes.
- **Status:** **`PARTIALLY BLOCKED (Section 13 DSM/SADC, OQ-004, OQ-005)`**.

---

## 14.8 Cross-experiment comparison

- **Shared comparability conditions:** Experiments may only be compared directly when `dataset_ref` hash, `environment_ref` (`OQ-014`), `ResourcePolicy`, and measurement boundary match (`MET-REP-003 = true`). Cross-environment comparisons must be flagged as non-equivalent (`ASM-010`, `ASM-013`).
- **Common vs experiment-specific metrics:** Common anchors = `MET-COR-001..003`, `MET-PRF-001..002`, `MET-PRF-005`, `MET-QUA-001`, `MET-REP-001..004`. Experiment-specific = `MET-DSC-*`, `MET-QUA-004a/b`, Z3 outcomes (`EXP-003`), transfer metrics (TBD Section 12).
- **Missing data & infra failures:** `EXEC-INFRA-*` / `EVAL-INFRA-*` runs are excluded from candidate-fault numerators and reported explicitly in failure counts; missing optima yield `null / NOT_COMPUTABLE`.

---

## 14.9 Statistical analysis framework

Reuses Section 8 §8.6 directly. **`OQ-019` remains `OPEN`** — this section does **not** fix universal sample sizes, $\alpha$, specific hypothesis tests, correction methods, or effect-size cutoffs.

- Required workflow once `OQ-019` is resolved: distribution inspection → descriptive stats (mean ± SD **and** median + IQR) → confidence intervals → paired (matched `(instance_id, seed)`) vs unpaired comparisons → effect sizes + multiple-comparison correction → explicit outlier/timeout-censoring reporting (no silent drops) → missing-observation handling.
- **Timeout censoring vs ordinary missing data:** Timeout-censored observations are **not** equivalent to ordinary missing-at-random observations. A timeout is an observed execution-limit event whose underlying completion time is right-censored; the censoring mechanism and limit must be recorded, timeout observations must never be silently dropped, and their statistical treatment depends on the methodology selected under `OQ-019`. Infrastructure failures (`EXEC-INFRA-*`/`EVAL-INFRA-*`) remain strictly distinct from candidate execution timeouts (`EXEC-CTRL-WALL_TIMEOUT`/`EXEC-CTRL-CPU_TIMEOUT`).
- Random seeds must be pre-registered and separated for instance generation vs algorithm stochasticity.

---

## 14.10 Experimental data and evidence management

All experiment artifacts persist immutably via `MOD-A-012` → `MOD-R-001..005` (`IF-007`, `IF-008`, `IF-013`, `IF-016`, `IF-017`). No new repository interface is invented.

Mandatory identifiers linked per run: `experiment_id`, `experiment_version`, `run_id`, `candidate_genome_id`, `parent_genome_ids`, `dataset_ref` (ID/version/hash), `benchmark_id`, `instance_ref`, `config_hash`, `random_seed`, `environment_fingerprint`, `artifact_digest`, `input_digest`, `verification_evidence_ref` (`IF-013`), `evaluation_record_ref` (`IF-016`), `execution_id` (`IF-018/019 [PROPOSED]`), `provenance`, and `integrity_hash`.

---

## 14.11 Reproducibility and research integrity

Strictly distinguish four terms:
- **Repeatability:** Same team, same setup, same hardware/software/seeds produces consistent outputs (`MET-REP-001`).
- **Determinism:** Same program + same input + same seed yields identical algorithmic execution path/output (does not imply identical wall-clock timings).
- **Reproducibility:** Independent team uses archived artifacts, configs, datasets, and seeds to regenerate consistent findings.
- **Replicability:** Independent team collects new instances or re-implements the protocol and obtains consistent conclusions.

Cross-hardware/OS bitwise or timing reproducibility is **not** claimed (`ASM-010`, `ASM-013`).

---

## 14.12 Threats to experimental validity

| Threat ID | Class | Threat | Impact | Mitigation | Residual risk | Required evidence |
|---|---|---|---|---|---|---|
| `TV-001` | Internal | Unequal compute budgets | Biased winner | Pin identical `ResourcePolicy`/`TimeoutPolicy` incl. solver time | Scheduling jitter | Budget parity audit |
| `TV-002` | Internal | Baseline implementation bias | Inflated relative gains | Use standard pinned `BL-001..005`; disclose tie-breaking | Heuristic tuning gap | Baseline config & test log |
| `TV-003` | Internal | Infrastructure failures (`EXEC-INFRA-*`) | Corrupted metrics | Exclude from candidate faults; retry infra faults; log counts | Partial missing runs | Failure-class breakdown |
| `TV-004` | External | Dataset selection bias | Poor generalization | Diverse tiers (§8.3.1), multiple generators (`OQ-013`, `OQ-020`) | Public-suite skew | Frozen dataset manifest |
| `TV-005` | External | Benchmark leakage / overfitting | Optimistic scores | Strict `dev`/`validation`/`held_out_test` split isolation | Subtle hyperparam leak | Split hash & access log |
| `TV-006` | External | Hardware variability | Non-portable timings | Pinned env (`OQ-014`); restrict wall-clock comparisons | OS/cache micro-jitter | `environment_fingerprint` |
| `TV-007` | Construct | Verification limitations (`OQ-001`/`012`) | Overstated `Verified` | Tag every `Verified` claim with exact `verification_scope` | Mapping gap remains | Scope-tagged ledger |
| `TV-008` | Construct | Representation bloat in `EXP-002` | False improvement claim | Track SAG complexity separately from quality | Trade-off subjectivity | Complexity + quality tables |
| `TV-009` | Statistical | Random seed sensitivity | Unstable conclusions | Multi-seed pre-registered runs (`OQ-019`) | Tail-event variance | Per-seed raw records |
| `TV-010` | Statistical | Survivorship bias / selective reporting | Skewed aggregates | Pre-register runs; report failures, timeouts, null results | Publication bias | Complete immutable run log |
| `TV-011` | Statistical | Post-hoc metric / test selection | False positives | Freeze `MET-*` & test plan prior to execution (`OQ-019`) | Exploratory drift | Pre-registration timestamp |

---

## 14.13 Acceptance criteria and reporting

Every experiment report must record **three orthogonal required classification fields** simultaneously (never collapsed into a single mutually exclusive label):

| Field | Allowed values | Meaning / criteria |
|---|---|---|
| **`execution_outcome`** | `EXPERIMENT_COMPLETED` \| `INFRASTRUCTURE_INVALIDATED` | Whether the protocol ran to completion (`EXPERIMENT_COMPLETED`) or systemic `EXEC-INFRA-*`/`EVAL-INFRA-*` failure prevented valid execution (`INFRASTRUCTURE_INVALIDATED`) |
| **`evidence_status`** | `INTERPRETABLE_EVIDENCE` \| `INCONCLUSIVE` | Whether collected valid observations meet pre-registered quality/completeness conditions for analysis (`INTERPRETABLE_EVIDENCE`) or suffer from underpowering, heavy censoring, or unresolved ambiguity (`INCONCLUSIVE`) |
| **`hypothesis_verdict`** | `HYPOTHESIS_SUPPORTED` \| `HYPOTHESIS_NOT_SUPPORTED` \| `INCONCLUSIVE` \| `NOT_EVALUATED` | Scientific conclusion: `HYPOTHESIS_SUPPORTED` (satisfies pre-registered $H_1$ criteria); `HYPOTHESIS_NOT_SUPPORTED` (fails to reject $H_0$ — **not** proof that $H_0$ is true); `INCONCLUSIVE` (evidence does not resolve $H_0$ vs $H_1$); `NOT_EVALUATED` (verdict cannot legitimately be assigned, e.g., infra-invalidated or blocked) |

**Valid vs prohibited combinations:**
- **Valid example:** `EXPERIMENT_COMPLETED` + `INTERPRETABLE_EVIDENCE` + `HYPOTHESIS_SUPPORTED` (or `HYPOTHESIS_NOT_SUPPORTED`).
- **Valid example:** `EXPERIMENT_COMPLETED` + `INCONCLUSIVE` + `INCONCLUSIVE` (or `NOT_EVALUATED`).
- **Valid example:** `INFRASTRUCTURE_INVALIDATED` + `INCONCLUSIVE` + `NOT_EVALUATED`.
- **Prohibited:** `INFRASTRUCTURE_INVALIDATED` + `HYPOTHESIS_SUPPORTED` (unless a separately justified valid evidence set is archived and audited).
- **Prohibited:** `INCONCLUSIVE` evidence + `HYPOTHESIS_SUPPORTED` (inconclusive evidence cannot confirm $H_1$).
- **Prohibited:** Interpreting `HYPOTHESIS_NOT_SUPPORTED` (failure to reject $H_0$) as proof that $H_0$ is true.

**Required report sections:** Objective, Methodology, Dataset (version/hash/split), Environment, Baselines, Metrics, Classification (`execution_outcome`, `evidence_status`, `hypothesis_verdict`), Results (incl. raw/censored/infra counts), Statistical analysis, Limitations, Threats to validity, Reproducibility evidence, Conclusion.

---

## 14.14 Open questions and assumptions

**Existing open questions retained (`OPEN` — NOT closed):** `OQ-003` (CDAT criteria), `OQ-004`/`OQ-005` (DSM/SADC), `OQ-013` (MVP dataset), `OQ-014` (hardware env), `OQ-019` (statistical methodology), `OQ-020` (difficulty tiers & adversarial generators), `OQ-021` (resource defaults).  
**New open question introduced (logged in Section 18):** `OQ-023` — Search-budget parity unit & stopping criteria across `EXP-001`, `EXP-002`, and `EXP-003` (wall-clock vs evaluation count vs CPU-ms, including solver overhead accounting).  
**New assumption introduced (logged in Section 18):** `ASM-014` — Pre-registered experiment configs, splits, and seed lists are frozen prior to execution and immutable in `MOD-R-001`.

---

## 14.15 Traceability matrix

| Experiment | Research Q / Contrib | Key `MET-*` metrics | Modules | Interfaces | Blocking / key OQs & ASMs |
|---|---|---|---|---|---|
| `EXP-001` | Autonomous discovery (`RC-001`) | `MET-COR-001..003`, `MET-DSC-001`, `003a`, `003b`, `004`, `MET-QUA-001`, `MET-REP-001` | `MOD-A-001`, `005`, `006`, `009`, `010`, `011`, `012` | `IF-002`, `004`, `006`, `011..017`, `018..020 [PROP]` | `OQ-010`, `011`, `013`, `014`, `019`, `020`, `023`, `ASM-014` |
| `EXP-002` | Structural evolution (`RC-001`, `RC-002`) | `MET-DSC-002`, `005`, `MET-COR-001..002`, `MET-QUA-001`, `004a`, `004b`, `MET-PRF-001..002` | `MOD-A-002`, `004`, `007`, `009`, `010`, `011`, `012` | `IF-004`, `005`, `012`, `015..017`, `018..020 [PROP]` | `OQ-013`, `014`, `019`, `020`, `023`, `ASM-014` |
| `EXP-003` | Proof-guided search (`RC-002`) | `MET-COR-001..003`, `MET-DSC-002`, `003a`, `003b`, `004`, `MET-PRF-005` + Z3 outcomes | `MOD-A-007`, `008`, `009`, `010`, `011`, `012` | `EXT-001`, `IF-011..017`, `018..020 [PROP]` | `DEC-001`, `OQ-001`, `012`, `013`, `014`, `018`, `019`, `021`, `023` |
| `EXP-004` | Cross-domain transfer (`RC-003`) | Provisional only (TBD Sec 12) | TBD Phase 4 / Sec 12 | TBD Sec 12 | **Blocked:** Sec 12 (`CDAT`), `OQ-003` |
| `EXP-005` | Baseline comparison | `MET-COR-001..004`, `MET-PRF-001..002`, `004..005`, `MET-QUA-001..003`, `004a`, `004b`, `MET-REP-001..003` | `MOD-A-009`, `010`, `011`, `012` | `EXT-003`, `IF-012`, `015..017`, `018..020 [PROP]` | `OQ-013`, `014`, `019`, `020`, `021`, `ASM-010`, `011` |
| `EXP-006` | Ablation study (`RC-001..005`) | Provisional only (TBD Sec 13) | TBD Phase 5 / Sec 13 | TBD Sec 13 | **Blocked:** Sec 13 (`DSM`/`SADC`), `OQ-004`, `005` |
