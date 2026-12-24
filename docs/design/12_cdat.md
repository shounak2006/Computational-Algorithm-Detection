# Section 12 — Cross-Domain Algorithmic Transfer (CDAT)

**Section owner:** Phase 4 (Person 4)  
**Research contribution:** `RC-003` (CDAT — Cross-Domain Algorithmic Transfer)  
**Proposed post-MVP System A modules:** `MOD-A-013`, `MOD-A-014`, `MOD-A-015` `[PROPOSED]` (`prometheus/transfer/`)  
**Target domain directory:** `domains/scheduling/` (post-MVP)  
**Experiment handoff:** `EXP-004` (`experiments/exp_004_cross_domain_transfer/`, coordinated with Phase 3 / `14_experiment_program.md` §14.5 and `OQ-003`)  
**Status:** Phase 4 design draft — awaiting Phase 3 (`EXP-004`) and Phase 5 (`10_data_model.md` / DSM) review  
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`  
**CODE-ADJACENT: CONTRACT ONLY** for all interface, schema, state-table, and pseudocode definitions. No runnable code, imports, function/class bodies, or scripts are included in this document.

---

## 12.0 Purpose, scope, and non-claims

- `[REQUIREMENT]` This section specifies the formal concept, 7-step workflow, domain representations, module contracts (`prometheus/transfer/`), epistemic separation rules, constraint-transfer rules, independent validation obligations, rejection lineage, and `EXP-004` handoff contract for **Cross-Domain Algorithmic Transfer (CDAT / `RC-003`)**.
- `[REQUIREMENT]` CDAT is **post-MVP** relative to original Phases 1–5 ([17_mvp_milestone_plan.md](17_mvp_milestone_plan.md) §17.7). It preserves all frozen Phase 1 contracts ([19_phase1_handoff_freeze.md](19_phase1_handoff_freeze.md)) and introduces **no** edits to `MOD-A-001`..`012`, `MOD-B-001`..`006`, or `MOD-R-001`..`005`.
- `[REQUIREMENT]` **Module placement & separation:** `prometheus/transfer/` belongs to **System A (post-MVP)** under proposed module IDs `MOD-A-013`..`015` (`[PROPOSED]`, awaiting `04_module_register.md` registration per §4.9). All reads of System B artifacts (`HypothesisArtifact`, `ResearchGapArtifact`, `ExtractedClaimArtifact` from [11_research_intelligence.md](11_research_intelligence.md)) and all reads/writes of `SAGObject`, `VerificationResult`, `EvaluationRecord`, and transfer lineage pass strictly through `MOD-A-012` → Shared Knowledge and Experiment Repository (`MOD-R-001`..`005`). Direct System B → System A calls or candidate mutations remain prohibited (`INV-RA-001`, `INV-RA-002`).
- `[REQUIREMENT]` **Strict non-claims and transfer discipline:**
  - Structural resemblance between two problems or SAG graphs does **not** prove an algorithm is valid, feasible, optimal, or performant in the target domain.
  - Mapping examples (graph optimization → scheduling) are **hypothesized mappings**, never claims of direct convertibility or equivalence.
  - A transferred candidate **never** inherits `Verified` or `Tested` status from its source domain; it **always** starts `Unverified` in the target domain (`INV-CDAT-001`).
  - Generalization **cannot** be claimed from a single successful transfer experiment; `EXP-004` evidence must be independent of source-domain tuning and evaluated against cold-start target-domain discovery and target-domain baselines (`INV-CDAT-006`).
  - No transfer success, speedup, or optimality result has been demonstrated yet; all outcomes described here are contracts or `EXPECTED_RESULT` targets only.

---

## 12.1 Formal CDAT definition & 7-step workflow

### 12.1.1 Formal definition

`[PROPOSED]` Let:
- $\mathcal{D}_S = (\mathcal{I}_S, \mathcal{O}_S, f_S, \Phi_S)$ be a **source problem domain** (input space, output space, objective, feasibility/constraint predicates).
- $\mathcal{D}_T = (\mathcal{I}_T, \mathcal{O}_T, f_T, \Phi_T)$ be a distinct **target problem domain** ($\mathcal{D}_T \neq \mathcal{D}_S$).
- $G_S = (N_S, E_S, \tau_S, I_S, C_S)$ be a validated source-domain `SAGObject` (per [05_sag_formal_specification.md](05_sag_formal_specification.md) §5.1) with recorded source verification state $v_S \in \{\text{Verified}, \text{Tested}, \text{Unverified}, \text{Rejected}\}$.

A **CDAT transfer attempt** is a versioned, falsifiable operator sequence producing a tuple:

$$T = \bigl(G_S,\; \mathcal{F}(G_S),\; \mu,\; \kappa,\; G_T,\; \mathcal{A}_T,\; v_T,\; \varepsilon_T\bigr)$$

where:
- $\mathcal{F}(G_S)$ = extracted **domain-invariant structural & functional pattern** (with explicit mathematical purpose and isolated domain-dependent residues).
- $\mu$ = **partial hypothesized mapping** from abstract pattern elements and source domain concepts to target domain $\mathcal{D}_T$ concepts (with unmapped elements explicitly listed).
- $\kappa$ = **constraint-transfer ledger** classifying every source invariant/constraint $c \in I_S \cup \Phi_S$ as `TRANSLATED`, `RE_OBLIGATED`, `DROPPED`, or `INCOMPATIBLE`.
- $G_T = (N_T, E_T, \tau_T, I_T, C_T)$ = newly constructed target-domain candidate `SAGObject` (new `genome_id`, linked to parent $G_S$ via lineage).
- $\mathcal{A}_T$ = explicit **transfer assumptions** required for $G_T$ to be well-defined in $\mathcal{D}_T$.
- $v_T = \text{Unverified}$ at construction time (**mandatory reset**, regardless of $v_S$).
- $\varepsilon_T$ = **independent** target-domain verification (`MOD-A-009`) and evaluation (`MOD-A-010`) evidence, initially `EMPTY`.

### 12.1.2 Seven-step CDAT workflow

| Step | Stage name | Owning module (`[PROPOSED]`) | Input → Output | Core rule / gate |
|---|---|---|---|---|
| 1 | **Extract structural pattern** | `MOD-A-013` (`feature_extraction.py`) | Valid source `SAGObject` (read via `MOD-A-012`) → `DomainInvariantPattern` | Extract topology, control-flow, scoring/selection motif; never mutate $G_S$ `[REQUIREMENT]` |
| 2 | **Identify mathematical purpose** | `MOD-A-013` | `DomainInvariantPattern` + source `ProblemSpecification` → annotated role | Distinguish *what computational role* a motif plays from *why it works* in $\mathcal{D}_S$ `[PROPOSED]` |
| 3 | **Isolate domain-dependent properties** | `MOD-A-013` | Source `SAGObject` + `DomainSpec` → `DomainDependentResidue[]` | Separate graph-only assumptions (e.g., undirected symmetry, cover disjunction) that do not auto-transfer `[REQUIREMENT]` |
| 4 | **Map concepts to target domain** | `MOD-A-014` (`structural_mapping.py`) | `DomainInvariantPattern` + target `DomainSpec` + optional read-only `HypothesisArtifact` → `TransferMappingHypothesis` | Label every mapping `HYPOTHESIZED`; record unmapped terms & mismatches explicitly `[REQUIREMENT]` |
| 5 | **Construct target candidate** | `MOD-A-015` (`domain_adapter.py`) | `TransferMappingHypothesis` + `ConstraintTransferLedger` → target `SAGObject` ($G_T$) | Validate via `MOD-A-004` (`IF-005`); assign **new `genome_id`**; force **`verification_state = Unverified`** `[REQUIREMENT]` |
| 6 | **Independently verify under target spec** | Existing `MOD-A-009` (via System A Orchestrator / `IF-011`) | $G_T$ + target `ProblemSpecification` + target obligations → target `VerificationResult` | Never reuse source proof/test evidence; target feasibility checked independently (`MOD-A-011` sandbox) `[REQUIREMENT]` |
| 7 | **Evaluate against target baselines** | Existing `MOD-A-010` (via `IF-015`) | Verified/Tested $G_T$ + target baselines + cold-start control → `EvaluationRecord` | Compare under matched budget, environment, and held-out target instances (`EXP-004`) `[REQUIREMENT]` |

### 12.1.3 Architecture & Shared Repository boundary diagram

```mermaid
flowchart TB
    subgraph SYSB["System B (Read-Only Indirect Source)"]
        B006["MOD-B-006<br/>writes HypothesisArtifact /<br/>ResearchGapArtifact"]
    end

    REPO[("EXT-005 Shared Repository<br/>MOD-R-001..005<br/>(Source SAG, Specs, Hypotheses,<br/>Transfer Records, Eval Evidence)")]

    B006 -->|"IF-007 (System B types only)"| REPO

    subgraph SYSA["System A — Post-MVP CDAT Pipeline (prometheus/transfer/)"]
        A012["MOD-A-012<br/>System A Repository Adapter"]
        A013["MOD-A-013 [PROPOSED]<br/>Feature Extraction<br/>(feature_extraction.py)"]
        A014["MOD-A-014 [PROPOSED]<br/>Structural & Semantic Mapping<br/>(structural_mapping.py)"]
        A015["MOD-A-015 [PROPOSED]<br/>Domain Adapter & Constraint Transfer<br/>(domain_adapter.py)"]
        A004["MOD-A-004<br/>SAG Validation (IF-005)"]
        A009["MOD-A-009<br/>Target Verification (IF-011)<br/>(starts Unverified)"]
        A010["MOD-A-010<br/>Target Evaluation (IF-015)<br/>(EXP-004 baselines)"]
        A011["MOD-A-011<br/>Execution Sandbox (IF-018)"]
    end

    REPO <-->|"IF-007 / IF-008 / IF-012 / IF-017"| A012
    A012 -->|"source SAGObject + ProblemSpec +<br/>optional HypothesisArtifact (read-only)"| A013
    A012 -->|"target DomainSpec (domains/scheduling/)"| A014
    A013 -->|"DomainInvariantPattern +<br/>DomainDependentResidue[]"| A014
    A014 -->|"TransferMappingHypothesis<br/>(HYPOTHESIZED)"| A015
    A015 -->|"IF-005 well-formedness"| A004
    A015 -->|"persist G_T (Unverified) +<br/>ConstraintTransferLedger + lineage"| A012
    A015 -.->|"Orchestrator triggers IF-011"| A009
    A009 -->|"IF-018"| A011
    A009 -->|"target VerificationResult (IF-013/014)"| A012
    A009 -.->|"Orchestrator triggers IF-015<br/>for eligible candidates"| A010
    A010 -->|"IF-018"| A011
    A010 -->|"target EvaluationRecord (IF-016)"| A012

    SYSB -.->|"PROHIBITED direct call"| SYSA
