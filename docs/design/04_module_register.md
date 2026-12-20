# Section 4 — Module-by-Module Design Specification

**Section owner:** Taha (Phase 1) — consolidates contributions from Phases 2–5  
**Module ownership:** Phase 1 owns MOD-A-001..005, MOD-A-012, MOD-R-001..005. Phase 2 owns MOD-A-006..008. Phase 3 owns MOD-A-009..011. Phase 4 owns MOD-B-001..006. Phase 5 owns Section 10 entity model and Section 18 final consolidation.  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]  
**CODE-ADJACENT: CONTRACT ONLY** for all interface contracts.

---

## 4.1 Module register overview

| Module ID | Name | Owning system | Owner phase | Status |
|---|---|---|---|---|
| MOD-A-001 | Problem Specification | System A | Phase 1 (Taha) | Detailed |
| MOD-A-002 | SAG Representation | System A | Phase 1 (Taha) | Detailed |
| MOD-A-003 | SAG Serialization | System A | Phase 1 (Taha) | Detailed |
| MOD-A-004 | SAG Validation | System A | Phase 1 (Taha) | Detailed |
| MOD-A-005 | SAG-to-Executable Mapping | System A | Phase 1 (Taha) | Detailed |
| MOD-A-006 | Candidate Synthesis | System A | Phase 2 | EXPANSION REQUIRED |
| MOD-A-007 | Evolution and Mutation | System A | Phase 2 | EXPANSION REQUIRED |
| MOD-A-008 | Proof-Constrained Structural Mutation (PCSM) | System A | Phase 2 | EXPANSION REQUIRED |
| MOD-A-009 | Verification | System A | Phase 3 | EXPANSION REQUIRED |
| MOD-A-010 | Evaluation | System A | Phase 3 | EXPANSION REQUIRED |
| MOD-A-011 | Execution Sandbox | System A | Phase 3 | EXPANSION REQUIRED |
| MOD-A-012 | System A Repository Adapter | System A | Phase 1 (Taha) | Detailed |
| MOD-B-001 | Research Query Engine | System B | Phase 4 | EXPANSION REQUIRED |
| MOD-B-002 | Literature Retrieval | System B | Phase 4 | EXPANSION REQUIRED |
| MOD-B-003 | Knowledge Extraction | System B | Phase 4 | EXPANSION REQUIRED |
| MOD-B-004 | Research Reasoning | System B | Phase 4 | EXPANSION REQUIRED |
| MOD-B-005 | Report Generation | System B | Phase 4 | EXPANSION REQUIRED |
| MOD-B-006 | System B Repository Adapter | System B | Phase 4 | EXPANSION REQUIRED |
| MOD-R-001 | Repository Core | Shared | Phase 1 (Taha) | Detailed |
| MOD-R-002 | Artifact Versioning | Shared | Phase 1 (Taha) | Detailed |
| MOD-R-003 | Provenance and Lineage | Shared | Phase 1 (Taha) | Detailed |
| MOD-R-004 | Access Control | Shared | Phase 1 (Taha) | Detailed |
| MOD-R-005 | Integrity Checking | Shared | Phase 1 (Taha) | Detailed |

[REQUIREMENT] Every module has a stable identifier. Stub entries marked **EXPANSION REQUIRED** are incomplete and must be expanded by their owning phase before the design is complete. This register is versioned; do not renumber IDs when expanding.

[REQUIREMENT] Adding a module requires: (a) new MOD ID, (b) overview row, (c) full contract block below, (d) any new [OPEN QUESTION]s added to Section 18.

---

## 4.2 System A — Phase 1 detailed module contracts

### MOD-A-001 — Problem Specification

