# Section 10 — Knowledge and Data Model

**Section owner:** Phase 5 (Person 5)
**Status:** Phase 5 design specification (aligned with frozen Phase 1–4 contracts)
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`
**Contract note:** `CODE-ADJACENT: CONTRACT ONLY` — logical entity definitions, schemas, lifecycle rules, and repository mappings only. No database DDL or runnable code is provided here.

---

## 10.1 Purpose and architectural invariants

`[REQUIREMENT]` This section defines the canonical logical **Knowledge and Data Model** stored inside the **Shared Knowledge and Experiment Repository** (`MOD-R-001..005`), serving as the **sole permitted communication boundary** between System A (Algorithm Discovery Engine) and System B (Research Intelligence).

It consolidates and normalizes all artifact types introduced across:
- **Phase 1 (frozen):** Problem Specification, SAG, Lineage, Verification State (`03_subsystem_decomposition.md`, `04_module_register.md`, `05_sag_formal_specification.md`).
- **Phase 2:** Candidate Synthesis, Mutation Proposals, PCSM Decisions, Proof Obligations (`06_evolution_and_pcsm.md`, `DEC-001`).
- **Phase 3:** Verification Evidence, Counterexamples, Evaluation Records, Execution Results, Benchmarks, Observability Events (`07_verification.md`, `08_evaluation_benchmarking.md`, `09_execution_safety.md`, `14_experiment_program.md`, `15_observability_reproducibility.md`).
- **Phase 4:** System B Research Artifacts (`11_research_intelligence.md` §11.10) and CDAT Transfer Artifacts (`12_cdat.md`).
- **Phase 5 (this phase):** DSM Memory Records & Indexes, SADC Control Policies & Adaptation Decisions (`13_dsm_sadc.md`).

### Architectural data invariants

| Invariant ID | Statement | Enforcing module |
|---|---|---|
| `INV-DM-001` | Every persisted entity carries `artifact_id`, `schema_id`, `schema_version`, `version`, `owner_system`, `created_at_utc`, and `integrity_hash`. | `MOD-R-001`, `MOD-R-002`, `MOD-R-005` |
| `INV-DM-002` | Write ownership is exclusive to the owning system (`ASM-004`). System B cannot create or mutate System A entities; System A cannot create or mutate System B entities. | `MOD-R-004` (`IF-009`), `MOD-A-012`, `MOD-B-006` |
| `INV-DM-003` | Immutable append-only entities (verification evidence, counterexamples, evaluation records, execution results, audit events, negative-knowledge records) are **never** updated in place or silently deleted. | `MOD-R-001`, `MOD-R-002`, `MOD-R-005` |
| `INV-DM-004` | Verification states remain strictly `{Verified, Tested, Unverified, Rejected}` (frozen Phase 1 contract). No entity may invent alternate verification state names. | `MOD-R-005`, `MOD-A-009` |
| `INV-DM-005` | Every entity referencing an external artifact or parent version does so by immutable `(artifact_id, version)` or content hash (`integrity_hash`), never by mutable "latest" pointer alone. | `MOD-R-003` |
| `INV-DM-006` | `EXPECTED_RESULT` / hypothesis entities remain strictly typed and distinguished from observed `EvaluationRecord` / `VerificationEvidenceBundle` entities. | `MOD-B-006`, `MOD-R-005` |

---

## 10.2 Entity-relationship overview

```mermaid
erDiagram
    ProblemSpecification ||--o{ SAGObject : "governs"
    ProblemSpecification ||--o{ BenchmarkDataset : "instantiates"
    SAGObject ||--o{ SAGObject : "parent_lineage"
    SAGObject ||--o{ MutationProposal : "mutated_by"
    MutationProposal ||--o| PCSMDecision : "evaluated_by"
    PCSMDecision ||--o{ ProofObligation : "generates"
    SAGObject ||--o{ ExecutableArtifact : "mapped_via_IF006"
    SAGObject ||--o{ VerificationEvidenceBundle : "verified_by"
    VerificationEvidenceBundle ||--o{ CounterexampleRecord : "records"
    ExecutableArtifact ||--o{ ExecutionResult : "executed_in"
    SAGObject ||--o{ EvaluationRecord : "benchmarked_in"
    BenchmarkDataset ||--o{ EvaluationRecord : "used_in"
    EvaluationRecord ||--o{ DSMMemoryEntry : "indexed_by"
    VerificationEvidenceBundle ||--o{ DSMMemoryEntry : "indexed_by"
    CounterexampleRecord ||--o{ DSMMemoryEntry : "negative_knowledge"
    DSMMemoryEntry ||--o{ SADCAdaptationEvent : "informs"
    TransferMappingHypothesis ||--o{ SAGObject : "adapts_to_Unverified"
    TransferMappingHypothesis ||--o{ DSMMemoryEntry : "transfer_history"
    StructuredResearchQuery ||--o{ ResearchDocumentArtifact : "retrieves"
    ResearchDocumentArtifact ||--o{ ExtractedClaimArtifact : "yields"
    ExtractedClaimArtifact ||--o{ ResearchGapArtifact : "supports"
    ResearchGapArtifact ||--o{ HypothesisArtifact : "motivates"
    HypothesisArtifact ||--o{ ExperimentProposalArtifact : "operationalizes"
    HypothesisArtifact ||--o{ TransferMappingHypothesis : "informs_via_repo"
```

---

## 10.3 Common repository envelope

All persisted entities in `MOD-R-001` share the following base envelope (`[PROPOSED]` pending `OQ-015` schema versioning and `OQ-024` ID format):

| Field | Type | Required | Description |
|---|---|---|---|
| `artifact_id` | `Identifier` | Yes | Globally unique canonical ID (`OQ-024`; proposed time-ordered ULID/UUIDv7 with type prefix, e.g., `sag_...`, `ev_...`, `dsm_...`) |
| `schema_id` | `String` | Yes | Logical entity type identifier (e.g., `prometheus.sag.v1`) |
| `schema_version` | `SemVer` | Yes | Semantic version of the entity schema (`OQ-015`) |
| `artifact_version` | `Integer` | Yes | Monotonically increasing version number for this logical lineage ($\ge 1$) |
| `owner_system` | `Enum` | Yes | `SYSTEM_A` \| `SYSTEM_B` \| `SHARED_REPO` |
| `producer_module` | `ModuleID` | Yes | e.g., `MOD-A-002`, `MOD-A-009`, `MOD-B-003`, `MOD-A-016` |
| `created_at_utc` | `ISO8601Timestamp` | Yes | Coarse wall-clock UTC timestamp (`ASM-015`) |
| `correlation_id` | `Identifier` | Yes | Cross-module causal trace ID (`docs/design/15_observability_reproducibility.md` §15.5) |
| `parent_refs` | `ArtifactRef[]` | Yes | Immutable `(artifact_id, artifact_version, integrity_hash)` links |
| `mutability_class` | `Enum` | Yes | `IMMUTABLE_APPEND` \| `VERSIONED_LINEAGE` |
| `integrity_hash` | `SHA256Digest` | Yes | Content digest computed over canonical serialized payload (`MOD-R-005`) |
| `evidence_tag` | `Enum` | Optional | `OBSERVED` \| `PROVEN` \| `TESTED` \| `UNVERIFIED` \| `EXPECTED_RESULT` \| `HYPOTHESIS` |

---

## 10.4 Canonical entity catalog

### 10.4.1 System A — Core discovery, verification, evaluation & execution entities

| Entity (`schema_id`) | Owner | Mutability | Primary key / key fields | Source spec |
|---|---|---|---|---|
| `ProblemSpecification` (`prometheus.problem_spec`) | `SYSTEM_A` (`MOD-A-001`) | `VERSIONED_LINEAGE` | `problem_id`, `domain_id` (`mvc` for MVP), `input_schema`, `output_schema`, `objective_expr`, `constraints[]` | §0.3, `MOD-A-001` |
| `SAGObject` (`prometheus.sag`) | `SYSTEM_A` (`MOD-A-002`/`003`) | `VERSIONED_LINEAGE` | `genome_id`, `node_records[]`, `edge_records[]`, `type_information`, `invariant_references[]`, `complexity_annotations`, `provenance`, `lineage`, `verification_state` (`Verified`\|`Tested`\|`Unverified`\|`Rejected`), `serialisation_version` | §5.10 (frozen) |
| `MutationProposal` (`prometheus.mutation_proposal`) | `SYSTEM_A` (`MOD-A-007`) | `IMMUTABLE_APPEND` | `proposal_id`, `parent_genome_id`, `secondary_parent_genome_id?`, `operator_id`, `structural_diff`, `random_seed` | §6, `MOD-A-007` |
| `PCSMDecision` (`prometheus.pcsm_decision`) | `SYSTEM_A` (`MOD-A-008`) | `IMMUTABLE_APPEND` | `decision_id`, `proposal_id`, `parent_genome_id`, `decision` (`Accepted`\|`Rejected`\|`Unresolved`), `affected_invariants[]`, `obligation_refs[]`, `solver_evidence_refs[]`, `resulting_genome_id?` | §6.6, `DEC-001`, `MOD-A-008` |
| `ProofObligation` (`prometheus.proof_obligation`) | `SYSTEM_A` (`MOD-A-008`/`009`) | `IMMUTABLE_APPEND` | `obligation_id`, `genome_id`, `invariant_id`, `encoding_format` (`SMT-LIB2` per `DEC-001`), `encoding_digest`, `status` (`DISCHARGED`\|`VIOLATED`\|`UNRESOLVED`\|`DEFERRED`), `scope` | §5.6, §6.6, §7.3 |
| `ExecutableArtifact` (`prometheus.executable`) | `SYSTEM_A` (`MOD-A-005`) | `IMMUTABLE_APPEND` | `executable_id`, `source_genome_id`, `target_env_spec`, `mapping_evidence_ref`, `mapping_status` (`UNVERIFIED_MAPPING` until `OQ-012` resolved) | §5.11, `IF-006` |
| `VerificationEvidenceBundle` (`prometheus.verification_evidence`) | `SYSTEM_A` (`MOD-A-009`) | `IMMUTABLE_APPEND` | `bundle_id`, `genome_id`, `verification_state`, `verification_scope`, `obligation_summary`, `solver_version`, `solver_outcome` (`SAT`\|`UNSAT`\|`UNKNOWN`\|`TIMEOUT`\|`MALFORMED`), `counterexample_refs[]` | §7, `IF-013` |
| `CounterexampleRecord` (`prometheus.counterexample`) | `SYSTEM_A` (`MOD-A-009`) | `IMMUTABLE_APPEND` | `counterexample_id`, `genome_id`, `obligation_id`, `failure_class` (`CE-CAND-*` \| `CE-INFRA-*`), `witness_instance_ref`, `witness_output_ref` | §7.7, `IF-014` |
| `ExecutionResult` (`prometheus.execution_result`) | `SYSTEM_A` (`MOD-A-011`) | `IMMUTABLE_APPEND` | `execution_id`, `request_id`, `genome_id`, `executable_id`, `isolation_profile_id`, `environment_fingerprint`, `terminal_state`, `exit_status`, `stdout_ref`, `stderr_ref`, `resource_measurements`, `failure_code` (`EXEC-CAND-*`\|`EXEC-CTRL-*`\|`EXEC-INFRA-*`), `cleanup_status` | §9, `IF-019` |
| `BenchmarkDataset` (`prometheus.benchmark_dataset`) | `SYSTEM_A` (`MOD-A-010`) | `IMMUTABLE_APPEND` | `dataset_id`, `domain_id`, `split` (`dev`\|`validation`\|`held_out_test`), `tier`, `generator_config`, `dataset_hash`, `instance_count` | §8.3, `OQ-013`, `OQ-020` |
| `EvaluationRecord` (`prometheus.evaluation_record`) | `SYSTEM_A` (`MOD-A-010`) | `IMMUTABLE_APPEND` | `evaluation_id`, `experiment_id?`, `genome_id`, `dataset_ref`, `environment_ref`, `seed`, `verification_state_snapshot`, `metrics` (`MET-*`), `optimality_gap_status` (`COMPUTED`\|`NOT_COMPUTABLE`), `failure_codes[]` | §8.5, `IF-016`, `INV-EVAL-001..005` |
| `ObservabilityEvent` (`prometheus.obs_event`) | `SHARED_REPO` / `SYSTEM_A` | `IMMUTABLE_APPEND` | `event_id`, `correlation_id`, `event_type`, `severity`, `module_id`, `payload_summary`, `causal_parent_event_id?` | §15.5, `OQ-024`, `OQ-025` |

### 10.4.2 System A (post-MVP) — CDAT transfer entities (`12_cdat.md`)

| Entity (`schema_id`) | Owner | Mutability | Key fields | Source spec |
|---|---|---|---|---|
| `PatternExtractionBundle` (`prometheus.cdat.pattern_bundle`) | `SYSTEM_A` (`MOD-A-013` `[PROPOSED]`) | `IMMUTABLE_APPEND` | `pattern_id`, `source_genome_id`, `source_domain_id`, `motif_signature`, `abstract_control_flow`, `invariant_refs[]` | §12.4, `IF-028` |
| `TransferMappingHypothesis` (`prometheus.cdat.mapping`) | `SYSTEM_A` (`MOD-A-014` `[PROPOSED]`) | `VERSIONED_LINEAGE` | `transfer_id`, `source_pattern_id`, `target_domain_id`, `concept_map`, `structural_similarity_prefilter`, `status` (`PROPOSED_FOR_ADAPTATION`\|`TRANSFER_REJECTED`\|`ADAPTED_UNVERIFIED`) | §12.5, `IF-029` |
| `ConstraintTransferLedger` (`prometheus.cdat.constraint_ledger`) | `SYSTEM_A` (`MOD-A-014`/`015` `[PROPOSED]`) | `IMMUTABLE_APPEND` | `ledger_id`, `transfer_id`, `source_invariants_classified[]` (`PRESERVED`\|`REMAPPED`\|`INCOMPATIBLE`\|`DROPPED_WITH_OBLIGATION`), `transfer_assumptions[]`, `target_obligation_stubs[]` | §12.6, §12.7 |

### 10.4.3 System B (post-MVP) — Research Intelligence entities (`11_research_intelligence.md` §11.10, resolves `OQ-032` logical normalization)

| Entity (`schema_id`) | Owner | Mutability | Key fields | Source spec |
|---|---|---|---|---|
| `StructuredResearchQuery` (`prometheus.ri.query`) | `SYSTEM_B` (`MOD-B-001`) | `IMMUTABLE_APPEND` | `query_id`, `topic`, `concepts[]`, `depth`, `mode` (e.g., `literature_survey`, `investigate_patent_potential`), `ambiguity_flags[]` | §11.2, §11.10, `IF-021` |
| `ResearchDocumentArtifact` (`prometheus.ri.document`) | `SYSTEM_B` (`MOD-B-002`) | `IMMUTABLE_APPEND` | `doc_id`, `source_provider`, `external_id` (DOI/arXiv/patent ID), `retrieval_timestamp_utc`, `content_hash`, `dedup_status` (`UNIQUE`\|`POSSIBLE_DUPLICATE`), `license_or_access_tag` | §11.4, `IF-022`, `EXT-004` |
| `ExtractedClaimArtifact` (`prometheus.ri.claim`) | `SYSTEM_B` (`MOD-B-003`) | `IMMUTABLE_APPEND` | `claim_id`, `doc_ref`, `claim_kind` (`METHOD`\|`RESULT`\|`LIMITATION`\|`DATASET`), `span_ref`, `is_interpretation` (`Boolean`), `ocr_confidence_tag?`, `quarantine_status?` | §11.6, `IF-023` |
| `ComparisonMatrix` (`prometheus.ri.comparison`) | `SYSTEM_B` (`MOD-B-004`) | `IMMUTABLE_APPEND` | `matrix_id`, `claim_refs[]`, `dimensions[]`, `compatibility_badges[]` (`COMPATIBLE`\|`INCOMPATIBLE_CONDITIONS`\|`INSUFFICIENT_EVIDENCE`) | §11.7, `IF-024` |
| `ResearchGapArtifact` (`prometheus.ri.gap`) | `SYSTEM_B` (`MOD-B-004`) | `VERSIONED_LINEAGE` | `gap_id`, `statement`, `supporting_claim_refs[]`, `evidence_status` (`TENTATIVE`\|`HUMAN_REVIEWED`), `contradictions[]` | §11.7, `IF-024` |
| `HypothesisArtifact` (`prometheus.ri.hypothesis`) | `SYSTEM_B` (`MOD-B-004`) | `VERSIONED_LINEAGE` | `hypothesis_id`, `statement`, `falsification_conditions[]`, `testability_criteria`, `review_gate_status` (`READY_FOR_REVIEW`\|`HUMAN_APPROVED`) | §11.8, `IF-025`, `ASM-014` |
| `ExperimentProposalArtifact` (`prometheus.ri.exp_proposal`) | `SYSTEM_B` (`MOD-B-004`) | `VERSIONED_LINEAGE` | `proposal_id`, `hypothesis_ref`, `proposed_baselines[]`, `expected_result_label` (`EXPECTED_RESULT`), `review_gate_status` | §11.8, `IF-025` |
| `ResearchReportArtifact` (`prometheus.ri.report`) | `SYSTEM_B` (`MOD-B-005`) | `IMMUTABLE_APPEND` | `report_id`, `query_ref`, `sections[]`, `citation_audit_report_hash`, `expected_results_flagged` (`Boolean`), `ip_disclaimer_attached` (`Boolean`) | §11.9, `IF-026`, `OQ-026`, `OQ-031` |

> **Note (`OQ-032`):** All auxiliary System B artifacts (`StructuredResearchQuery`, `ComparisonMatrix`, `ResearchReportArtifact`) are normalized here as first-class immutable repository entities routed strictly through `MOD-B-006` (`IF-027` → `IF-007`). Physical database table layout (relational vs. document store) remains an implementation decision outside this design spec.

### 10.4.4 Phase 5 (post-MVP) — DSM & SADC entities (`13_dsm_sadc.md`)

| Entity (`schema_id`) | Owner | Mutability | Key fields | Source spec |
|---|---|---|---|---|
| `DSMMemoryEntry` (`prometheus.dsm.entry`) | `SYSTEM_A` (`MOD-A-016` `[PROPOSED]`) | `IMMUTABLE_APPEND` | `dsm_entry_id`, `entry_kind` (`DISCOVERY`\|`NEGATIVE_KNOWLEDGE`\|`MUTATION_PATTERN`\|`TRANSFER_OUTCOME`\|`FAILURE_SIGNATURE`), `domain_id`, `source_artifact_ref`, `verification_state_snapshot`, `feature_vector`, `tags[]`, `outcome_summary`, `reuse_count` | §13.3, `OQ-004` |
| `DSMQueryRecord` (`prometheus.dsm.query`) | `SYSTEM_A` (`MOD-A-016` `[PROPOSED]`) | `IMMUTABLE_APPEND` | `dsm_query_id`, `problem_domain_id`, `filter_criteria`, `retrieved_entry_refs[]`, `ranking_scores[]`, `policy_version`, `latency_ms` | §13.3.3, `OQ-004` |
| `SADCPolicyConfig` (`prometheus.sadc.policy`) | `SYSTEM_A` (`MOD-A-017` `[PROPOSED]`) | `VERSIONED_LINEAGE` | `policy_id`, `policy_kind` (`RULE_BASED`\|`BANDIT`\|`LEARNED`), `thresholds`, `min_strategy_floor_pct`, `max_shift_per_window_pct`, `cooldown_windows`, `rollback_trigger` | §13.4, `OQ-005` |
| `SADCAdaptationEvent` (`prometheus.sadc.adaptation_event`) | `SYSTEM_A` (`MOD-A-017` `[PROPOSED]`) | `IMMUTABLE_APPEND` | `adaptation_id`, `run_id`, `policy_ref`, `window_index`, `observed_metrics_snapshot`, `previous_allocation`, `new_allocation`, `triggered_rules[]`, `fallback_active` (`Boolean`), `rationale` | §13.4.4, `EXP-006` |

---

## 10.5 Repository concurrency, conflict & retention policy (`OQ-009`, `OQ-022`)

### 10.5.1 Concurrency and conflict policy (`[PROPOSED]` resolution for `OQ-009`)

| Mutability class | Applies to | Policy | Conflict handling |
|---|---|---|---|
| `IMMUTABLE_APPEND` | `VerificationEvidenceBundle`, `CounterexampleRecord`, `EvaluationRecord`, `ExecutionResult`, `PCSMDecision`, `DSMMemoryEntry`, `SADCAdaptationEvent`, `ObservabilityEvent`, System B immutable artifacts | **Option C — Append-only immutable writes** | Duplicate `artifact_id` writes are **rejected** with `REPO_ERR_DUPLICATE_ID`; existing records are never overwritten. |
| `VERSIONED_LINEAGE` | `ProblemSpecification`, `SAGObject`, `TransferMappingHypothesis`, `ResearchGapArtifact`, `HypothesisArtifact`, `SADCPolicyConfig` | **Option A — Optimistic concurrency control (OCC)** | Writer supplies `expected_parent_version`; mismatch fails closed with `REPO_ERR_VERSION_CONFLICT` requiring re-read and explicit new version creation. |

`[REQUIREMENT]` Last-write-wins (silent overwrite) is **prohibited** for all repository entities.

### 10.5.2 Retention tiers (`OQ-022`, `OQ-025`)

| Tier | Entities | MVP retention `[PROPOSED]` | Post-MVP retention `[PROPOSED]` |
|---|---|---|---|
| Tier 0 — Permanent integrity record | Digests, `SAGObject`, `VerificationEvidenceBundle`, `CounterexampleRecord`, `EvaluationRecord`, `DSMMemoryEntry`, `SADCAdaptationEvent`, `ResearchReportArtifact` | Indefinite | Indefinite (cold archive allowed if hash chain preserved) |
| Tier 1 — Bounded raw execution outputs | `ExecutionResult` raw `stdout`/`stderr` payloads | Indefinite for small MVP runs | Fixed policy window (exception: counterexample-linked outputs retained permanently) |
| Tier 2 — Operational logs | Routine `ObservabilityEvent` debug/info records | Local structured retention per `OQ-025` | Configurable TTL with hash-verified audit summary retained |

---

## 10.6 Access control matrix (`MOD-R-004`, aligned with `OQ-006`)

| Entity group | `SYSTEM_A` (`MOD-A-012`) | `SYSTEM_B` (`MOD-B-006`) | `ACT-001` Researcher | `ACT-002` Operator |
|---|---|---|---|---|
| System A core (`ProblemSpec`, `SAG`, `Verification`, `Evaluation`, `Execution`) | Read / Write | Read-only (`IF-008`, `IF-012`, `IF-017`) | Read (submit specs via UI/API) | Read (configure limits/infra) |
| CDAT transfer (`PatternBundle`, `Mapping`, `ConstraintLedger`) | Read / Write | Read-only | Read / Review | Read |
| System B artifacts (`Query`, `Document`, `Claim`, `Gap`, `Hypothesis`, `Proposal`, `Report`) | Read-only (`IF-008`) | Read / Write | Read / Approve gates | Read / Manage `EXT-004` policy |
| DSM & SADC (`DSMMemoryEntry`, `DSMQueryRecord`, `SADCPolicyConfig`, `SADCAdaptationEvent`) | Read / Write | Read-only (aggregate/provenance) | Read / Policy config | Read / Emergency disable/override |
| Integrity & audit metadata (`MOD-R-003`/`005`) | Append via repo | Append via repo | Read-only | Read-only |

---

## 10.7 Traceability

- **Requirements:** `REQ-ARCH-001`, `REQ-MVC-001`
- **Modules:** `MOD-R-001..005`, `MOD-A-001..012`, `MOD-A-013..015` `[PROPOSED]`, `MOD-A-016..017` `[PROPOSED]`, `MOD-B-001..006`
- **Interfaces:** `IF-001..020`, `IF-021..030` `[PROPOSED]`, `IF-031..036` `[PROPOSED]` (Section 13)
- **Invariants:** `INV-DM-001..006`, `INV-VER-001`, `INV-EVAL-001..005`, `INV-RA-001..002`
- **Open questions referenced / resolved proposals:** `OQ-006`, `OQ-009` (proposed resolution §10.5.1), `OQ-015`, `OQ-022`, `OQ-024`, `OQ-025`, `OQ-032` (logical normalization provided §10.4.3)
- **Assumptions referenced:** `ASM-004`, `ASM-007`, `ASM-014`, `ASM-015`