```

---

## 12.2 Domain representation schemas (`source` vs. `target`)

### 12.2.1 Source domain — Graph Optimization / Minimum Vertex Cover (MVC)

`[REQUIREMENT]` Anchored to frozen Section 0.3 ([00_design_brief_and_scope.md](00_design_brief_and_scope.md)) and Section 5 ([05_sag_formal_specification.md](05_sag_formal_specification.md)):

| Schema field | Source domain value (MVC) | Evidence label |
|---|---|---|
| `domain_id` | `graph_optimization.minimum_vertex_cover` | `[REQUIREMENT]` |
| `input_structure` | Undirected graph $G = (V, E)$, vertices $V$, undirected edges $E \subseteq \{\{u,v\} : u,v \in V\}$ | `[REQUIREMENT]` |
| `decision_variable` / `output` | Vertex subset $C \subseteq V$ | `[REQUIREMENT]` |
| `objective` | Minimize $|C|$ (unweighted cardinality in MVP) | `[REQUIREMENT]` |
| `feasibility_constraint` | `INV-FEAS`: $\forall \{u,v\} \in E,\; u \in C \lor v \in C$ | `[REQUIREMENT]` |
| `structural_properties` | Symmetric binary relation (`{u,v} = {v,u}`); cycles permitted; static graph; unweighted nodes in MVP | `[REQUIREMENT]` |
| `sag_representation` | Tuple $(N, E, \tau, I, C)$ with frozen node types `N-INPUT`, `N-OP`, `N-CONTROL`, `N-INVARIANT`, `N-RETURN` and edge types `E-DATA`, `E-CONTROL`, `E-INV`, `E-OUTPUT` | `[REQUIREMENT]` |

### 12.2.2 Target domain — Scheduling (`domains/scheduling/`)

`[PROPOSED]` General typed `DomainSpec` schema for target scheduling (`CODE-ADJACENT: CONTRACT ONLY`):

| Schema field | Scheduling slot | Current specification status |
|---|---|---|
| `domain_id` | `scheduling.<variant_id>` (pinned only after `OQ-033` closes) | `[OPEN QUESTION: OQ-033]` |
| `input_structure` | Task/job set $J = \{j_1, \dots, j_n\}$; processing times $p_j > 0$; precedence relation $P \subseteq J \times J$ (DAG); machine count $m$; optional release dates $r_j$, due dates $d_j$, weights $w_j$ | `[PROPOSED]` — exact tuple depends on `OQ-033` |
| `decision_variable` / `output` | Schedule $\sigma$: start time $S_j \ge 0$ (and machine assignment $a_j \in \{1,\dots,m\}$ if $m > 1$) for each $j \in J$ | `[PROPOSED]` |
| `objective` | Minimize $f_T(\sigma)$ (variant choice unresolved — see `OQ-033` options below) | `[OPEN QUESTION: OQ-033]` |
| `feasibility_constraints` | (a) Precedence: $\forall (i,j) \in P,\; S_j \ge S_i + p_i$; (b) Non-overlap on each machine; (c) Non-negativity / release dates ($S_j \ge r_j$ if present); (d) DAG acyclicity on $P$; (e) Non-preemption unless opted in | `[PROPOSED]` |
| `structural_properties` | **Directed, asymmetric, acyclic** dependency graph ($P$); temporal arithmetic; resource exclusivity | `[PROPOSED]` |

### 12.2.3 Underspecified scheduling formulation choices (`[OPEN QUESTION: OQ-033]`)

The source blueprint illustrates graph → scheduling concepts without locking a concrete scheduling problem variant. Finalizing `domains/scheduling/` and `EXP-004` requires selecting among:

| Option | Concrete scheduling variant | Mathematical characteristics | Trade-offs |
|---|---|---|---|
| **Option A** | **Single-machine precedence-constrained weighted completion time** ($1 \mid \text{prec} \mid \sum w_j C_j$) | $m=1$, non-preemptive, static DAG $P$, objective $\min \sum w_j (S_j + p_j)$ | Clean priority/scoring analogy (`vertex score ↔ task weight/priority`); NP-hard in general; well-studied exact/heuristic baselines; excludes parallel-machine assignment `[PROPOSED]` |
| **Option B** | **Identical parallel-machine precedence-constrained makespan** ($P_m \mid \text{prec} \mid C_{\max}$) | $m \ge 2$ identical machines, non-preemptive, DAG $P$, objective $\min \max_j (S_j + p_j)$ | Classic DAG scheduling with strong list-scheduling baselines; adds machine-assignment decision beyond pure ordering `[PROPOSED]` |
| **Option C** | **Resource-constrained project scheduling (RCPSP)** ($PS \mid \text{prec} \mid C_{\max}$) | Renewable resource capacities $R_k$, DAG $P$, makespan objective | Most expressive real-world model; significantly harder verification/baseline parity and weaker initial MVC analogy `[PROPOSED]` |

- `[OPEN QUESTION]` `OQ-033` — Which option (A, B, or C), determinism assumption (deterministic vs. stochastic $p_j$), release-date inclusion, and preemption rule define the canonical `domains/scheduling/` target spec for `EXP-004`?

---

## 12.3 Feature extraction contract (`MOD-A-013`, `prometheus/transfer/feature_extraction.py`)

`CODE-ADJACENT: CONTRACT ONLY`

| Field | Content |
|---|---|
| Module ID & path | `MOD-A-013` `[PROPOSED]` — `prometheus/transfer/feature_extraction.py` (post-MVP System A) |
| Purpose | Read a source `SAGObject` (and its `ProblemSpecification` and verification metadata) via `MOD-A-012` / `MOD-R-001` and extract domain-invariant computational patterns, mathematical roles, and domain-dependent residues |
| Inputs (typed) | `FeatureExtractionRequest {source_genome_id, source_genome_version, source_problem_spec_ref, min_source_state_policy, extraction_policy_id}` (`IF-028`) `[PROPOSED]` |
| Outputs (typed) | `PatternExtractionBundle {pattern_id, version, source_genome_id, source_verification_state, source_verification_scope, invariant_patterns: DomainInvariantPattern[], domain_dependent_residues: DomainDependentResidue[], mathematical_roles[], extraction_confidence_tag, unextracted_nodes[]}` `[PROPOSED]` |
| `DomainInvariantPattern` fields | `motif_id`, `motif_kind` (`ITERATIVE_GREEDY_SELECT` \| `SCORE_RANK_UPDATE` \| `CONSTRAINT_FILTER` \| `LOCAL_REPAIR` \| `BRANCH_BOUND` \| `CUSTOM`), `sag_subgraph_refs` (`node_ids[]`, `edge_ids[]`), `abstract_topology` (roles + data/control flow skeleton), `mathematical_purpose`, `state_mutation_pattern`, `termination_structure`, `stated_complexity_ref?` `[PROPOSED]` |
| `DomainDependentResidue` fields | `residue_id`, `source_element_ref`, `dependence_reason` (e.g., `UNDIRECTED_EDGE_SYMMETRY`, `BINARY_COVER_DISJUNCTION`, `UNIT_CARDINALITY_OBJ`), `transfer_risk` (`LOW` \| `MEDIUM` \| `HIGH` \| `INCOMPATIBLE`) `[PROPOSED]` |
| Preconditions | Source `SAGObject` exists and passes `MOD-A-004` (`IF-005`) validation; caller specifies allowed source states (recommended: `Verified` or `Tested` — `Rejected` sources permitted only for *negative-pattern analysis*, never positive transfer `[PROPOSED]`) |
| Postconditions | Source `SAGObject` is **never mutated**; every `N-OP`/`N-CONTROL`/`N-INVARIANT` in $G_S$ is accounted for in either `invariant_patterns[]`, `domain_dependent_residues[]`, or `unextracted_nodes[]`; `source_verification_state` and `scope` are preserved solely as provenance metadata `[REQUIREMENT]` |
| Dependencies | `MOD-A-012` (`IF-002`, `IF-004`, `IF-012` read-only); `MOD-A-004` (`IF-005`) `[REQUIREMENT]` |
| Invariants | `INV-CDAT-002` (feature extraction is read-only over source SAG); `INV-CDAT-003` (every domain-dependent invariant is explicitly flagged as residue, never stripped silently) `[REQUIREMENT]` |
| Failure modes | `CDAT-ERR-FEAT-INVALID-SAG`; `CDAT-ERR-FEAT-UNSUPPORTED-NODE` (pending `OQ-010`/`OQ-011`); `CDAT-ERR-FEAT-NO-PATTERN`; `CDAT-ERR-FEAT-SOURCE-REJECTED` `[PROPOSED]` |
| Recovery | Return typed error; emit `unextracted_nodes[]` when node grammar exceeds extractor coverage rather than fabricating abstract roles `[PROPOSED]` |
| Verification obligations | Confirm round-trip node coverage check (`extracted ∪ residue ∪ unextracted = N_S`); confirm source SAG hash unchanged; confirm `Rejected` source triggers guard unless negative-analysis flag set `[PROPOSED]` |
| Traceability | `RC-003`, `MOD-A-013` `[PROPOSED]`, `IF-028` `[PROPOSED]`, `INV-CDAT-002`, `INV-CDAT-003`, `OQ-010`, `OQ-011`, `OQ-034` |

---

## 12.4 Epistemic separation table

`[REQUIREMENT]` These four concepts are **strictly distinct**. No higher-row property may be asserted solely from evidence of a lower-row property.

| Layer | Concept | Formal / operational meaning | What establishes it | What it does **NOT** establish | Permitted status label |
|---|---|---|---|---|---|
| 1 | **Structural similarity** | Graph/SAG topology resemblance between source motif $\mathcal{F}(G_S)$ and target problem/candidate structure (e.g., node/edge/loop skeleton match) | Deterministic graph/AST motif comparison (`MOD-A-013` / `MOD-A-014`) | Does **not** prove shared computational purpose, valid constraints, feasibility, or empirical benefit | `PRE_FILTER_ONLY` (`OQ-003` Option A) `[REQUIREMENT]` |
| 2 | **Functional similarity** | Source and target motifs play an analogous algorithmic role (e.g., iterative score-guided element selection under shrinking feasible residual) | Annotated control/data-flow role alignment between `DomainInvariantPattern` and target algorithmic template | Does **not** prove mathematical constraint compatibility or feasibility in $\mathcal{D}_T$ | `HYPOTHESIZED_ROLE_MATCH` `[REQUIREMENT]` |
| 3 | **Semantic correspondence** | Explicit mapping $\mu$ plus constraint ledger $\kappa$ yields a well-formed target `SAGObject` $G_T$ whose target obligations/invariants are coherent and **discharged** under $\mathcal{D}_T$ | `MOD-A-004` validity + **independent** `MOD-A-009` verification under target `ProblemSpecification` | Does **not** prove $G_T$ is competitive, faster, or better than target-domain baselines or cold-start discovery | `TARGET_VERIFIED` *(exact scope tag required)* `[REQUIREMENT]` |
| 4 | **Empirical transfer success** | Verified/Tested $G_T$ (or CDAT-seeded search) achieves pre-registered, statistically defensible advantage over matched target-domain baselines & cold-start discovery under equal budget (`EXP-004`) | Independent `MOD-A-010` `EvaluationRecord` on held-out target instances + `OQ-003` criteria met | One successful domain pair does **not** establish universal cross-domain generalization | `EMPIRICAL_TRANSFER_SUPPORTED` *(pair- and dataset-scoped only)* `[REQUIREMENT]` |

---

## 12.5 Structural & semantic mapping contract (`MOD-A-014`, `prometheus/transfer/structural_mapping.py`)

### 12.5.1 Hypothesized Graph Optimization (MVC) → Scheduling Mapping Table

`[PROPOSED]` **Every row below is a hypothesized mapping, NOT a claim of direct convertibility or mathematical equivalence.**

| Source concept (MVC / graph) | Target concept (scheduling) | Mapping status | Critical semantic mismatch / risk (why non-convertible directly) |
|---|---|---|---|
| **Vertex** $v \in V$ | **Task / job** $j \in J$ | `HYPOTHESIZED` | Tasks carry duration $p_j$, optional release/due dates, and resource demands absent in unweighted MVC `[REQUIREMENT]` |
| **Edge relationship** $\{u,v\} \in E$ | **Task dependency / precedence** $(i,j) \in P$ | `HYPOTHESIZED` — **HIGH RISK** | MVC edges are **undirected & cyclic-allowed**; scheduling precedences are **directed & acyclic (DAG)**. Edge-cover disjunction ($u \in C \lor v \in C$) does **not** map to temporal ordering ($S_j \ge S_i + p_i$) `[REQUIREMENT]` |
| **Vertex score** (e.g., remaining degree $\deg(v)$) | **Task priority** (e.g., weight, critical-path length, out-degree, $w_j/p_j$) | `HYPOTHESIZED` | High degree in MVC optimizes edge coverage; optimal priority in scheduling depends on objective ($C_{\max}$ vs. $\sum w_j C_j$) and durations `[REQUIREMENT]` |
| **Selection strategy** (e.g., pick max-score vertex, remove incident edges) | **Scheduling policy** (e.g., dispatch highest-priority *ready* task, release dependents) | `HYPOTHESIZED` | MVC selection ignores machine availability and predecessor readiness; scheduling requires topological eligibility (`all predecessors completed`) `[REQUIREMENT]` |
| **Graph constraints** ($\forall \{u,v\}\in E: u\in C \lor v\in C$) | **Precedence & machine constraints** ($S_j \ge S_i + p_i$, non-overlap) | `HYPOTHESIZED` — **NOT DIRECTLY CONVERTIBLE** | Different logical quantifiers and domains (Boolean set membership vs. arithmetic temporal inequalities). Source `INV-FEAS` **must** be marked `DROPPED` / `INCOMPATIBLE` and replaced by target feasibility predicates `[REQUIREMENT]` |

### 12.5.2 Module contract (`MOD-A-014`)

`CODE-ADJACENT: CONTRACT ONLY`

| Field | Content |
|---|---|
| Module ID & path | `MOD-A-014` `[PROPOSED]` — `prometheus/transfer/structural_mapping.py` (post-MVP System A) |
| Purpose | Propose, score (as pre-filter only), and document hypothesized concept and structural mappings between an extracted `DomainInvariantPattern` and a target `DomainSpec`, incorporating optional read-only System B `HypothesisArtifact` suggestions |
| Inputs (typed) | `MappingRequest {pattern_bundle_ref, target_domain_spec_ref, optional_hypothesis_artifact_refs[], mapping_strategy_policy}` (`IF-029`) `[PROPOSED]` |
| Outputs (typed) | `TransferMappingHypothesis {mapping_id, version, source_pattern_id, source_genome_id, target_domain_id, element_mappings[], unmapped_source_elements[], unmapped_target_requirements[], semantic_mismatch_flags[], structural_similarity_prefilter, functional_role_notes, transfer_assumptions[], linked_system_b_hypothesis_ids[], mapping_status}` `[PROPOSED]` |
| Preconditions | `PatternExtractionBundle` exists in repository; target `DomainSpec` exists and is versioned; any System B `HypothesisArtifact` ref is read strictly via `MOD-A-012` (`IF-008`) and carries `HUMAN_APPROVED` review status if policy requires (`ASM-014`) `[PROPOSED]` |
| Postconditions | Every row in `element_mappings[]` carries `status = HYPOTHESIZED` and explicit `mismatch_notes`; `structural_similarity_prefilter` is tagged `PRE_FILTER_ONLY` (never labeled transfer probability or proof); missing target concepts (e.g., `machine_assignment`, `duration`) are listed in `unmapped_target_requirements[]` `[REQUIREMENT]` |
| Dependencies | `MOD-A-013`; `MOD-A-012` (read-only target spec + optional `HypothesisArtifact` via `IF-008`; write mapping record via `IF-007`) `[REQUIREMENT]` |
| Invariants | `INV-CDAT-004` (structural similarity score is strictly a pre-filter and never triggers candidate acceptance or `Verified` promotion); `INV-CDAT-005` (no unmapped mandatory target concept may be silently defaulted) `[REQUIREMENT]` |
| Failure modes | `CDAT-ERR-MAP-NO-CORRESPONDENCE`; `CDAT-ERR-MAP-TARGET-SPEC-MISSING`; `CDAT-ERR-MAP-CYCLE-MISMATCH`; `CDAT-ERR-MAP-UNAPPROVED-HYP` `[PROPOSED]` |
| Recovery | Record failed mapping attempt as `MAP_REJECTED` with reason in repository (for DSM negative-knowledge memory, `RC-004`); do not invoke `MOD-A-015` `[PROPOSED]` |
| Verification obligations | Verify MVC→scheduling mapping always flags undirected-vs-DAG mismatch; verify structural score cannot bypass `MOD-A-009`; verify read-only access to System B artifacts `[PROPOSED]` |
| Traceability | `RC-003`, `RC-004`, `MOD-A-014` `[PROPOSED]`, `IF-029` `[PROPOSED]`, `INV-CDAT-004`, `INV-CDAT-005`, `OQ-003`, `OQ-033`, `OQ-035` |

---

## 12.6 Constraint transfer & candidate adaptation (`MOD-A-015`, `prometheus/transfer/domain_adapter.py`)

### 12.6.1 Constraint-transfer disposition rules (`ConstraintTransferLedger`)

`[REQUIREMENT]` Every source invariant $c \in I_S \cup \Phi_S$ must receive an explicit disposition before constructing $G_T$:

| Disposition | Meaning | Example (MVC → Scheduling) | Target obligation effect |
|---|---|---|---|
| `TRANSLATED` | Formal mathematical correspondence exists and is declared with translation proof obligation | Loop-termination bound `INV-TERM` (finite remaining items decreases strictly each step) | Attached to $G_T$ as target `INV-TERM`; still requires target-domain re-check `[PROPOSED]` |
| `RE_OBLIGATED` | Concept persists qualitatively, but predicate changes completely under $\mathcal{D}_T$ | Output validity `INV-OUTPUT` (`C ⊆ V` → valid schedule $\sigma$ assigning all $j \in J$ to times/machines) | New target `OBL-OUT-T-*` generated and marked `PENDING` `[REQUIREMENT]` |
| `DROPPED` | Source-specific property does not apply to $\mathcal{D}_T$ | Unit-cardinality vertex minimization (`|C|`) when objective is makespan or $\sum w_j C_j$ | Logged explicitly with reason; must **not** appear in $G_T$ `[REQUIREMENT]` |
| `INCOMPATIBLE` | Direct contradiction between source and target semantics | MVC undirected edge-cover `INV-FEAS` ($\forall \{u,v\}\in E: u\in C \lor v\in C$) vs. DAG precedence ($S_j \ge S_i + p_i$) | Blocks direct transfer of governed logic; requires fresh target feasibility-check node + target `OBL-FEA-T-*` `[REQUIREMENT]` |

### 12.6.2 Module contract (`MOD-A-015`)

`CODE-ADJACENT: CONTRACT ONLY`

| Field | Content |
|---|---|
| Module ID & path | `MOD-A-015` `[PROPOSED]` — `prometheus/transfer/domain_adapter.py` (post-MVP System A) |
| Purpose | Construct a well-formed target-domain candidate `SAGObject` ($G_T$) from a `TransferMappingHypothesis`, build the explicit `ConstraintTransferLedger`, register target-domain obligations, persist lineage, and **force `verification_state = Unverified`** |
| Inputs (typed) | `AdaptationRequest {mapping_hypothesis_ref, target_domain_spec_ref, adaptation_policy_id}` (`IF-030`) `[PROPOSED]` |
| Outputs (typed) | `TransferAdaptationResult {transfer_id, target_genome_id, target_sag: SAGObject, constraint_ledger: ConstraintTransferLedger, transfer_assumptions[], target_obligation_stubs[], adaptation_status}` (`ADAPTED_UNVERIFIED` \| `ADAPTATION_FAILED`) `[PROPOSED]` |
| Preconditions | `TransferMappingHypothesis` resolves all mandatory `unmapped_target_requirements[]` via declared target-domain primitives (e.g., readiness filter, machine-slot allocator) — never silently omitted `[REQUIREMENT]` |
| Postconditions | (1) $G_T$ receives a **new unique `genome_id`**; (2) $G_T$.`lineage` records `transfer_from = source_genome_id`, `transfer_id`, and `mapping_id`; (3) **$G_T$.`verification_state` is unconditionally set to `Unverified`** regardless of $v_S$; (4) $G_T$ passes `MOD-A-004` (`IF-005`) before persistence; (5) source $G_S$ is untouched `[REQUIREMENT]` |
| Dependencies | `MOD-A-014`; `MOD-A-002` (SAG build); `MOD-A-004` (`IF-005` validation); `MOD-A-012` (`IF-007` persist $G_T$, ledger, and transfer lineage) `[REQUIREMENT]` |
| Invariants | `INV-CDAT-001` (mandatory reset to `Unverified`); `INV-CDAT-003` (every source invariant has an explicit disposition in $\kappa$); `INV-VER-001` (states remain exactly `{Verified, Tested, Unverified, Rejected}`) `[REQUIREMENT]` |
| Failure modes | `CDAT-ERR-ADAPT-MISSING-PRIMITIVE`; `CDAT-ERR-ADAPT-SAG-INVALID` (`MOD-A-004` failure); `CDAT-ERR-ADAPT-UNCLASSIFIED-CONSTRAINT`; `CDAT-ERR-ADAPT-STATE-LEAK` (attempted inheritance of `Verified`/`Tested`) `[PROPOSED]` |
| Recovery | Abort adaptation, preserve lineage record with `ADAPTATION_FAILED` + failure reason in repository for DSM (`RC-004`); never persist invalid `SAGObject` as valid `[REQUIREMENT]` |
| Verification obligations | Negative test asserting `Verified` source SAG produces `Unverified` target SAG (`INV-CDAT-001`); confirm `INCOMPATIBLE` MVC `INV-FEAS` never leaks into $G_T$; confirm `MOD-A-004` rejects malformed $G_T$ `[PROPOSED]` |
| Traceability | `RC-003`, `RC-004`, `MOD-A-015` `[PROPOSED]`, `IF-030` `[PROPOSED]`, `INV-CDAT-001`, `INV-CDAT-003`, `INV-VER-001`, `OQ-034`, `OQ-036` |

### 12.6.3 Mandatory reset rule (pseudocode, ≤15 lines)

`CODE-ADJACENT: CONTRACT ONLY`

```text
REQUIRE mapping.status == "PROPOSED_FOR_ADAPTATION"
REQUIRE all source invariants classified in constraint_ledger
target_sag = build_target_sag(mapping, constraint_ledger, target_domain_spec)
target_sag.genome_id = mint_new_id()
target_sag.lineage = { parent_source_genome_id: source.genome_id, transfer_id, kind: "CDAT_TRANSFER" }
target_sag.verification_state = "Unverified"   // NEVER copy source.verification_state
target_sag.verification_scope = null
IF NOT MOD_A_004.validate(target_sag).is_valid:
    repo_append_failure(transfer_id, "CDAT-ERR-ADAPT-SAG-INVALID")
    RETURN "ADAPTATION_FAILED"