| Field | Content |
|---|---|
| Owning system | System A |
| Purpose | Convert a human problem description into a validated structured problem specification |
| Responsibilities | Parse description; validate against formal MVC definition; assign stable problem spec ID; record provenance |
| Inputs (typed) | `ProblemDescription` (natural-language string + optional structured hints); `GraphSchema` (directed flag, vertex count bounds, edge multiplicity rules) |
| Outputs (typed) | `ProblemSpecification` record with fields: `problem_id`, `name`, `input_type`, `output_type`, `objective`, `constraints`, `metrics`, `validation_rules`, `version`, `provenance` |
| Preconditions | Researcher authenticated (ASM-002); input is syntactically parseable |
| Postconditions | Specification valid against Section 0.3 MVC formal definition; stored with version and provenance; invalid inputs rejected with explicit errors |
| Dependencies | MOD-R-001 Repository Core |
| Invariants | `INV-SPEC-001` — for MVC, constraints must include the edge-covering constraint `∀(u,v) ∈ E : u ∈ C ∨ v ∈ C`; `INV-SPEC-002` — objective must be `minimize |C|` |
| Failure modes | Malformed graph schema; missing objective; missing constraint; validation failure |
| Recovery | Return typed error list; do not persist a partially valid specification as valid |
| Verification obligations | Formal-definition check against Section 0.3; every constraint has a machine-checkable predicate where source supports it |
| Traceability | REQ-MVC-001; INV-FEAS; EXP-001; RC-001 foundation |

---

### MOD-A-002 — SAG Representation

| Field | Content |
|---|---|
| Owning system | System A |
| Purpose | Build, hold and expose a typed computational-graph representation of an algorithm |
| Responsibilities | Construct SAG objects from candidate structure; attach node/edge types, invariants, pre/postconditions, complexity annotations, provenance, lineage |
| Inputs (typed) | `CandidateStructure` (operation list + dependency hints); `ProblemSpecification` (reference to MOD-A-001 output) |
| Outputs (typed) | `SAGObject` record with `genome_id`, `nodes[]`, `edges[]`, `type_information`, `invariant_references[]`, `complexity_annotations[]`, `provenance`, `lineage`, `verification_state`, `schema_id`, `schema_version`, `serialization_version` |
| Preconditions | Valid `ProblemSpecification` exists |
| Postconditions | SAG type-consistent; every node typed; every edge connects compatible types; invariants present |
| Dependencies | MOD-A-001; MOD-A-004 |
| Invariants | `INV-TYPE`; `INV-FEAS` where applicable; every `N-OP` has all required inputs satisfied; no undeclared control cycles |
| Failure modes | Type mismatch; missing required input for an operation; undeclared control cycle |
| Recovery | Reject candidate; do not silently default types |
| Verification obligations | Well-formedness rules from Section 5.4; invariant presence |
| Traceability | RC-001 (SAG); EXP-002; Section 5.2–5.3 |

---

### MOD-A-003 — SAG Serialization

| Field | Content |
|---|---|
| Owning system | System A |
| Purpose | Serialize and deserialize SAG objects with version, lineage and provenance preserved |
| Responsibilities | Produce serialized representation; read serialized representation back into a SAGObject; check schema version compatibility; preserve lineage |
| Inputs (typed) | `SAGObject` for write; serialized record for read; `SchemaVersion` |
| Outputs (typed) | Serialized record (Section 5.10 field table); deserialized `SAGObject`; `SchemaCompatibilityReport` |
| Preconditions | For write: SAG is well-formed. For read: schema version is declared |
| Postconditions | Round-trip preserves node/edge/type/invariant/lineage fields; lineage chains remain intact |
| Dependencies | MOD-A-002 |
| Invariants | `INV-SER-001` — round-trip produces an equal SAG; `INV-SER-002` — lineage preserved across versions |
| Failure modes | Schema mismatch; missing required field; corrupted lineage reference |
| Recovery | Reject write/read; record failure with reason; do not partially write |
| Verification obligations | Round-trip tests on representative SAGs; lineage integrity check |
| Traceability | RC-001; EXP-002 |

---

### MOD-A-004 — SAG Validation

