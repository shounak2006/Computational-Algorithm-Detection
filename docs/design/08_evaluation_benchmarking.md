# Section 8 — Evaluation and Benchmarking Design

**Section owner:** Phase 3 (Person 3)  
**Module owned:** `MOD-A-010` — Evaluation (`SYS-A-06`)  
**Status:** Phase 3 design draft — awaiting review  
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`  
**CODE-ADJACENT: CONTRACT ONLY** for all interface and schema definitions. No runnable code, fabricated datasets, or fabricated benchmark results are included in this document.

---

## 8.0 Evaluation and benchmarking scope

[REQUIREMENT] This section specifies the objective evaluation, benchmarking, baseline comparison, metric catalogue, statistical methodology, execution protocol, validity controls, result model, comparison/ranking rules, failure handling, and interface contracts for PROMETHEUS `SYS-A-06` (`MOD-A-010`).

### 8.0.1 Purpose and responsibilities

`MOD-A-010` measures algorithmic **correctness summaries**, **solution quality**, **computational performance**, **discovery efficiency**, and **reproducibility** under controlled, comparable conditions—without collapsing correctness and efficiency into a single unexplained score (Section 4.5, Section 17.6).

### 8.0.2 Evaluation boundaries and module relationships

| Related component | Relationship with `MOD-A-010` | Boundary rule |
|---|---|---|
| `MOD-A-009` (Verification) | Supplies verification state, scope, obligation summary, and evidence refs via `IF-012` (read from `MOD-R-001`) | `MOD-A-010` **consumes** verification status; it does **not** assign or mutate `Verified`/`Tested`/`Unverified`/`Rejected` |
| `MOD-A-011` (Execution Sandbox) | Executes candidates and baselines under resource limits (`EXT-002`) | `MOD-A-010` **orchestrates** benchmark dispatch (contract **TBD Section 9**); it does **not** implement container/OS isolation |
| `MOD-A-007` / `MOD-A-008` (Evolution / PCSM) | Read evaluation records via `MOD-R-001` (`IF-017`) for evolutionary selection and fitness context; supply lineage & search counts | `MOD-A-010` does **not** apply mutations or evaluate PCSM constraints |
| `MOD-A-012` / `MOD-R-001..005` (Repository) | Sole persistence/read boundary for evaluation configs, datasets (`EXT-003`), verification reads (`IF-012`), and immutable evaluation records (`IF-016`) | No direct System A → System B communication; `MOD-B-006` reads results solely through `MOD-R-001` |

### 8.0.3 Explicit exclusions

- Does **not** perform formal verification, Z3 obligation discharge, or state transitions (`MOD-A-009`).
- Does **not** define container/sandbox security controls or threat models (`MOD-A-011`, Section 9).
- Does **not** finalize all six experiment procedures (Section 14) or the full observability/logging architecture (Section 15).
- Does **not** fabricate datasets, sample sizes, hardware specs, or benchmark measurements (`OQ-013`, `OQ-014`).

---

## 8.1 Evaluation architecture

```mermaid
flowchart TB
    subgraph UP["Inputs via Repository / Orchestration"]
        REQ["EvaluationRequest (IF-015)"]
        R001_IN[("MOD-R-001<br/>ProblemSpec (IF-002), SAG (IF-004),<br/>VerificationResult (IF-012)")]
        EXT3["EXT-003<br/>Benchmark Datasets"]
    end

    subgraph E["SYS-A-06 / MOD-A-010 — Evaluation & Benchmarking"]
        EO["Evaluation Orchestrator<br/>(lifecycle & fairness control)"]
        CV["Config Validator<br/>(budgets, seeds, schema)"]
        DIM["Dataset & Instance Manager<br/>(splits, hashes, validation)"]
        BM["Baseline Manager<br/>(baseline specs & parity checks)"]
        CE["Candidate Evaluation Coordinator<br/>(dispatch & result collection)"]
        MC["Metric Computation Engine<br/>(correctness, perf, quality, discovery)"]
        SA["Statistical Analysis Engine<br/>(aggregation, CIs, effect size, tests)"]
        RV["Result Validator & Ranker<br/>(eligibility, Pareto dominance)"]
        ERB["Evaluation Record Builder<br/>(immutable bundle + integrity hash)"]
    end

    subgraph DOWN["Execution & Persistence"]
        A011["MOD-A-011<br/>Execution Sandbox (TBD Section 9)"]
        A012["MOD-A-012<br/>System A Repository Adapter"]
        R001_OUT[("MOD-R-001<br/>Shared Repository (append-only)")]
    end

    REQ --> EO
    R001_IN --> EO
    EXT3 --> DIM
    EO --> CV
    EO --> DIM
    EO --> BM
    EO --> CE
    BM --> CE
    DIM --> CE
    CE -->|execution dispatch — TBD Section 9| A011
    A011 -->|raw stdout/stderr, timing, memory, exit| CE
    CE --> MC
    MC --> SA
    SA --> RV
    RV --> ERB
    ERB -->|IF-016 via IF-007| A012
    A012 --> R001_OUT