repo_append(target_sag, constraint_ledger, transfer_assumptions, target_obligation_stubs)
RETURN "ADAPTED_UNVERIFIED"
```

---

## 12.7 Transfer assumptions, independent validation & rejection criteria

### 12.7.1 Mandatory transfer assumptions ledger

Every transfer attempt must explicitly attach falsifiable assumptions in `transfer_assumptions[]`:
- **Structural assumptions:** e.g., target instance graph is a finite DAG (no cyclic precedences). `[PROPOSED]`
- **Domain assumptions:** e.g., deterministic positive processing times $p_j > 0$, non-preemption, single vs. parallel machine capacity (`OQ-033`). `[PROPOSED]`
- **Objective-alignment assumptions:** e.g., source greedy priority heuristic correlates meaningfully with target objective $f_T$ (explicitly unverified until `EXP-004`). `[PROPOSED]`
- **Complexity assumptions:** source theoretical Big-O does **not** carry over automatically if target readiness/precedence checks change per-step cost. `[REQUIREMENT]`

### 12.7.2 Independent target-domain validation (`MOD-A-009` reuse)

`[REQUIREMENT]` Validation uses **only** target-domain specifications and **zero** evidence carried over from $\mathcal{D}_S$. Target-domain verification obligations mirror [07_verification.md](07_verification.md) §7.3 without reusing MVC `INV-FEAS`:

| Target obligation ID `[PROPOSED]` | Scheduling check (adapted to finalized `OQ-033` variant) | Scope | Required state if failed |
|---|---|---|---|
| `OBL-STR-T-001` / `OBL-TYP-T-001` | $G_T$ passes `MOD-A-004` (§5.4 rules + target types) | `SAG` | Invalid / `Rejected` |
| `OBL-INP-T-001` | Target instance $P$ is acyclic DAG, $p_j > 0$, valid $m$ | `INSTANCE` | Abort (`EXEC-DATA` / input error) |
| `OBL-OUT-T-001` | Every task $j \in J$ scheduled exactly once with valid machine/time domain | `INSTANCE` | `Rejected` (`CE-CAND-OUT`) |
| `OBL-FEA-T-001` | Precedence ($\forall (i,j) \in P: S_j \ge S_i + p_i$) **and** no machine overlap **and** release dates (if enabled) | `INSTANCE` | `Rejected` (`CE-CAND-FEAS`) |
| `OBL-OPT-T-001` | Optional: $f_T(\sigma) = f_T(\sigma^*)$ proven by exact target solver / Z3 `Optimize` (`ASM-009`) | `INSTANCE` | Not optimal (do not reject feasible schedule) |
| `OBL-TRM-T-001` / `OBL-SAF-T-001` | Bounded termination & sandbox isolation (`MOD-A-011`) | `INSTANCE` | Per `OQ-018` / `INV-EXEC-*` (never reject on infra fault) |

### 12.7.3 Verification state transitions for transferred candidates

| Event | From state | To state | Condition |
|---|---|---|---|
| `MOD-A-015` adapts $G_S \to G_T$ | *(none — new `genome_id`)* | **`Unverified`** | Mandatory regardless of $G_S$ state (`INV-CDAT-001`) `[REQUIREMENT]` |
| Target tests pass (no discharged mandatory proof) | `Unverified` | `Tested` | Target `MOD-A-009` empirical checks pass (`T1` analog) `[REQUIREMENT]` |
| All mandatory target obligations discharged (for declared scope) | `Unverified` / `Tested` | `Verified` | Exact target `verification_scope` tag attached (`T3`/`T4` analog) `[REQUIREMENT]` |
| Target counterexample violates mandatory target obligation | `Unverified` / `Tested` *(or `Verified` per `OQ-017`)* | **`Rejected`** | `CounterexampleRecord` linked to $G_T$; parent $G_S$ **never** mutated `[REQUIREMENT]` |
| Target solver `UNKNOWN`/`TIMEOUT`/`MALFORMED` or `CE-INFRA-*` | `Unverified` / `Tested` | *Unchanged* | Never reject on inconclusive solver or infra error (`INV-VER-003`) `[REQUIREMENT]` |

### 12.7.4 Transfer rejection criteria & DSM negative-knowledge preservation

`[REQUIREMENT]` A **transfer hypothesis** (distinct from a single candidate's `verification_state`) is formally marked `TRANSFER_REJECTED` when **any** condition holds:

1. **Mapping rejection:** No consistent mapping covers mandatory target concepts (`CDAT-ERR-MAP-*`). `[PROPOSED]`
2. **Adaptation rejection:** Constructed $G_T$ fails `MOD-A-004` structural validation or leaks incompatible source constraints (`CDAT-ERR-ADAPT-*`). `[REQUIREMENT]`
3. **Feasibility / correctness rejection:** $G_T$ fails target `OBL-OUT-T-001` or `OBL-FEA-T-001` with a confirmed target counterexample across target instances. `[REQUIREMENT]`
4. **Empirical rejection (`EXP-004`):** $G_T$ (or CDAT-seeded discovery) fails to meet pre-registered `OQ-003` criteria — e.g., fails to beat cold-start target-domain discovery or matched target baselines, or search overhead offsets any benefit. `[REQUIREMENT]`

**DSM linkage (`RC-004`):** Every rejected mapping, adaptation failure, or failed `EXP-004` transfer is **appended immutably** to `MOD-R-001` with `{transfer_id, source_domain, target_domain, source_pattern_id, mapping_id, rejection_stage, rejection_reason_code, counterexample_ref?, eval_record_ref?}` so Person 5's DSM (`13_dsm_sadc.md`) can avoid repeating known-dead transfer paths (`[PROPOSED]`).

---

## 12.8 `EXP-004` handoff specification (unblocking `14_experiment_program.md` §14.5 & `OQ-003`)

`[PROPOSED]` Complete handoff table for **Phase 3 (Person 3)** to finalize `EXP-004` inside `experiments/exp_004_cross_domain_transfer/` once `OQ-003`, `OQ-033`, `OQ-037`, and `OQ-019` are resolved. No experiments have been run; all projected outcomes remain **`EXPECTED_RESULT`**.

| `EXP-004` dimension | Specification for Person 3 | Evidence status |
|---|---|---|
| **Research question** | Under matched compute budgets and independent target-domain instances, does seeding discovery in `domains/scheduling/` with CDAT-transferred patterns from `graph_optimization.minimum_vertex_cover` improve target-domain discovery efficiency or feasible solution quality relative to cold-start discovery and established scheduling baselines? | `[PROPOSED]` |
| **Hypotheses** | **$H_0$:** CDAT-transferred candidates/seeds show no statistically significant improvement in target-domain feasibility rate, verified discovery rate, search time-to-feasible/quality, or solution quality over cold-start target discovery under equal budgets.<br>**$H_1$:** CDAT-transferred candidates/seeds achieve statistically defensible improvement on ≥1 pre-registered primary metric without violating target feasibility or exceeding matched budgets *(projected outcome status: **`EXPECTED_RESULT`**)*. | `[PROPOSED]` |
| **Independent variables** | Search condition: (1) **CDAT-seeded** (patterns from `MOD-A-013..015`), (2) **Cold-start target discovery** (no transfer — primary ablation control), (3) **Random-transfer / scrambled-mapping negative control** *(optional, tests whether improvement is truly structural vs. extra seeding)*, (4) **Target-domain baselines** (`BL-SCH-*` below). | `[PROPOSED]` |
| **Dependent variables & metrics** | 1. **Transfer success rate** (fraction of transfer attempts reaching target `Tested`/`Verified` feasible **and** beating threshold — defined cleanly once `OQ-003` closes)<br>2. **Target-domain feasibility rate** (`MET-COR-001` analog for `OBL-FEA-T-001`)<br>3. **Target verified discovery rate** (`MET-DSC-003b` analog per exact `verification_scope`)<br>4. **Search time** (wall-clock & CPU-ms to first feasible and to best incumbent, **including** CDAT extraction/mapping/adaptation overhead!)<br>5. **Solution quality** ($f_T(\sigma)$ raw, relative % vs. target baseline, and optimality gap `MET-COR-004` analog **only** where exact optimum proven)<br>6. **Number of useful transferred structures** (distinct `motif_id`s appearing in non-dominated target Pareto front candidates). | `[PROPOSED]` |
| **Controlled variables & parity** | Identical target instances & held-out splits, hardware/OS (`OQ-014`), `MOD-A-011` resource limits & timeouts (`OQ-021`), random seed lists, total budget unit **including CDAT transfer overhead** (`OQ-023` parity), pre-registered config frozen in `MOD-R-001` (`ASM-014`). | `[REQUIREMENT]` |
| **Target-domain datasets** | **Not specified in source.** Proposed candidates: (a) deterministic synthetic DAG scheduling instances across density/size tiers (seeded), (b) public benchmark suites matching finalized `OQ-033` variant (e.g., PSPLIB if RCPSP, or standard precedence DAG suites if Option A/B) — pinned by hash/version/split (`dev` / `validation` / `held_out_test`). | `[OPEN QUESTION: OQ-037]` |
| **Target-domain baselines (`BL-SCH-*`)** | **Proposed (dependent on `OQ-033`):** `BL-SCH-001` Topological-order FIFO (sanity baseline); `BL-SCH-002` Classical dispatch/list-scheduling heuristic (e.g., WSPT / Critical-Path / LPT matching finalized variant); `BL-SCH-003` Local-search/metaheuristic on valid schedules; `BL-SCH-004` Exact MILP/CP solver (proven optimum **only** when solver reports `OPTIMAL`; otherwise `null`/`NOT_COMPUTABLE` per `ASM-011`). | `[PROPOSED]` (`OQ-033`) |
| **Statistical method** | Reuse `docs/design/08_evaluation_benchmarking.md` §8.6 & `14_experiment_program.md` §14.9 (`OQ-019` remains `OPEN`): paired matched `(instance_id, seed)` comparisons, descriptive stats (mean ± SD and median + IQR), CIs, effect sizes, multiple-comparison correction, explicit timeout right-censoring (no silent drops). | `[PROPOSED]` (`OQ-019`) |
| **Success criteria (`OQ-003` proposal)** | **Both** mandatory for "transfer success" on the tested pair `(MVC → scheduling)`: (1) `TARGET_VERIFIED` or `Tested` feasibility discharged independently under $\mathcal{D}_T$ (never structural score alone), **AND** (2) statistically defensible advantage over cold-start target discovery (and competitive/superior Pareto position vs. `BL-SCH-*`) on held-out instances under equal budget **including CDAT overhead**. *Must still be explicitly bounded to the single tested domain pair — zero universal generalization claim.* | `[PROPOSED]` (`OQ-003`) |
| **Failure criteria** | Any of: (a) zero adapted candidates pass target feasibility (`OBL-FEA-T-001`); (b) CDAT overhead erases search savings; (c) cold-start or simple dispatch `BL-SCH-002` dominates on held-out instances; (d) gains vanish under scrambled-mapping control; (e) evaluation depends on unpinned hardware/splits or leaked source evidence. | `[REQUIREMENT]` |
| **Threats to validity** | `TV-CDAT-001` Source→target data leakage / tuning on held-out target set; `TV-CDAT-002` Cherry-picked domain pair (overfitting to graph-like scheduling); `TV-CDAT-003` Hidden CDAT transfer compute cost omitted from budget; `TV-CDAT-004` Unfair weak target baselines; `TV-CDAT-005` Generalization fallacy from single pair `(MVC → scheduling)`; `TV-CDAT-006` Mistaking `structural_similarity_prefilter` for semantic validity. | `[REQUIREMENT]` |
| **Required repository artifacts** | Frozen target `DomainSpec`, `PatternExtractionBundle`, `TransferMappingHypothesis`, `ConstraintTransferLedger`, target `SAGObject` (`Unverified` initial snapshot), target `VerificationEvidenceBundle` / `CounterexampleRecord`, target `EvaluationRecord` (`BL-SCH-*` + CDAT + cold-start), pre-registered `EXP-004` config & hashes, negative-knowledge failure records (`RC-004`). | `[REQUIREMENT]` |

---

## 12.9 Open questions, assumptions introduced, and traceability

### New proposed interfaces (`IF-028`..`IF-030`)

| Interface ID | Contract name | Provider | Consumer | Status |
|---|---|---|---|---|
| `IF-028` | `CDATFeatureExtract` | `MOD-A-013` `[PROPOSED]` | System A Orchestrator / `MOD-A-014` | `[PROPOSED]` |
| `IF-029` | `CDATStructuralMap` | `MOD-A-014` `[PROPOSED]` | System A Orchestrator / `MOD-A-015` | `[PROPOSED]` |
| `IF-030` | `CDATDomainAdapt` | `MOD-A-015` `[PROPOSED]` | System A Orchestrator | `[PROPOSED]` |

### Open questions (`OQ-033`+ introduced here; existing OQs referenced)

| ID | Question | Affected module / section | Owner | Status |
|---|---|---|---|---|
| `OQ-033` | **Concrete target scheduling formulation:** Option A ($1 \mid \text{prec} \mid \sum w_j C_j$), Option B ($P_m \mid \text{prec} \mid C_{\max}$), or Option C (RCPSP), plus determinism, release dates, and preemption rules? | `domains/scheduling/`, `MOD-A-014`, `EXP-004` §12.2.3, §12.8 | Phase 4 + Phase 3 | `OPEN` |
| `OQ-034` | **Formal ID registration for `prometheus/transfer/`:** confirm `MOD-A-013`..`015` in `04_module_register.md` (Phase 5 consolidation) as post-MVP System A modules (or single grouped module)? | `04_module_register.md`, §12.3, §12.5, §12.6 | Phase 4 + Phase 5 + Taha | `OPEN` |
| `OQ-035` | **Structural similarity pre-filter metric:** which graph/SAG similarity measure (e.g., typed subgraph isomorphism, WL-kernel, motif-histogram distance) serves strictly as the Layer-1 pre-filter (`INV-CDAT-004`)? | `MOD-A-014` §12.4, §12.5 | Phase 4 | `OPEN` |
| `OQ-036` | **Target-domain scheduling primitive library:** what minimal typed `N-OP` primitive set (e.g., topological readiness queue, machine-slot selector, precedence check) is authorized for `MOD-A-015` adaptation without leaking arbitrary source code strings? | `MOD-A-015` §12.6, `OQ-010`, `OQ-011` | Phase 4 + Phase 2 + Taha | `OPEN` |
| `OQ-037` | **Target-domain scheduling benchmark datasets & difficulty tiers:** which public suites and/or seeded DAG generators form `EXP-004`'s `dev`/`validation`/`held_out_test` splits? | `EXP-004` §12.8 | Phase 3 + Phase 4 | `OPEN` |
| `OQ-038` | **Multi-pair generalization bar:** how many distinct, non-isomorphic `(source, target)` domain pairs are required beyond `EXP-004` before any claim of *general* cross-domain transfer capability can be made? | `RC-003`, `EXP-004` §12.0, §12.8 | Phase 4 + Phase 3 + PI | `OPEN` |

*Referenced existing OPEN questions:* `OQ-001` / `OQ-012` (mapping proof obligations), `OQ-003` (CDAT transfer-success criteria — **proposed resolution supplied in §12.8 pending Phase 3 sign-off**), `OQ-004` (DSM retrieval policy), `OQ-010` / `OQ-011` (SAG grammar & type system), `OQ-014` (hardware env), `OQ-015` (interface versioning), `OQ-017` (downward revocation `T6`/`T7`), `OQ-018` (non-termination policy), `OQ-019` (statistical protocol), `OQ-021` (resource limits), `OQ-023` (budget parity unit).

### Assumptions introduced (`ASM-020`+)

| ID | Assumption | Scope | Status |
|---|---|---|---|
| `ASM-020` | `prometheus/transfer/` resides inside post-MVP System A under proposed IDs `MOD-A-013`..`015`, reading System B hypotheses strictly via `MOD-A-012` / `MOD-R-001` | Section 12 | Active |
| `ASM-021` | Target-domain scheduling instances used in `EXP-004` are finite DAGs (no cyclic precedence constraints); cyclic dependency graphs are rejected at `OBL-INP-T-001` | `domains/scheduling/`, `EXP-004` | Active |
| `ASM-022` | A target-domain exact solver (MILP/CP) exists or can be configured for small instances if `OBL-OPT-T-001` / optimality gap is reported; otherwise optimality remains `NOT_COMPUTABLE` (`ASM-011`) | `EXP-004` §12.7.2, §12.8 | Active |
| `ASM-023` | Positive transfer gains demonstrated on `(MVC → scheduling)` do not generalize to unrelated domains (e.g., continuous optimization, distributed consensus) without independent experiments | `RC-003`, `EXP-004` | Active |

*Referenced existing active assumptions:* `ASM-004` (write-exclusive ownership), `ASM-007` (stable module IDs), `ASM-009` (optimality certificate), `ASM-010`/`ASM-013` (environment-bound timings), `ASM-011` (heuristics not optimal), `ASM-014` (pre-registration frozen).

### Traceability

- **Requirements:** `REQ-ARCH-001`, `REQ-MVC-001` (source domain only)
- **Research contributions:** `RC-001` (SAG foundation), `RC-003` (CDAT — primary owner), `RC-004` (DSM negative-knowledge & transfer lineage feed)
- **Modules:** Existing `MOD-A-002`, `MOD-A-004`, `MOD-A-009`, `MOD-A-010`, `MOD-A-011`, `MOD-A-012`, `MOD-B-004` (read-only hypothesis origin via repo), `MOD-B-006`, `MOD-R-001`..`MOD-R-005`; proposed `MOD-A-013`, `MOD-A-014`, `MOD-A-015`
- **Interfaces:** Existing `IF-002`, `IF-004`, `IF-005`, `IF-007`, `IF-008`, `IF-011`, `IF-012`, `IF-013`, `IF-014`, `IF-015`, `IF-016`, `IF-017`, `IF-018`, `EXT-005`; proposed `IF-028`, `IF-029`, `IF-030`
- **Invariants:** Existing `INV-FEAS` (source MVC only — marked `INCOMPATIBLE` for direct scheduling transfer), `INV-TYPE`, `INV-TERM`, `INV-OUTPUT`, `INV-RA-001`, `INV-RA-002`, `INV-VER-001`, `INV-VER-003`, `INV-EVAL-001`..`005`, `INV-EXEC-*`; introduced `INV-CDAT-001` (`Unverified` reset), `INV-CDAT-002` (read-only extraction), `INV-CDAT-003` (explicit constraint/residue ledger), `INV-CDAT-004` (structural similarity pre-filter only), `INV-CDAT-005` (no silent omission of target concepts), `INV-CDAT-006` (no generalization from single experiment)
- **Proof obligations (`PO`):** Target-domain obligation stubs `OBL-STR-T-001`, `OBL-TYP-T-001`, `OBL-INP-T-001`, `OBL-OUT-T-001`, `OBL-FEA-T-001`, `OBL-OPT-T-001`, `OBL-TRM-T-001`, `OBL-SAF-T-001` (`[PROPOSED]`, independent of MVC obligations)
- **Experiments:** `EXP-004` (handoff specification §12.8; status progresses from `BLOCKED (Section 12)` to `AWAITING OQ-003 / OQ-033 / OQ-037 / OQ-019 SIGN-OFF`)
- **Decisions:** `DEC-001` (referenced context only; no new `DEC-*` closed — `OQ-003` awaits joint Phase 4 + Phase 3 sign-off)