| Field | Content |
|---|---|
| Owning system | System A |
| Purpose | Determine whether a SAG satisfies the well-formedness and typing rules |
| Responsibilities | Apply typing judgments; check all well-formedness rules; return typed validation result |
| Inputs (typed) | `SAGObject` |
| Outputs (typed) | `ValidationResult` — `{is_valid: bool, violations: List<{rule_id, node_or_edge_ref, message}>}` |
| Preconditions | SAG object constructed |
| Postconditions | Every violation is referenced by rule ID; valid/invalid is an explicit boolean, never ambiguous |
| Dependencies | MOD-A-002 |
| Invariants | `INV-VAL-001` — a SAG is only marked valid if all 7 rules in Section 5.4 pass |
| Failure modes | Missing rule check; silent acceptance of invalid structure |
| Recovery | Return invalid; caller (MOD-A-002 or adapter) must not register invalid SAG as valid |
| Verification obligations | Rule-by-rule test coverage; negative tests for each rule |
| Traceability | RC-001; INV-TYPE; Section 5.4 |

---

### MOD-A-005 — SAG-to-Executable Mapping

| Field | Content |
|---|---|
| Owning system | System A |
| Purpose | Map a validated SAG to an executable candidate, recording mapping evidence |
| Responsibilities | Check every node has a declared executable correspondence; check invariants are enforced at runtime or recorded as verification obligations; produce executable reference; record mapping evidence |
| Inputs (typed) | `SAGObject` (validated); `ExecutionEnvironmentSpec` (runtime kind, allowed libraries, resource limits) |
| Outputs (typed) | `ExecutableReference`; `MappingEvidence` record linking genome ID ↔ executable ID ↔ obligation IDs |
| Preconditions | SAG is well-formed and type-consistent |
| Postconditions | Executable linked to source SAG and lineage; all invariants are either runtime-enforced or recorded as obligations; no unsupported structure silently accepted |
| Dependencies | MOD-A-002; MOD-A-004; MOD-A-011 (Execution Sandbox, Phase 3) |
| Invariants | `INV-MAP-001` — every operation node has a declared executable correspondence; `INV-MAP-002` — semantics preservation is not claimed unless the proof obligation is discharged (see OQ-012) |
| Failure modes | Unsupported node structure; missing runtime enforcement path for an invariant; mapping evidence incomplete |
| Recovery | Mapping failure produces an `Unverified` or `Rejected` status, never silent success |
| Verification obligations | Mapping-obligation check per node; evidence record present; lineage trace complete |
| Traceability | RC-001; OQ-012; Section 5.11; EXP-002 |

---

### MOD-A-012 — System A Repository Adapter

| Field | Content |
|---|---|
| Owning system | System A |
| Purpose | Enforce that all System A external communication goes through the Shared Repository |
| Responsibilities | Translate module requests into repository operations; enforce artifact ownership; enforce that no direct System A → System B or System A → private-store communication occurs |
| Inputs (typed) | `ArtifactWriteRequest`; `ArtifactReadRequest`; `ArtifactQuery` |
| Outputs (typed) | `ArtifactIdentifier`; `ArtifactRecord`; `RepositoryError` |
| Preconditions | Caller is a System A module; caller has write permission for the artifact type (MOD-R-004) |
| Postconditions | Every write is versioned and carries provenance; every read is authorized and audited |
| Dependencies | MOD-R-001..005 |
| Invariants | `INV-RA-001` — no direct call to System B; `INV-RA-002` — write-exclusive ownership per artifact type (ASM-004) |
| Failure modes | Write conflict (see OQ-009); permission denied; integrity failure |
| Recovery | Return typed error; do not silently retry with broadened permissions |
| Verification obligations | Static check that no module bypasses the adapter; audit log for every write/read |
| Traceability | REQ-ARCH-001; Section 3.3 |

---

## 4.3 Shared Repository — Phase 1 detailed module contracts

### MOD-R-001 — Repository Core

| Field | Content |
|---|---|
| Owning system | Shared Knowledge and Experiment Repository |
| Purpose | Persist and serve versioned artifacts with provenance |
| Responsibilities | Create/read/update artifacts; assign stable artifact IDs; maintain version chain; enforce ownership |
| Inputs (typed) | `ArtifactWriteRequest`; `ArtifactReadRequest`; `ArtifactQuery` |
| Outputs (typed) | `ArtifactIdentifier`; `ArtifactRecord`; `ArtifactVersionChain` |
| Preconditions | Caller authenticated; artifact type is registered |
| Postconditions | Every write produces a new version with parent reference; every read returns exactly one version (specific or latest) |
| Dependencies | MOD-R-002..005 |
| Invariants | `INV-R-001` — every artifact has stable ID and version; `INV-R-002` — ownership is write-exclusive per artifact type |
| Failure modes | Conflict; not found; validation failure; integrity failure |
| Recovery | Reject write on conflict; never silently overwrite an existing version |
| Verification obligations | Audit log completeness; lineage integrity; integrity-check runs |
| Traceability | REQ-ARCH-001; Section 3.3 |