```

---

## 8.2 Evaluation lifecycle

[PROPOSED] Evaluation proceeds through 12 sequential stages. Program execution is strictly delegated to `MOD-A-011`; `MOD-A-010` handles orchestration, measurement aggregation, analysis, and immutable persistence.

| # | Stage | Preconditions | Postconditions | Failure handling |
|---|---|---|---|---|
| 1 | **Evaluation request** | Authorized caller submits `EvaluationRequest` (`IF-015`) | Request logged with `evaluation_id` | Reject malformed/unauthorized request; no records mutated |
| 2 | **Candidate & lineage resolution** | Candidate `genome_id` exists in `MOD-R-001` | SAG (`IF-004`), parent lineage, and `VerificationResult` (`IF-012`) resolved | Abort with `EVAL-CFG-MISSING_REF` if lineage or verification record missing |
| 3 | **Configuration validation** | Budget, timeout, repetition count, seeds, and metric list declared | Config frozen and hashed | Reject invalid/unbounded config (`EVAL-CFG-INVALID`) |
| 4 | **Dataset selection** | Dataset ID/version/hash exists and passes `EXT-003` integrity check | Frozen instance manifest selected; split recorded | Abort with `EVAL-DATA-CORRUPT` or `EVAL-DATA-MISSING` |
| 5 | **Baseline preparation** | Configured baseline specs match MVC input/output schema and budget | Baseline execution queue prepared under identical limits | Flag missing baseline (`EVAL-CFG-BASELINE`); proceed only if policy allows partial run |
| 6 | **Execution request (delegated)** | Candidate/baseline `ExecutableReference` exists; `MOD-A-011` ready | Sandboxed run dispatched (**contract TBD Section 9**) | On infra failure, record `EVAL-INFRA-*` (never reject candidate) |
| 7 | **Result collection** | Execution finished, timed out, or failed | Raw exit status, output, wall-clock time, peak memory captured | Distinguish `EVAL-EXEC-TIMEOUT`, `EVAL-EXEC-OOM`, `EVAL-INFRA-*` |
| 8 | **Metric computation** | Raw outputs and (where applicable) verification/oracle outputs available | Metrics computed per §8.5; unknown optimum leaves `optimality_gap = null` | Mark single metric `NOT_COMPUTABLE` (`EVAL-MEAS-*`); do not fabricate value |
| 9 | **Statistical analysis** | Sufficient valid repeated trials collected for configured summary | Mean, median, SD, CI, distribution summary, tests (when assumptions hold) computed | If assumptions/sample size fail, mark test `INAPPLICABLE` (`EVAL-STAT-*`) |
| 10 | **Comparison & interpretation** | Eligibility filtering and verification-state tags attached | Separate rankings for feasible vs proven-optimal candidates; Pareto front computed | Never rank invalid/rejected candidates above valid ones; flag ties explicitly |
| 11 | **Evaluation record creation** | All computed artifacts, env snapshot, seeds, and failure logs assembled | Immutable `EvaluationRecord` (§8.9) generated with `integrity_hash` | Reject record assembly if mandatory provenance fields are missing |
| 12 | **Immutable repository persistence** | `MOD-R-005` schema/integrity validation passes | Appended immutably via `MOD-A-012` (`IF-016` → `IF-007`) | Reject write on duplicate ID/conflict (`OQ-009`); never overwrite existing record |

---

## 8.3 Benchmark design

[REQUIREMENT] No fabricated datasets are introduced here. Every dataset source not yet verified in the repository is marked `[OPEN QUESTION: OQ-013]`. MVP focus remains strictly Minimum Vertex Cover (Section 0.3, Section 17).

### 8.3.1 Benchmark instance categories

| Category | Size / structure intent | Candidate / public source | What it measures | Limitations | MVP availability |
|---|---|---|---|---|---|
| **Small instances** | Tractable for exact solvers / Z3 `Optimize` | Synthetic graphs & small curated fixtures `[OPEN QUESTION: OQ-013]` | Exact feasibility, true optimality gap, edge-case handling | Does not capture asymptotic scaling | Proposed MVP |
| **Medium instances** | Beyond trivial exhaustive enumeration; moderate graph density | DIMACS-style / standard graph benchmarks `[OPEN QUESTION: OQ-013]` | Runtime scaling, memory growth, heuristic quality vs best-known/IP | Exact optimum may time out | Proposed MVP |
| **Large instances** | High $\|V\|, \|E\|$ scalability stress tests | SNAP / large public networks `[OPEN QUESTION: OQ-013]` | Memory limits, timeout frequency, scalability curves | Exact optimality generally unavailable | Post-MVP (`OQ-013`) |
| **Structured instances** | Known graph families (e.g., bipartite, trees, cycles, cliques, $k$-regular) | Parametric deterministic generators with recorded seed `[PROPOSED]` | Structural sensitivity, special-case optimality (e.g., König's theorem class) | Not representative of arbitrary real-world graphs | Proposed MVP |
| **Randomized instances** | Erdős–Rényi $G(n,p)$, Barabási–Albert $BA(n,m)$, Watts–Strogatz `[PROPOSED]` | Seeded generators with recorded parameters & generator version `[PROPOSED]` | Average-case quality, variance across seeds | Sensitive to generator parameters | Proposed MVP |
| **Adversarial / difficult instances** | Graphs known to expose greedy failures (e.g., worst-case degree-tie/star-gadget families) | Literature-derived or constructed families `[OPEN QUESTION: OQ-013, OQ-020]` | Worst-case approximation gap, robustness, regression detection | Hand-crafted bias if overused | Proposed MVP (subset) |
| **Cross-domain instances** | Non-MVC problem instances (e.g., scheduling, network optimization) | `[OPEN QUESTION: OQ-003, OQ-013]` | `EXP-004` transfer evaluation | Out of MVP scope; depends on Phase 4 Section 12 (`CDAT`) | Post-MVP |

### 8.3.2 Instance representation and validation

Every benchmark instance must record: `instance_id`, `dataset_id`, `dataset_version`, `content_hash`, `category`, `split` (`dev` / `validation` / `held_out_test`), `vertex_count` $|V|$, `edge_count` $|E|$, `generator_spec` (if synthetic: algorithm + version + parameters + seed), `known_optimum` (nullable integer + certificate ref if proven), and `best_known_solution` (nullable integer + source ref).

---

## 8.4 Baseline algorithms

[REQUIREMENT] No baseline implementation is assumed executed or pre-built. All baselines are evaluated under identical input instances, output contracts, and resource budgets (Section 8.8). Heuristic baselines are **never** guaranteed optimal.

| Baseline ID | Category | Purpose | Expected behavior | Input / Output | Correctness expectation | Computational limitations | Instance applicability |
|---|---|---|---|---|---|---|---|
| `BL-001` | **Greedy maximum-degree selection** | Deterministic polynomial-time MVC reference | Iteratively select vertex of maximum remaining degree until all edges covered | $G=(V,E) \to C \subseteq V$ | Always feasible when correctly implemented; **not** guaranteed optimal (can yield non-optimal cover) | Polynomial time; tie-breaking policy must be pinned for determinism | Small, Medium, Large |
| `BL-002` | **Randomized greedy variants** | Stochastic heuristic reference capturing variance | Selects vertices via randomized/probabilistic degree or edge-selection rules under pinned seed | $G=(V,E)$, `seed` $\to C \subseteq V$ | Feasible when correctly implemented; **not** guaranteed optimal | Requires repeated trials across seeds for variance estimates | Small, Medium, Large |
| `BL-003` | **Local-search approaches** | Iterative-improvement heuristic reference | Starts from feasible cover and applies local add/remove/swap moves within budget | $G=(V,E)$, `seed`, `budget` $\to C \subseteq V$ | Feasible if invariant-preserving; **not** guaranteed globally optimal (local optima) | Runtime depends on step budget and neighborhood size | Small, Medium, Large |
| `BL-004` | **Exact integer programming (IP)** | Exact optimality oracle & strong baseline | Formulates $\min \sum_{v\in V} x_v$ s.t. $x_u + x_v \ge 1, x_v \in \{0,1\}$ | $G=(V,E)$, `budget` $\to C^* \subseteq V$ + solver status | Optimal **only** when solver proves optimality within budget (status = `OPTIMAL`); incumbent alone is only *best-known* | NP-hard; exponential worst-case runtime/memory | Small, tractable Medium |
| `BL-005` | **Exhaustive search** | Independent ground-truth oracle on tiny instances | Enumerates candidate subsets/branch-and-bound to find provable minimum $|C^*|$ | $G=(V,E)$, `budget` $\to C^* \subseteq V$ | Proven optimal upon complete enumeration | Strictly exponential $O(2^{|V|})$; infeasible beyond small $|V|$ | Small only |

---

## 8.5 Evaluation metrics

[REQUIREMENT] Correctness, quality, performance, discovery efficiency, and reproducibility metrics are **never** collapsed into one unexplained composite score.

**Global ratio-metric policy (`N_denom = 0`):** For every ratio metric (`MET-COR-001..003`, `MET-PRF-005`, `MET-QUA-002`, `MET-QUA-003`, `MET-QUA-004b`, `MET-DSC-002`, `MET-DSC-003a`, `MET-DSC-003b`, `MET-REP-001`, `MET-REP-004`), if the denominator equals `0`, the metric **must** return `value = null` and `status = NOT_COMPUTABLE` (never `0/0`, `NaN`, or `Infinity`).

**Definition of `N_valid_runs`:** The count of runs that completed and returned a candidate output (including valid feasible outputs and invalid/infeasible candidate outputs `EVAL-CAND-*`). It **excludes** infrastructure failures (`EVAL-INFRA-*`) and non-output execution aborts (`EVAL-EXEC-*`, such as timeout, OOM, or process crash — tracked separately via `MET-PRF-005` and failure counts). Thus, when `N_valid_runs > 0`, `MET-COR-001 + MET-COR-002 = 1.0`.

### 8.5.1 Correctness metrics

| Metric ID | Metric | Formula / definition | Unit | Required inputs | Interpretation / direction | Limitations |
|---|---|---|---|---|---|---|
| `MET-COR-001` | Feasibility rate | $N_{\text{feasible}} / N_{\text{valid\_runs}}$ (excludes `EVAL-INFRA-*` and `EVAL-EXEC-*`; `null` if $N_{\text{valid\_runs}}=0$) | ratio $[0,1]$ | Feasibility checker results (`OBL-FEA-001`) | **Higher is better** | Says nothing about optimality |
| `MET-COR-002` | Invalid solution rate | $N_{\text{invalid}} / N_{\text{valid\_runs}}$ (excludes `EVAL-INFRA-*` and `EVAL-EXEC-*`; `null` if $N_{\text{valid\_runs}}=0$) | ratio $[0,1]$ | Candidate output/feasibility outcomes (`EVAL-CAND-*`) | **Lower is better** | Sensitive to instance distribution; infra failures never counted as invalid |
| `MET-COR-003` | Verification success rate | $N_{\text{Verified (scope } s\text{)}} / N_{\text{evaluated}}$ (reported **per scope** $s$; `null` if $N_{\text{evaluated}}=0$) | ratio $[0,1]$ | `IF-012` verification states & scope tags | **Higher is better** | Must state scope (`SAG`/`INSTANCE`/etc.); never mix scopes |
| `MET-COR-004` | Optimality gap | $(|C| - |C^*|) / |C^*|$ (defined **only** when $|C^*| > 0$ is **proven** optimal; for $|C^*|=0$, report absolute difference $|C|$ separately) | ratio $\ge 0$ | Candidate $C$, proven optimum $C^*$ (`ASM-011`) | **Lower is better** (0 = optimal for $G$) | **`null` / `NOT_COMPUTABLE` if true $|C^*|$ is unknown** |

### 8.5.2 Performance metrics

| Metric ID | Metric | Formula / definition | Unit | Required inputs | Interpretation / direction | Limitations |
|---|---|---|---|---|---|---|
| `MET-PRF-001` | Wall-clock runtime | $t_{\text{end}} - t_{\text{start}}$ within pinned measurement boundary (§8.7) | ms (or s) | Sandbox monotonic clock | **Lower is better** | Hardware/OS/noise-dependent (`OQ-014`, `ASM-010`) |
| `MET-PRF-002` | Peak memory consumption | Maximum resident memory (RSS) during execution window | MB | Sandbox resource monitor | **Lower is better** | Platform/allocator-dependent |
| `MET-PRF-003` | Search / solver iterations | Count of internal loop/search/branch steps (when instrumented) | count | Candidate/baseline instrumentation | Context-dependent (generally lower for same quality) | Not directly comparable across different algorithms |
| `MET-PRF-004` | Resource consumption | CPU-time (user+sys) and total allocated budget fraction | CPU-ms / ratio | Sandbox accounting | **Lower is better** | Affected by sandbox overhead |
| `MET-PRF-005` | Timeout frequency | $N_{\text{timeout}} / N_{\text{attempted\_runs}}$ (excludes `EVAL-INFRA-*`; `null` if $N_{\text{attempted\_runs}}=0$) | ratio $[0,1]$ | Timeout outcomes (`EVAL-EXEC-*`) | **Lower is better** | Depends on configured timeout budget |

### 8.5.3 Solution quality metrics

| Metric ID | Metric | Formula / definition | Unit | Required inputs | Interpretation / direction | Limitations |
|---|---|---|---|---|---|---|
| `MET-QUA-001` | Solution size | $|C|$ for feasible cover $C \subseteq V$ | vertex count | Validated feasible output $C$ | **Lower is better** | Undefined/excluded for infeasible outputs |
| `MET-QUA-002` | Relative solution quality | $|C_{\text{cand}}| / |C_{\text{ref}}|$ where $C_{\text{ref}}$ is best-known feasible cover (**requires $|C_{\text{ref}}| > 0$**; if $|C_{\text{ref}}|=0$, return `null` / `NOT_COMPUTABLE` and optionally report absolute difference $|C_{\text{cand}}|$) | ratio | Feasible candidate $C_{\text{cand}}$, feasible reference $C_{\text{ref}}$ | **Lower is better** (`< 1`: strictly better; `= 1`: equal; `> 1`: worse) | Reference may be non-optimal; **not** optimality gap |
| `MET-QUA-003` | Approximation ratio | $\max_{G \in \mathcal{I}} (|C(G)| / |C^*(G)|)$ over instances with **proven** $|C^*| > 0$ (`null` if no such instance in $\mathcal{I}$) | ratio $\ge 1$ | Feasible $C(G)$ and proven $C^*(G)$ | **Lower is better** (1 = exact on $\mathcal{I}$) | Empirical max on finite $\mathcal{I}$, **not** worst-case theorem proof |
| `MET-QUA-004a` | Absolute improvement over baseline | $|C_{\text{base}}| - |C_{\text{cand}}|$ | vertices | Matched feasible outputs on same instance $G$ | **Higher is better** (`> 0`: better; `= 0`: tie; `< 0`: worse) | Sensitive to baseline strength and tie-breaking |
| `MET-QUA-004b` | Relative improvement over baseline | $(|C_{\text{base}}| - |C_{\text{cand}}|) / |C_{\text{base}}|$ (**requires $|C_{\text{base}}| > 0$**; else `null` / `NOT_COMPUTABLE`) | ratio | Matched feasible outputs on same instance $G$ | **Higher is better** (`> 0`: better; `= 0`: tie; `< 0`: worse) | Sensitive to baseline strength and small $|C_{\text{base}}|$ |

### 8.5.4 Discovery efficiency metrics

| Metric ID | Metric | Formula / definition | Unit | Required inputs | Interpretation / direction | Limitations |
|---|---|---|---|---|---|---|
| `MET-DSC-001` | Candidate generation count | Total SAG candidates produced by `MOD-A-006`/`MOD-A-007` | count | Lineage/search logs | Context-dependent (budget metric) | Quantity ≠ quality |
| `MET-DSC-002` | Candidate survival rate | $N_{\text{accepted after PCSM & Gate 1}} / N_{\text{proposed}}$ (`null` if $N_{\text{proposed}}=0$) | ratio $[0,1]$ | `MOD-A-008` / `MOD-A-009` counts | Context-dependent (too low wastes budget; too high may reflect weak checks) | Depends on mutation operator mix |
| `MET-DSC-003a` | Tested discovery rate | $N_{\text{Tested}} / N_{\text{generated}}$ (`null` if $N_{\text{generated}}=0$) | ratio $[0,1]$ | `IF-012` state counts (`Tested` only) | **Higher is better** | Empirical test pass only; **never** merged with `Verified` |
| `MET-DSC-003b` | Verified discovery rate | $N_{\text{Verified (scope } s\text{)}} / N_{\text{generated}}$ reported **per scope** $s$ (`null` if $N_{\text{generated}}=0$) | ratio $[0,1]$ | `IF-012` state counts (`Verified` + scope $s$) | **Higher is better** | Never merged with `Tested` or across scopes |
| `MET-DSC-004` | Search efficiency | Best feasible quality delta per unit search budget (evaluations or CPU-s) | quality / budget unit | Evaluation history + budget log | **Higher is better** | Sensitive to budget definition |
| `MET-DSC-005` | Generational improvement | $\Delta \text{best\_feasible\_size}(g) = \text{best}(g-1) - \text{best}(g)$ | vertices/gen | Per-generation `EvaluationRecord`s | **Higher is better** (non-negative for elitist search) | Instance-dependent; plateaus expected near optima |

### 8.5.5 Reproducibility metrics

| Metric ID | Metric | Definition | Unit | Required inputs | Interpretation / direction | Limitations |
|---|---|---|---|---|---|---|
| `MET-REP-001` | Repeatability | Fraction of repeated deterministic runs yielding identical output $C$ (`null` if $N_{\text{valid\_runs}}=0$) | ratio $[0,1]$ | Repeated runs with same seed/env | **Higher is better** (1.0 for deterministic algorithms) | Stochastic runs vary unless seed pinned |
| `MET-REP-002` | Variance across runs | Sample variance / IQR across repeated trials | $\text{unit}^2$ / unit | Repeated measurements | **Lower is better** | Requires $n \ge 2$ valid trials |
| `MET-REP-003` | Configuration consistency | Canonical boolean check that env, seed, and dataset hashes match across compared runs | `bool` | `EvaluationRecord` metadata | **`true` required** for fair comparison | Detects drift, not hardware micro-jitter |
| `MET-REP-004` | Evidence completeness | Fraction of mandatory provenance/metadata fields populated (`null` if total required fields $=0$) | ratio $[0,1]$ | Schema validation (`MOD-R-005`) | **1.0 required** for publishable runs | Structural check only |

### 8.5.6 Solution status distinctions

Every solution measurement must carry exactly one label (never conflated):
- **Proven optimal solution** — feasible **and** backed by an exact certificate (`BL-004`/`BL-005` status `OPTIMAL` or Z3 `UNSAT` refutation certificate, `ASM-009`).
- **Best-known solution** — best feasible cover observed across evaluated runs/baselines/literature without optimality proof.
- **Feasible solution** — satisfies `OBL-FEA-001` with no optimality claim.
- **Unverified candidate** — lacks sufficient verification evidence; excluded from valid quality rankings.

---

## 8.6 Statistical evaluation

[PROPOSED] Specific sample sizes, significance thresholds ($\alpha$), and test selections are intentionally **not** hardcoded or fabricated (`[OPEN QUESTION: OQ-019]`).

- **Repeated experiments & random seeds:** Stochastic algorithms and randomized generators must run across multiple independent, pre-registered, pinned seeds; deterministic algorithms run repeated timing trials to characterize runtime noise.
- **Central tendency & dispersion:** Report **both** mean ± standard deviation **and** median + interquartile range (IQR), since runtime and graph-optimization metrics are frequently skewed.
- **Confidence intervals:** Report bootstrap or parametric CIs alongside point estimates when trial counts support valid interval estimation.
- **Distribution & outlier treatment:** Inspect raw distributions for skewness, multimodality, and timeouts. **Never silently drop outliers**; report censoring (e.g., timeouts) explicitly and analyze with/without outliers only as labeled sensitivity checks.
- **Paired vs unpaired comparisons:**
  - Use **paired** comparisons (e.g., matched by identical `(instance_id, seed)`) when comparing two algorithms on the exact same benchmark suite.
  - Use **unpaired** comparisons only when samples are structurally independent.
- **Statistical significance & effect size:** Report effect size (e.g., Cliff's delta, Cohen's $d$, or median paired difference) alongside any $p$-value, with multiple-comparison correction when testing multiple baselines/metrics (`[OPEN QUESTION: OQ-019]`).
- **When statistical tests are inappropriate:** Single runs ($n = 1$), deterministic outputs with zero variance, heavily censored runs where most trials timed out, non-independent samples treated as i.i.d., or comparisons conducted under unequal budgets/environments.

---

## 8.7 Benchmark execution protocol

[REQUIREMENT] Actual execution isolation, syscalls, container limits, and security threat modeling belong to `MOD-A-011` (Section 9). Docker/container isolation is **not** assumed to provide complete security.

Every benchmark run must pin and record:
1. **Hardware environment** (`OQ-014`): CPU model/cores, RAM, storage, architecture.
2. **Software environment:** OS/kernel, Python/runtime version, container image digest (if used).
3. **Dependency versions:** Lockfile/package versions including solver version (e.g., Z3 per `DEC-001`).
4. **Resource limits:** CPU cap, memory limit, wall-clock timeout per run, disk/process caps (enforced by `MOD-A-011`).
5. **Timeout policy:** Hard cutoff; record `EVAL-EXEC-TIMEOUT` (not silently dropped; **never** auto-rejects candidate as mathematically invalid — aligns with `OQ-018`).
6. **Warm-up policy:** Pre-registered warm-up run count excluded from timing aggregates to reduce cold-start cache bias `[PROPOSED]`.
7. **Random seed policy:** Fixed, pre-registered seed list recorded before execution; separate seeds for generation vs algorithm stochasticity.
8. **Repetition policy:** Pre-registered repeat count per `(algorithm, instance, seed)` tuple (`OQ-019`).
9. **Measurement boundaries:** Clearly state whether input parsing/graph loading is excluded or included in `MET-PRF-001` (must be identical across candidate and baselines).
10. **Failure handling:** Classify per §8.11; preserve failed raw logs for audit.

---

## 8.8 Evaluation validity and fairness

| Threat to validity | Description | Mitigation strategy |
|---|---|---|
| **Baseline fairness** | Weak or poorly tuned baselines inflate relative gains | Use pinned standard baselines (`BL-001..005`), document hyperparameters, disclose tie-breaking |
| **Resource budget parity** | Candidate receives more CPU/memory/time than baseline | Enforce identical `MOD-A-011` caps and timeout policies across candidate and baseline |
| **Input parity** | Different preprocessing, graph encodings, or instance subsets | Freeze `dataset_hash` and `instance_manifest`; identical input parsing boundary |
| **Dataset leakage** | Tuning/evolution sees `held_out_test` instances | Strictly separate `dev`, `validation`, and `held_out_test` splits in `MOD-R-001` |
| **Selection bias** | Cherry-picking favorable instances or dropping timeouts | Pre-register instance manifest; report all instances including timeouts/failures |
| **Measurement bias** | Cold-start caches, background CPU contention | Warm-up policy, isolated execution window, pinned hardware (`OQ-014`) |
| **Hardware variability** | Comparing timings from different machines | Tag every record with `environment_ref`; restrict wall-clock comparisons to matching environments (`ASM-010`) |
| **Implementation bias** | Comparing interpreted candidate against compiled oracle (or vice versa) | Document implementation language/runtime per algorithm; report separately |
| **Benchmark overfitting** | Candidate exploits narrow synthetic generator artifact | Include diverse categories (§8.3.1), multiple generators, and adversarial instances |
| **Statistical limitations** | Underpowered sample size or inappropriate parametric assumptions | Pre-register methodology (`OQ-019`); report distributions, effect sizes, and caveats |

---

## 8.9 Evaluation result model

`CODE-ADJACENT: CONTRACT ONLY`

[REQUIREMENT] Evaluation records are **immutable and append-only** inside `MOD-R-001` (Section 3.3), compatible with `VerificationEvidenceBundle` (§7.10).

| Field | Type / structure | Required | Description |
|---|---|---|---|
| `schema_id` | `str` | Yes | Schema identifier for evaluation records |
| `schema_version` | `str` `[OPEN QUESTION: OQ-015]` | Yes | Semantic version of schema |
| `evaluation_id` | `str` | Yes | Unique immutable evaluation identifier |
| `experiment_id` | `Optional[str]` | Conditional | Link to `EXP-001..006` when part of an experiment |
| `candidate_genome_id` | `str` | Yes | Evaluated candidate SAG `genome_id` |
| `parent_genome_ids` | `list[str]` | Yes | Parent lineage refs (empty for initial synthesis) |
| `sag_ref` | `ArtifactRef` | Yes | Immutable SAG reference (`IF-004`) |
| `verification_evidence_ref` | `ArtifactRef` | Yes | Reference to `VerificationEvidenceBundle` (`IF-012`/`IF-013`) |
| `verification_state` | `StateEnum` | Yes | Exact state `{Verified, Tested, Unverified, Rejected}` |
| `verification_scope` | `ScopeEnum` | Yes | Scope tag from §7.3.2 |
| `benchmark_id` | `str` | Yes | Benchmark suite identifier |
| `dataset_ref` | `ArtifactRef` | Yes | Dataset version and content hash |
| `instance_refs` | `list[ArtifactRef]` | Yes | Exact instances evaluated |
| `baseline_refs` | `list[ArtifactRef]` | Conditional | Baseline specs evaluated under same config |
| `config` | `EvaluationConfig` | Yes | Pinned budgets, timeouts, warm-ups, metrics, seeds |
| `environment_ref` | `ArtifactRef` | Yes | Hardware, OS, runtime, solver/dependency versions |
| `random_seeds` | `list[int]` | Yes | Exact seeds used |
| `raw_measurements` | `list[RunMeasurement]` | Yes | Per-run `{instance_ref, seed, runtime_ms, peak_memory_mb, cpu_ms, solution_status, cover_size, exit_status, failure_code}` |
| `computed_metrics` | `dict[str, MetricValue]` | Yes | Keyed by `MET-*` ID with `{value, unit, status, note}` |
| `statistical_summary` | `Optional[StatSummary]` | Conditional | Mean/median/SD/IQR/CI/effect size/test outcome |
| `failure_records` | `list[EvalFailureRecord]` | Yes | Empty if none; classified per §8.11 |
| `provenance` | `ProvenanceRecord` | Yes | Caller, originating module (`MOD-A-010`), workflow ref |
| `timestamp_utc` | `str` | Yes | ISO-8601 UTC timestamp |
| `integrity_hash` | `str` | Yes | Content hash verified by `MOD-R-005` (`IF-010`) |

---

## 8.10 Comparison and ranking

[REQUIREMENT] Correctness, optimality, and runtime are **never** collapsed into a single unexplained scalar score.

1. **Eligibility & filtering (hard gate):**
   - `Rejected` candidates are **excluded** from valid performance/quality rankings (a faster invalid candidate **never** ranks above a slower valid candidate).
   - `Unverified` candidates are separated from `Tested` and `Verified` candidates in any comparative table.
2. **Stratified ranking tiers (never mixed):**
   - **Tier A — Proven-optimal tier:** Candidates/oracles with `OBL-OPT-001` discharged (`ASM-009`), compared on `MET-PRF-001` / `MET-PRF-002`.
   - **Tier B — Feasible tier (`Tested` or `INSTANCE`-feasible `Verified`):** Compared via multi-objective **Pareto dominance** over `(solution_quality, runtime_ms, peak_memory_mb)`.
3. **Pareto dominance definition:** Candidate $A$ dominates $B$ ($A \prec B$) iff $A$ is at least as good as $B$ on every included objective and strictly better on at least one. Non-dominated candidates form the **Pareto front**.
4. **Normalization & ties:** If displaying normalized axes for visualization, report raw unnormalized values alongside them. Exact ties (or statistically indistinguishable runs) must be labeled **`TIE` / `NO_SIGNIFICANT_DIFFERENCE`**, never broken arbitrarily without stating a rule.
5. **Limitations:** Rankings apply strictly to the evaluated benchmark suite, resource budget, and hardware environment.

---

## 8.11 Failure and exception handling

| Failure class | Code prefix | Description | Invalidates evaluation? | Invalidates measurement? | Retry? | Candidate eligibility impact |
|---|---|---|---|---|---|---|
| **Candidate failure** | `EVAL-CAND-*` | Candidate returned invalid/infeasible output during benchmark run | No (recorded as invalid run) | Yes (excluded from quality means; counted in `MET-COR-002`) | No | `MOD-A-010` records `EVAL-CAND-*` and supporting evidence inside `EvaluationRecord` and persists it via `IF-016` / `MOD-A-012`. The System A Orchestrator (§3.1 diagram; no module ID assigned) retrieves the record from `MOD-R-001` via `IF-017` and may invoke `MOD-A-009` via existing `IF-011` (`VerificationRequest`). `MOD-A-009` independently determines the verification outcome and remains sole owner/emitter of `IF-014` (`CounterexampleRecord`). `MOD-A-010` does **not** directly invoke `IF-011`, emit `IF-014`, or mutate verification state |
| **Execution failure** | `EVAL-EXEC-*` | Candidate timeout, OOM, runtime exception, crash | No | Yes (recorded as censored/failed) | Optional (deterministic re-run check) | Does **not** auto-reject (`OQ-018`) |
| **Infrastructure failure** | `EVAL-INFRA-*` | Sandbox crash, host OOM, scheduler kill, storage error | Yes (if widespread) | Yes | **Yes** | **Never** rejects candidate |
| **Configuration failure** | `EVAL-CFG-*` | Invalid budget, missing baseline, bad parameter | Yes (pre-run abort) | N/A | After config fix | None |
| **Dataset failure** | `EVAL-DATA-*` | Missing instance, corrupted hash, schema error | Yes (for affected dataset) | Yes | After dataset repair | None |
| **Measurement failure** | `EVAL-MEAS-*` | Missing clock/memory reading, `known_optimum` unavailable for `MET-COR-004` | No | Yes (specific metric = `NOT_COMPUTABLE`) | Optional | None |
| **Statistical failure** | `EVAL-STAT-*` | Insufficient trials ($n < 2$), violated test assumptions, full censoring | No | No (raw data kept; test = `INAPPLICABLE`) | No (needs more trials) | None |

---

## 8.12 `MOD-A-010` contract and interfaces

`CODE-ADJACENT: CONTRACT ONLY`

### 8.12.0 Minimal typed helper schemas

*(Reuses `ArtifactRef`, `ScopeEnum`, `StateEnum` from `07_verification.md` §7.11.0.)*

| Type name | Minimal typed structure & validation constraints |
|---|---|
| `EvaluationConfig` | `{cpu_limit: float, memory_limit_mb: int, timeout_ms: int, warmup_runs: int, repetitions: int, seeds: list[int], metrics: list[str], measurement_boundary: str, pareto_objectives: list[str]}` — all numeric limits `> 0`; `warmup_runs >= 0`; `repetitions >= 1`; `seeds` non-empty when stochastic |
| `RunMeasurement` | `{instance_ref: ArtifactRef, seed: int, runtime_ms: Optional[float], peak_memory_mb: Optional[float], cpu_ms: Optional[float], solution_status: PROVEN_OPTIMAL \| BEST_KNOWN \| FEASIBLE \| INVALID \| UNVERIFIED, cover_size: Optional[int], exit_status: Optional[int], failure_code: Optional[str]}` — `cover_size` required & `>= 0` iff `solution_status` ∈ `{PROVEN_OPTIMAL, BEST_KNOWN, FEASIBLE}` |
| `MetricValue` | `{metric_id: str, value: Optional[float \| int \| bool], unit: str, status: COMPUTED \| NOT_COMPUTABLE \| INAPPLICABLE, scope: Optional[ScopeEnum], note: Optional[str]}` — `value` must be `null` iff `status != COMPUTED`; `scope` required for `MET-COR-003` and `MET-DSC-003b` |
| `StatSummary` | `{metric_id: str, n_valid: int, n_censored: int, mean: Optional[float], std_dev: Optional[float], median: Optional[float], iqr: Optional[float], ci_lower: Optional[float], ci_upper: Optional[float], ci_level: Optional[float], test_name: Optional[str], p_value: Optional[float], effect_size: Optional[float], status: COMPUTED \| INAPPLICABLE}` — `std_dev`/`iqr` require `n_valid >= 2`; `p_value` nullable pending `OQ-019` |
| `EvalFailureRecord` | `{failure_id: str, failure_code: str, failure_class: EVAL_CAND \| EVAL_EXEC \| EVAL_INFRA \| EVAL_CFG \| EVAL_DATA \| EVAL_MEAS \| EVAL_STAT, instance_ref: Optional[ArtifactRef], seed: Optional[int], message: str, timestamp_utc: str, retryable: bool}` — `failure_class = EVAL_INFRA` requires `retryable = true` |
| `ProvenanceRecord` | `{caller_id: str, originating_module: str, request_id: str, parent_artifact_refs: list[ArtifactRef], created_at_utc: str}` — `originating_module` must equal `MOD-A-010` for evaluation records |

Summary of `MOD-A-010` invariants (mirrored in `docs/design/04_module_register.md` §4.5):
- `INV-EVAL-001` — Correctness/verification state and efficiency metrics remain strictly separated.
- `INV-EVAL-002` — `optimality_gap` (`MET-COR-004`) is never computed without a proven optimal reference (`ASM-011`).
- `INV-EVAL-003` — `EVAL-INFRA-*` failures never cause candidate rejection or rank penalty.
- `INV-EVAL-004` — All evaluation records are immutable and append-only via `MOD-A-012` (`IF-016` → `IF-007`).
- `INV-EVAL-005` — No invalid/`Rejected` candidate may rank above a valid candidate on efficiency metrics alone.

### IF-015 — EvaluationRequest

| Field | Content |
|---|---|
| Contract version | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-010` (Evaluation) |
| Consumers | System A Orchestrator (§3.1 diagram; no module ID assigned), `MOD-A-007` (post-evolution evaluation trigger) |
| Purpose | Submit one or more candidates and baseline specs for controlled benchmarking |
| Typed Input | `{contract_version: str, request_id: str, candidate_genome_ids: list[str], benchmark_id: str, dataset_ref: ArtifactRef, baseline_ids: list[str], config: EvaluationConfig, experiment_id: Optional[str]}` |
| Typed Output | `{contract_version: str, evaluation_job_id: str, accepted: bool, rejection_reason: Optional[str]}` |
| Preconditions | Candidates and dataset exist; config valid; caller authorized |
| Postconditions | Evaluation job queued; config hash logged |
| Error cases | Missing candidate/dataset, invalid config (`EVAL-CFG-*`), incompatible `contract_version`, unauthorized caller |
| Side effects | Writes job audit entry via `MOD-A-012` |
| Dependencies | `IF-002`, `IF-004`, `IF-012`, `EXT-003`, execution dispatch (**TBD Section 9**) |