---

### MOD-R-002 — Artifact Versioning

| Field | Content |
|---|---|
| Owning system | Shared |
| Purpose | Maintain version history per artifact |
| Responsibilities | Assign version numbers; record parent version; support read of any version; support listing of full chain |
| Inputs (typed) | `ArtifactWriteRequest`; `ArtifactVersionQuery` |
| Outputs (typed) | `ArtifactVersion`; `ArtifactVersionChain` |
| Preconditions | Artifact ID exists (or is being created) |
| Postconditions | Versions are monotonic; a version's parent reference is immutable |
| Dependencies | MOD-R-001 |
| Invariants | `INV-V-001` — parent references form a DAG; `INV-V-002` — a version, once written, is immutable |
| Failure modes | Broken parent reference; version rollback attempted |
| Recovery | Reject the write; record failure |
| Verification obligations | DAG validation; immutability check |
| Traceability | Section 3.3; EXP-005 reproducibility |

---

### MOD-R-003 — Provenance and Lineage

| Field | Content |
|---|---|
| Owning system | Shared |
| Purpose | Record where every artifact came from and how it evolved |
| Responsibilities | Store provenance records; maintain lineage chains (parents, mutations, cross-domain transfers); support lineage queries |
| Inputs (typed) | `ProvenanceRecord`; `LineageQuery` |
| Outputs (typed) | `LineageResult` — full ancestry with version references |
| Preconditions | Referenced artifacts exist |
| Postconditions | Lineage queries return complete ancestry within the repository's recorded history |
| Dependencies | MOD-R-001; MOD-R-002 |
| Invariants | `INV-L-001` — every artifact has at least one provenance record; `INV-L-002` — lineage references resolve to existing artifacts |
| Failure modes | Orphan lineage; broken reference |
| Recovery | Reject artifact write; record error |
| Verification obligations | Lineage integrity check; every read returns resolvable ancestry |
| Traceability | Section 3.3; RC-004 (DSM) foundation; EXP-005 |

---

### MOD-R-004 — Access Control

| Field | Content |
|---|---|
| Owning system | Shared |
| Purpose | Enforce artifact ownership and read/write permissions |
| Responsibilities | Authenticate callers; authorize read/write per artifact type; enforce write-exclusive ownership; deny cross-system write outside ownership |
| Inputs (typed) | `CallerIdentity`; `Operation`; `ArtifactType` |
| Outputs (typed) | `AuthorizationDecision` (allow/deny with reason); audit entry |
| Preconditions | Caller identity is resolvable |
| Postconditions | Every denied decision is recorded; every allowed decision is recorded |
| Dependencies | MOD-R-001 |
| Invariants | `INV-AC-001` — System A owns algorithm artifacts (write-exclusive); `INV-AC-002` — System B owns research artifacts (write-exclusive); `INV-AC-003` — cross-system reads allowed per Section 3.3 |
| Failure modes | Missing identity; expired credentials; ownership conflict |
| Recovery | Deny by default; record decision |
| Verification obligations | Permission matrix tests; audit-log completeness |
| Traceability | Section 3.3; ASM-004; OQ-006 |

---

### MOD-R-005 — Integrity Checking

| Field | Content |
|---|---|
| Owning system | Shared |
| Purpose | Detect corruption, tampering, or schema violation of stored artifacts |
| Responsibilities | Schema validation on write; periodic or on-demand integrity checks; report violations with references |
| Inputs (typed) | `ArtifactRecord`; `IntegrityCheckRequest` |
| Outputs (typed) | `IntegrityReport` — `{passed: bool, violations: List<{artifact_id, version, rule_id}>}` |
| Preconditions | Artifact exists |
| Postconditions | Violations reported; corrupted artifacts not served as valid |
| Dependencies | MOD-R-001; MOD-R-002 |
| Invariants | `INV-IC-001` — every artifact validates against its declared schema |
| Failure modes | Schema registry missing; unvalidated artifact served |
| Recovery | Quarantine the artifact; record violation; block serving |
| Verification obligations | Negative test for each schema violation class |
| Traceability | Section 3.3; Section 15 |

---

## 4.4 System A — Phase 2 module stubs (EXPANSION REQUIRED)

### MOD-A-006 — Candidate Synthesis
[PROPOSED] Owner: Phase 2. Purpose: generate candidate SAGs from a valid problem specification. Expected inputs: `ProblemSpecification`, generation policy. Expected outputs: `SAGObject` list with provenance. Must expose generation-method selector interface for SADC (Phase 5). **EXPANSION REQUIRED — full contract in Phase 2 deliverable.**

### MOD-A-007 — Evolution and Mutation
[PROPOSED] Owner: Phase 2. Purpose: apply typed mutation operators (node, edge, subgraph, crossover) to SAGs. Expected inputs: candidate population, fitness vector. Expected outputs: new candidate SAGs with lineage. Must operate on SAG, not source-code strings. **EXPANSION REQUIRED.**

### MOD-A-008 — Proof-Constrained Structural Mutation (PCSM)
[PROPOSED] Owner: Phase 2. Purpose: apply constraint-guided mutation, generate proof obligations, reject invalid mutations. Expected inputs: mutation proposal, affected invariants. Expected outputs: accepted/rejected mutation with obligation list. Must reference verification obligation taxonomy from MOD-A-009. **EXPANSION REQUIRED.**

---

## 4.5 System A — Phase 3 module stubs (EXPANSION REQUIRED)

### MOD-A-009 — Verification
[PROPOSED] Owner: Phase 3. Purpose: discharge verification obligations; assign states (Verified / Tested / Unverified / Rejected); record evidence. Expected inputs: candidate, obligation set. Expected outputs: verification state and evidence record. Must not promote Tested → Verified without discharged obligation. **EXPANSION REQUIRED.**

### MOD-A-010 — Evaluation
[PROPOSED] Owner: Phase 3. Purpose: measure runtime, memory, solution quality, scalability under controlled conditions. Expected inputs: candidate, benchmark instance, environment spec. Expected outputs: metrics record with environment and seed. Correctness and efficiency evaluated separately. **EXPANSION REQUIRED.**

### MOD-A-011 — Execution Sandbox
[PROPOSED] Owner: Phase 3. Purpose: run generated candidates under resource limits and isolation. Expected inputs: executable reference, limits. Expected outputs: execution result and audit log. Container isolation is not a complete security guarantee (per source). **EXPANSION REQUIRED.**

---

## 4.6 System B — Phase 4 module stubs (EXPANSION REQUIRED)

### MOD-B-001 — Research Query Engine
[PROPOSED] Owner: Phase 4. Purpose: parse research query into structured representation (topic, concepts, depth, mode). **EXPANSION REQUIRED.**

### MOD-B-002 — Literature Retrieval
[PROPOSED] Owner: Phase 4. Purpose: query OpenAlex / Crossref / Semantic Scholar / patents; deduplicate; record retrieval timestamp and document hash. Must never fabricate citations. **EXPANSION REQUIRED.**

### MOD-B-003 — Knowledge Extraction
[PROPOSED] Owner: Phase 4. Purpose: extract claims, methods, datasets, metrics, results, limitations with provenance. Must distinguish extracted statements from interpretations. **EXPANSION REQUIRED.**

### MOD-B-004 — Research Reasoning
[PROPOSED] Owner: Phase 4. Purpose: compare methods, represent research gaps, generate hypotheses with falsification conditions. **EXPANSION REQUIRED.**

### MOD-B-005 — Report Generation
[PROPOSED] Owner: Phase 4. Purpose: produce evidence-linked research reports; label expected results as expected results. **EXPANSION REQUIRED.**