### IF-016 — EvaluationRecordAppend

| Field | Content |
|---|---|
| Contract version | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-010` (Evaluation Record Builder) |
| Consumers | `MOD-A-012` → `MOD-R-001` |
| Purpose | Persist an immutable `EvaluationRecord` (§8.9) to the Shared Repository |
| Typed Input | `EvaluationRecord` (incl. `schema_id`, `schema_version`, `integrity_hash`) |
| Typed Output | `{contract_version: str, evaluation_id: str, version: str, integrity_hash: str, persisted_at: str}` |
| Preconditions | Schema valid (`MOD-R-005`); no overwrite of existing `evaluation_id` |
| Postconditions | Record appended immutably and linked to candidate lineage |
| Error cases | Schema error, duplicate ID, conflict (`OQ-009`), integrity failure, incompatible `contract_version` |
| Side effects | Repository append + audit log |
| Dependencies | `IF-007`, `IF-009`, `IF-010` |

### IF-017 — EvaluationResultRead

| Field | Content |
|---|---|
| Contract version | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-R-001` (sole provider; matches `IF-002`, `IF-004`, `IF-012`) |
| Consumers | System A Orchestrator (§3.1 diagram; no module ID assigned), `MOD-A-007`, `MOD-A-012` (System A reads), `MOD-B-006` (System B read-only via repo; never directly from `MOD-A-010`) |
| Purpose | Retrieve persisted `EvaluationRecord`(s) from the Shared Repository |
| Typed Input | `{contract_version: str, evaluation_id: Optional[str], candidate_genome_id: Optional[str], experiment_id: Optional[str]}` |
| Typed Output | `{contract_version: str, records: list[EvaluationRecord], retrieved_at: str}` |
| Preconditions | Caller authorized (`MOD-R-004`) |
| Postconditions | Returns exact immutable records matching integrity hash |
| Error cases | Not found, integrity check failure (`IF-010`), incompatible `contract_version` |
| Side effects | Read audit entry |
| Dependencies | `IF-008`, `IF-009`, `IF-010` |