### MOD-B-006 — System B Repository Adapter
[PROPOSED] Owner: Phase 4. Purpose: enforce System B boundary; no direct mutation of System A candidates. **EXPANSION REQUIRED.**

---

## 4.7 Cross-module dependency matrix

| From module | To module | Dependency kind | Direction |
|---|---|---|---|
| MOD-A-001 | MOD-R-001 | write problem spec | sync |
| MOD-A-002 | MOD-A-001 | read spec | sync |
| MOD-A-002 | MOD-A-004 | validation call | sync |
| MOD-A-003 | MOD-A-002 | serialize SAG | sync |
| MOD-A-005 | MOD-A-004 | validated SAG | sync |
| MOD-A-005 | MOD-A-011 | execution handoff | async via repository |
| MOD-A-006 | MOD-A-001 | read spec | sync |
| MOD-A-007 | MOD-A-002 | read/write SAG | sync |
| MOD-A-008 | MOD-A-007 | mutation proposal | sync |
| MOD-A-009 | MOD-A-008 | obligations input | sync |
| MOD-A-010 | MOD-A-009 | verified/tested candidate | sync |
| MOD-A-010 | MOD-A-011 | execution metrics | sync |
| MOD-A-012 | MOD-R-001..005 | all repository ops | sync |
| MOD-B-001..005 | MOD-B-006 | all repository writes | sync via adapter |
| MOD-B-006 | MOD-R-001..005 | all repository ops | sync |
| MOD-R-001..005 | (internal) | repository internal | sync |

[REQUIREMENT] No row in this matrix may bypass MOD-A-012 or MOD-B-006 for cross-system access.

---

## 4.8 Interface contract registry

| Interface ID | Contract name | Provider module | Consumer modules |
|---|---|---|---|
| IF-001 | ProblemSpecWrite | MOD-A-001 | MOD-A-012 |
| IF-002 | ProblemSpecRead | MOD-R-001 | MOD-A-002, MOD-A-006 |
| IF-003 | SAGWrite | MOD-A-002 / MOD-A-003 | MOD-A-012 |
| IF-004 | SAGRead | MOD-R-001 | MOD-A-005, MOD-A-007 |
| IF-005 | SAGValidate | MOD-A-004 | MOD-A-002, MOD-A-007 |
| IF-006 | SAGToExecutable | MOD-A-005 | MOD-A-006 (producer) / MOD-A-011 (consumer) |
| IF-007 | ArtifactWrite | MOD-R-001 | MOD-A-012, MOD-B-006 |
| IF-008 | ArtifactRead | MOD-R-001 | MOD-A-012, MOD-B-006 |
| IF-009 | AuthorizationCheck | MOD-R-004 | MOD-R-001 |
| IF-010 | IntegrityCheck | MOD-R-005 | MOD-R-001 |

Every interface above references a contract following the standard in Section 6.1 of the master prompt: name, ID, owner, purpose, typed input, typed output, preconditions, postconditions, error cases, side effects, dependencies, verification obligations.

---

## 4.9 Coordination protocol for Phases 2–5

1. Add new modules using new MOD IDs; do not renumber existing ones.
2. Expand a stub in place: replace `EXPANSION REQUIRED` with the full contract block; do not change the MOD ID.
3. Each new or expanded module must include all fields from the standard 4.2 template.
4. Any new `[OPEN QUESTION]` introduced must be added to Section 18.
5. Any new invariant must be listed in Section 5.6 taxonomy if it belongs to SAG, or in the owning module's invariant row otherwise.
6. Handoff protocol: when Phase 2 expands MOD-A-006..008, notify Phase 3 (verification obligations depend on those contracts). When Phase 3 expands MOD-A-009..011, notify Phase 4 and 5 (experiment and ablation designs depend on those contracts).

---

**Open questions:** OQ-015 (interface contract schema versioning), OQ-016 (who owns IF-006 consumer coordination between Phase 2 and Phase 3).  
**Assumptions introduced:** ASM-007 (module IDs are stable once assigned; expanding a module does not create a new ID).  
**Traceability:** RC-001, RC-002, RC-003, RC-004, RC-005, REQ-ARCH-001, Section 3.3, Section 5, Section 7.