---

## 8.13 Observability and audit integration (Section 15 handoff)

[PROPOSED] `MOD-A-010` emits structured event hooks consumed by Section 15 (Observability, Auditability & Reproducibility):
- Evaluation job lifecycle events (`requested`, `validated`, `dispatched`, `completed`, `aborted`).
- Per-run measurement records (runtime, memory, exit code, timeout, seed, instance hash).
- Failure events tagged by `EVAL-*` class.
- Persistence events (`evaluation_id`, `integrity_hash`, `timestamp_utc`).

---

## 8.14 Experiment support (`EXP-001..006`) and traceability

Section 8 provides the evaluation substrate only; full experimental procedures belong to **Section 14**.

| Experiment | Supported evaluation capability from `MOD-A-010` | Cross-phase dependency |
|---|---|---|
| `EXP-001` Autonomous Algorithm Discovery | Discovery counts (`MET-DSC-001`, `MET-DSC-002`, `MET-DSC-003a`, `MET-DSC-003b`), feasibility & quality summaries | None beyond MVP |
| `EXP-002` Structural Evolution | Generational improvement (`MET-DSC-005`), survival rate (`MET-DSC-002`), variance | `MOD-A-007` lineage |
| `EXP-003` Proof-Guided Search | Verification success rate per scope (`MET-COR-003`), search efficiency (`MET-DSC-004`) | `MOD-A-008`/`MOD-A-009` |
| `EXP-004` Cross-Domain Transfer | Cross-domain metric slots & parity protocol | **Depends on Phase 4 / Person 4 Section 12 (`CDAT`) and `OQ-003`** — methodology not invented here |
| `EXP-005` Baseline Comparison | `BL-001..005` parity protocol, paired statistics, Pareto fronts | `OQ-013`, `OQ-014` |
| `EXP-006` Ablation Study | Controlled config comparison, effect sizes, repeatability checks | **Depends on Phase 5 / Person 5 Section 13 (`DSM`/`SADC`)** — methodology not invented here |

**Open questions retained (`OPEN`):** `OQ-003` (CDAT criteria), `OQ-004`/`OQ-005` (DSM/SADC), `OQ-009` (repository concurrency), `OQ-013` (MVP benchmark dataset), `OQ-014` (MVP hardware environment), `OQ-015` (interface schema versioning), `OQ-018` (timeout/non-termination rejection policy).  
**New open questions introduced (logged in Section 18):** `OQ-019` (statistical test selection, sample sizes, $\alpha$, and multiple-comparison correction), `OQ-020` (benchmark difficulty classification & adversarial instance generator specification).  
**New assumptions introduced (logged in Section 18):** `ASM-010` (wall-clock timing/memory measurements are environment-bound and non-portable across unpinned hardware), `ASM-011` (heuristic baselines are not assumed optimal; `MET-COR-004` requires a proven optimal reference).  
**Traceability:** `SYS-A-06`, `MOD-A-007`, `MOD-A-008`, `MOD-A-009`, `MOD-A-010`, `MOD-A-011`, `MOD-A-012`, `MOD-R-001..005`, `EXT-002`, `EXT-003`, `IF-002`, `IF-004`, `IF-007..012`, `IF-015..017`, `INV-EVAL-001..005`, `DEC-001`, `OQ-003..005`, `OQ-009`, `OQ-013..015`, `OQ-018..020`, `ASM-008..011`, `EXP-001..006`.
