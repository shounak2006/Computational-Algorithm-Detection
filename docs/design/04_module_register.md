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
| MOD-A-006 | Candidate Synthesis | System A | Phase 2 | Detailed |
| MOD-A-007 | Evolution and Mutation | System A | Phase 2 | Detailed |
| MOD-A-008 | Proof-Constrained Structural Mutation (PCSM) | System A | Phase 2 | Detailed |
| MOD-A-009 | Verification | System A | Phase 3 | Detailed |
| MOD-A-010 | Evaluation | System A | Phase 3 | Detailed |
| MOD-A-011 | Execution Sandbox | System A | Phase 3 | Detailed |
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

## 4.4 System A — Phase 2 detailed module contracts


### MOD-A-006 — Candidate Synthesis

**Owning System:** SYS-A-03 — Synthesis and Evolution

**Purpose:**

Generate an initial population of candidate Semantic Algorithm
Genomes (SAGs) from a valid ProblemSpecification.

**Responsibilities:**

1. Receive a valid ProblemSpecification.
2. Read the candidate-generation policy.
3. Generate one or more candidate SAGs.
4. Assign a unique genome identifier to each candidate.
5. Record generation provenance.
6. Submit generated candidates for SAG validation.
7. Return candidate SAGs with their provenance information.

**Inputs (typed):**

| Input | Type | Description |
|---|---|---|
| ProblemSpecification | ProblemSpec | Valid MVC problem definition |
| GenerationPolicy | Configuration | Candidate-generation configuration |

**Outputs (typed):**

| Output | Type | Description |
|---|---|---|
| CandidatePopulation | SAGObject[] | Generated candidate SAGs |
| ProvenanceRecords | Provenance[] | Generation history of each candidate |

**Preconditions:**

1. ProblemSpecification must be valid.
2. The requested problem domain must be supported.
3. GenerationPolicy must be available.
4. The SAG representation contract must be accessible.

**Postconditions:**

1. Every generated candidate must have a SAG representation.
2. Every candidate must have a unique genome identifier.
3. Every candidate must contain provenance information.
4. Generated candidates must be submitted for structural validation.
5. Invalid candidates must not be silently accepted.

**Dependencies:**

- MOD-A-001 — Problem Understanding
- MOD-A-002 — SAG Representation
- MOD-A-004 — SAG Validation
- IF-002 — ProblemSpecRead

**Invariants:**

1. Candidate generation operates on SAG structures.
2. Candidate generation must not directly generate or mutate source-code strings.
3. Every candidate must preserve its generation provenance.
4. MVP candidate synthesis is restricted to MVC.

**Failure Modes:**

- Invalid ProblemSpecification.
- Unsupported problem domain.
- Missing GenerationPolicy.
- Candidate generation failure.
- Invalid SAG structure.

**Recovery:**

Reject invalid problem specifications and unsupported domains.
Record generation failures.
Do not return failed or invalid candidates as valid candidates.

**Verification Obligations:**

1. Verify generation from a valid MVC specification.
2. Verify rejection of unsupported problem domains.
3. Verify unique genome identifiers.
4. Verify provenance completeness.
5. Verify that generated candidates pass through SAG validation.

**Traceability:**

MOD-A-006, SYS-A-03, MOD-A-001, MOD-A-002,
MOD-A-004, IF-002, RC-001, REQ-MVC-001.



### MOD-A-007 — Evolution and Mutation

**Owning System:** SYS-A-03 — Synthesis and Evolution

**Purpose:**

Evolve a population of candidate Semantic Algorithm Genomes (SAGs)
through structural mutation and crossover operations.

**Responsibilities:**

1. Receive a population of candidate SAGs.
2. Receive the corresponding fitness information.
3. Select candidates for evolutionary operations.
4. Apply supported structural mutation operators.
5. Apply crossover between compatible parent SAGs.
6. Generate mutation proposals for PCSM evaluation.
7. Record parent-child relationships and evolutionary history.
8. Pass proposed mutations to MOD-A-008.

**Inputs (typed):**

| Input | Type | Description |
|---|---|---|
| CandidatePopulation | SAGObject[] | Existing candidate population |
| FitnessVector | Fitness[] | Fitness information associated with candidates |
| EvolutionPolicy | Configuration | Selection and evolutionary operation settings |

**Outputs (typed):**

| Output | Type | Description |
|---|---|---|
| MutationProposals | MutationProposal[] | Proposed structural changes |
| CandidateLineage | Lineage[] | Parent and operation information |

**Preconditions:**

1. Parent candidates must have valid SAG representations.
2. Fitness information must correspond to the supplied candidates.
3. The selected mutation operator must be supported.
4. Crossover parents must be compatible with the selected operation.
5. The evolution policy must be available.

**Postconditions:**

1. Every mutation proposal must identify its parent candidate.
2. Every proposal must describe the intended structural change.
3. Every generated candidate must receive a unique genome identifier.
4. Every generated candidate must preserve lineage information.
5. Proposals requiring constraint evaluation must be passed to MOD-A-008.
6. No proposal may automatically be marked Verified.

**Dependencies:**

- MOD-A-002 — SAG Representation
- MOD-A-004 — SAG Validation
- MOD-A-006 — Candidate Synthesis
- MOD-A-008 — Proof-Constrained Structural Mutation
- IF-004 — SAGRead
- IF-005 — SAGValidate

**Invariants:**

1. Evolutionary operations must modify SAG structures, not source-code strings.
2. Parent candidates must remain identifiable.
3. Every mutation must preserve lineage information.
4. Crossover must identify both parent candidates.
5. Proposed mutations must undergo applicable structural and invariant checks.

**Failure Modes:**

- Invalid parent SAG.
- Missing or inconsistent fitness information.
- Unsupported mutation operator.
- Incompatible crossover parents.
- Mutation proposal generation failure.

**Recovery:**

Reject invalid parent candidates.
Reject incompatible crossover operations.
Record failed evolutionary operations.
Do not silently accept invalid mutation proposals.

**Verification Obligations:**

1. Verify that mutation operators modify SAG structures.
2. Verify that every mutation identifies its parent.
3. Verify that crossover records both parents.
4. Verify that incompatible crossover operations are rejected.
5. Verify that lineage is preserved.
6. Verify that proposals requiring proof constraints reach MOD-A-008.

**Traceability:**

MOD-A-007, SYS-A-03, MOD-A-002, MOD-A-004,
MOD-A-006, MOD-A-008, IF-004, IF-005,
RC-001, RC-002.



### MOD-A-008 — Proof-Constrained Structural Mutation (PCSM)

**Owning System:** SYS-A-04 — Proof-Constrained Mutation

**Purpose:**

Evaluate proposed structural mutations against applicable SAG
constraints and invariants before accepting or rejecting them.

**Responsibilities:**

1. Receive mutation proposals from MOD-A-007.
2. Identify the SAG nodes and edges affected by each mutation.
3. Identify the invariants affected by the proposed change.
4. Generate proof obligations for applicable constraints.
5. Encode supported constraints using SMT-LIB.
6. Evaluate constraints using the Z3 solver.
7. Accept, reject, or mark mutations as unresolved based on evaluation results.
8. Record solver results and supporting evidence.
9. Preserve the original parent SAG when a mutation is rejected.
10. Pass accepted candidates to the appropriate verification stage.

**Inputs (typed):**

| Input | Type | Description |
|---|---|---|
| MutationProposal | MutationProposal | Proposed structural change |
| ParentSAG | SAGObject | Original candidate before mutation |
| AffectedInvariants | Invariant[] | Invariants affected by the mutation |
| ConstraintSet | Constraint[] | Applicable structural and mathematical constraints |

**Outputs (typed):**

| Output | Type | Description |
|---|---|---|
| MutationDecision | Accepted / Rejected / Unresolved | Evaluation decision |
| ProofObligationList | ProofObligation[] | Generated proof obligations |
| EvaluationEvidence | Evidence[] | Solver and evaluation evidence |
| ResultingSAG | SAGObject | Updated candidate when accepted |

**Preconditions:**

1. MutationProposal must identify its parent SAG.
2. ParentSAG must have a valid SAG representation.
3. Applicable constraints and invariants must be identifiable.
4. The constraint evaluation mechanism must be available.

**Postconditions:**

1. Every evaluated mutation must have a recorded decision.
2. Every mandatory constraint must be evaluated or reported unresolved.
3. Mutations violating mandatory constraints must be rejected.
4. Unresolved proof obligations must not be treated as satisfied.
5. Accepted mutations must preserve provenance and lineage.
6. Constraint evaluation must not automatically mark an executable candidate Verified.

**Dependencies:**

- MOD-A-002 — SAG Representation
- MOD-A-004 — SAG Validation
- MOD-A-007 — Evolution and Mutation
- MOD-A-009 — Verification
- IF-005 — SAGValidate
- Z3 Constraint Evaluation Engine

**Invariants:**

1. Mandatory structural constraints must be checked before acceptance.
2. MVC feasibility must be preserved for the MVC demonstrator.
3. Rejected mutations must not modify their parent SAG.
4. Unresolved solver results must not be considered successful proofs.
5. Every mutation decision must have supporting evidence.
6. Solver verification of encoded constraints must not be treated as proof of arbitrary executable correctness.

**Failure Modes:**

- Affected invariants cannot be identified.
- Constraint encoding fails.
- Solver execution fails.
- A mandatory constraint is violated.
- Solver returns unknown.
- Required proof obligations are missing.

**Recovery:**

Reject mutations that violate mandatory constraints.
Keep inconclusive evaluations unresolved.
Record solver failures.
Preserve the original parent SAG when evaluation fails or a mutation is rejected.

**Verification Obligations:**

1. Verify identification of affected invariants.
2. Verify generation of required proof obligations.
3. Verify rejection of MVC-infeasible mutations.
4. Verify that unresolved solver results do not cause acceptance.
5. Verify that rejected mutations preserve their parent SAG.
6. Verify preservation of provenance and lineage.
7. Verify that solver evidence does not automatically establish executable correctness.

**Traceability:**

MOD-A-008, SYS-A-04, MOD-A-002, MOD-A-004,
MOD-A-007, MOD-A-009, IF-005,
RC-001, RC-002, OQ-002, OQ-012.


---

## 4.5 System A — Phase 3 detailed module contracts

### MOD-A-009 — Verification

| Field | Content |
|---|---|
| Owning system | System A (`SYS-A-05`) |
| Purpose | Discharge applicable verification obligations; assign and enforce the four frozen verification states (`Verified`, `Tested`, `Unverified`, `Rejected`); distinguish structural validity, feasibility, optimality, and semantic correctness; preserve immutable verification evidence and counterexamples |
| Responsibilities | Run five-gate verification pipeline (Section 7.1.3); coordinate Verification Manager, Proof Obligation Manager, Test Execution Interface, Z3 SMT Adapter (`EXT-001`), Exact Reference Solver Adapter, Counterexample Manager, Candidate Rejection Mechanism, and Verification Evidence Manager; enforce state-transition table (Section 7.2.3) and prohibited transitions (Section 7.2.4); reject candidates only on confirmed mandatory violations; keep `UNKNOWN`/`TIMEOUT`/`MALFORMED` and `CE-INFRA-*` distinct from candidate failures; append immutable evidence bundles via `MOD-A-012` |
| Inputs (typed) | `VerificationRequest` (`IF-011`) containing `genome_id`, `SAGObject` ref (`IF-004`), optional `ExecutableReference` (`IF-006`), `ProblemSpecification` ref (`IF-002`), `requested_scope`, `ProofObligationList` (from `MOD-A-008`), `TestConfig`, `SolverConfig` |
| Outputs (typed) | `VerificationResult` (`IF-012`: `verification_state`, `verification_scope`, `obligation_summary`, `counterexample_refs`, `evidence_refs`); `VerificationEvidenceBundle` (`IF-013`); `CounterexampleRecord` (`IF-014`) |
| Preconditions | `genome_id` exists in Shared Repository; `ProblemSpecification` is valid MVC spec; caller is authorized; `MOD-A-004` (`IF-005`) available |
| Postconditions | Every evaluated candidate holds exactly one of `{Verified, Tested, Unverified, Rejected}`; `Verified` is assigned only when all mandatory obligations in the declared `verification_scope` are `DISCHARGED`; `Rejected` is terminal per `genome_id` and preserves parent SAG; all evidence bundles and counterexamples are appended immutably with content hash |
| Dependencies | `MOD-A-001` (`IF-002`); `MOD-A-002`/`MOD-A-004` (`IF-004`, `IF-005`); `MOD-A-005` (`IF-006`); `MOD-A-008` (PCSM obligations); `MOD-A-011` (`EXT-002` sandbox); `MOD-A-012` (`IF-007..010`); `EXT-001` (Z3 SMT Solver, `DEC-001`) |
| Invariants | `INV-VER-001` — verification states remain exactly `{Verified, Tested, Unverified, Rejected}`; `INV-VER-002` — `Tested → Verified` requires discharged mandatory obligations, never additional tests alone; `INV-VER-003` — Z3 `UNKNOWN`/`TIMEOUT`/`MALFORMED` and `CE-INFRA-*` never cause `Rejected`; `INV-VER-004` — feasibility (`INV-FEAS`) and optimality (`INV-SPEC-002`) remain strictly separate; `INV-VER-005` — rejected candidate never mutates parent SAG |
| Failure modes | `MALFORMED` SMT-LIB encoding (`CE-INFRA-ENC`); solver crash (`CE-INFRA-SOLVER`); sandbox crash (`CE-INFRA-SANDBOX`); Z3 `UNKNOWN`/`TIMEOUT`; missing `OQ-001`/`OQ-012` mapping proof system; repository write conflict (`OQ-009`) |
| Recovery | Retain prior state (`Unverified` or `Tested`) on `UNKNOWN`/`TIMEOUT`/`MALFORMED`/`CE-INFRA-*`; log failure class separately from candidate faults; do not silently promote or reject; leave `OBL-MAP-001`/`OBL-FUN-001` as `DEFERRED`/`UNRESOLVED` while `OQ-001`/`OQ-012` remain `OPEN` |
| Verification obligations | Enforce all Section 7.2.4 prohibited transitions; verify strict handling of all 5 `EXT-001` outcomes (`SAT`, `UNSAT`, `UNKNOWN`, `TIMEOUT`, `MALFORMED`); verify counterexample linkage and parent preservation; verify append-only immutability via `MOD-R-005` |
| Traceability | `SYS-A-05`, Section 7 (`07_verification.md`), `IF-011..014`, `EXT-001`, `DEC-001`, `OQ-001`, `OQ-010`, `OQ-011`, `OQ-012`, `OQ-015`, `OQ-016`, `OQ-017`, `OQ-018`, `ASM-008`, `ASM-009`, `EXP-001`, `EXP-003` |

### MOD-A-010 — Evaluation

| Field | Content |
|---|---|
| Owning system | System A (`SYS-A-06`) |
| Purpose | Measure algorithmic correctness summaries, solution quality, computational performance, discovery efficiency, and reproducibility under controlled, fair benchmarking conditions; produce immutable comparative evaluation records without collapsing correctness and efficiency into one score |
| Responsibilities | Orchestrate 12-stage evaluation lifecycle (Section 8.2); validate configs/budgets/seeds; manage benchmark instances (`EXT-003`) and baseline specs (`BL-001..005`); delegate sandboxed execution to `MOD-A-011` (contract TBD Section 9); compute `MET-*` catalogue (§8.5); run statistical analysis (§8.6); perform stratified Pareto comparison/ranking (§8.10); build and append immutable `EvaluationRecord`s via `MOD-A-012` (`IF-016` → `IF-007`) |
| Inputs (typed) | `EvaluationRequest` (`IF-015`: `candidate_genome_ids`, `benchmark_id`, `dataset_ref`, `baseline_ids`, `config`, optional `experiment_id`); `SAGObject` (`IF-004`); `VerificationResult` (`IF-012` from `MOD-R-001`); `EXT-003` dataset instances; raw execution outputs from `MOD-A-011` |
| Outputs (typed) | `EvaluationRecord` (`IF-016` append to `MOD-R-001`; read back via `IF-017` from `MOD-R-001`); computed `MET-*` values; `StatSummary`; Pareto front & stratified rankings |
| Preconditions | Candidate `genome_id` and dataset exist in `MOD-R-001`; config/budgets/seeds valid; caller authorized; `MOD-A-011` available for execution dispatch |
| Postconditions | Every evaluated run is persisted immutably with `schema_id`, `schema_version`, `environment_ref`, seeds, lineage, verification state/scope, failure records, and `integrity_hash`; `optimality_gap` is `null`/`NOT_COMPUTABLE` whenever true optimum is unknown |
| Dependencies | `MOD-A-001` (`IF-002`); `MOD-A-002` (`IF-004`); `MOD-R-001` (`IF-012` verification reads); `MOD-A-011` (execution dispatch, TBD Section 9); `MOD-A-012` (`IF-007..010`, `IF-016`); `EXT-003` (Benchmark Environment) |
| Interfaces | `IF-015` (`EvaluationRequest`, provider `MOD-A-010`), `IF-016` (`EvaluationRecordAppend`, provider `MOD-A-010`), `IF-017` (`EvaluationResultRead`, sole provider `MOD-R-001`) |
| Invariants | `INV-EVAL-001` — correctness/verification state and efficiency metrics remain strictly separate; `INV-EVAL-002` — `MET-COR-004` optimality gap never computed without proven optimal reference (`ASM-011`); `INV-EVAL-003` — `EVAL-INFRA-*` never rejects or penalizes a candidate; `INV-EVAL-004` — evaluation records are immutable and append-only via `MOD-A-012`; `INV-EVAL-005` — no invalid/`Rejected` candidate ranks above a valid candidate on efficiency alone |
| Failure modes | `EVAL-CAND-*` (invalid output); `EVAL-EXEC-*` (timeout/OOM/crash); `EVAL-INFRA-*` (sandbox/host/storage fault); `EVAL-CFG-*` (invalid config/baseline); `EVAL-DATA-*` (corrupt/missing dataset); `EVAL-MEAS-*` (uncomputable metric); `EVAL-STAT-*` (insufficient/invalid sample) |
| Recovery | Abort pre-run on `EVAL-CFG-*`/`EVAL-DATA-*`; mark single metric `NOT_COMPUTABLE` on `EVAL-MEAS-*` or test `INAPPLICABLE` on `EVAL-STAT-*`; retry `EVAL-INFRA-*` without penalizing candidate; record suspected candidate invalidity (`EVAL-CAND-*`) inside `EvaluationRecord` and persist via `IF-016` / `MOD-A-012` — the System A Orchestrator reads via `IF-017` and may invoke `MOD-A-009` (`IF-011`). `MOD-A-010` does **not** directly invoke `IF-011` or emit `IF-014` (`CounterexampleRecord`) |
| Non-responsibilities | Does **not** assign/mutate verification states or run Z3 obligation discharge (`MOD-A-009`); does **not** implement sandbox isolation/security (`MOD-A-011`, Section 9); does **not** perform evolution/PCSM (`MOD-A-007`/`008`); does **not** finalize `EXP-001..006` procedures (Section 14) or full observability stack (Section 15) |
| Traceability | `SYS-A-06`, Section 8 (`08_evaluation_benchmarking.md`), `IF-012`, `IF-015..017`, `EXT-002`, `EXT-003`, `INV-EVAL-001..005`, `OQ-003..005`, `OQ-009`, `OQ-013..015`, `OQ-018..020`, `ASM-008..011`, `EXP-001..006` |

### MOD-A-011 — Execution Sandbox

| Field | Content |
|---|---|
| Owning system | System A (`SYS-A-07`) |
| Purpose | Execute generated algorithmic candidates, baseline algorithms, and bounded verification/evaluation runs inside isolated, resource-governed, monitored environments without unnecessary privileges |
| Responsibilities | Intake/validate `ExecutionRequest` (`IF-018`) with idempotency and digest checks; select approved isolation/resource policy; manage queueing, admission control, and backpressure; stage read-only inputs/artifacts (`IF-006`); run bounded process trees with hard/soft limits; collect bounded stdout/stderr, exit status, and resource measurements; classify outcomes strictly into `EXEC-CAND-*`, `EXEC-CTRL-*`, `EXEC-INFRA-*`; package correlated `ExecutionResult` evidence; execute cleanup, orphan sweeps, and slot quarantine on failure |
| Non-responsibilities | Does **not** perform formal verification, Z3 checking, or candidate state assignment (`MOD-A-009`); does **not** emit `IF-014` (`CounterexampleRecord`); does **not** orchestrate benchmarks, compute `MET-*`, run statistical tests, or persist `EvaluationRecord` (`MOD-A-010`/`IF-016`); does **not** lock final sandbox runtime vendor before `OQ-008` is resolved |
| Inputs (typed) | `ExecutionRequest` (`IF-018`: `candidate_genome_id`, `executable_ref`, optional `problem_instance_ref`/`input_artifact_ref`, `execution_mode`, `resource_policy`, `timeout_policy`, `output_policy`, `repro_metadata`, `isolation_profile_id`); `ExecutableReference` (`IF-006` from `MOD-A-005`); cancel requests (`IF-020`) |
| Outputs (typed) | `ExecutionResult` (`IF-019`: `execution_id`, `request_id`, `correlation_id`, digests, `environment_fingerprint`, `terminal_state`, `exit_status`, bounded stdout/stderr/result refs, `resource_measurements`, `failure_code`, `cleanup_status`, `integrity_hash`) |
| Preconditions | Validated, authorized `ExecutionRequest`; approved `isolation_profile_id`; verified artifact/input content digests; available worker capacity |
| Postconditions | Every admitted execution ends in one terminal state (`COMPLETED`, `FAILED`, `TIMED_OUT`, `RESOURCE_EXCEEDED`, `CANCELLED`) with `cleanup_status` recorded, correlated evidence packaged, and zero mutation to candidate verification state |
| Dependencies | `MOD-A-005` (`IF-006` executable ref); `MOD-A-012` (artifact/log persistence); `EXT-002` (Sandbox Runtime, tech TBD under `OQ-008`) |
| Interfaces (proposed) | `IF-018` (`ExecutionDispatch`, provider `MOD-A-011`); `IF-019` (`ExecutionStatusRead`, provider `MOD-A-011`); `IF-020` (`ExecutionCancel`, provider `MOD-A-011`) — all `[PROPOSED]` pending `OQ-015` |
| Relationship with `MOD-A-009` & `MOD-A-010` | Serves both `MOD-A-009` (verification test runs) and `MOD-A-010` (benchmark/baseline runs) strictly as an execution boundary via `IF-018..020`; neither duplicates their orchestration or state ownership |
| Invariants | `INV-EXEC-001..010` (Section 9.14): validated request only; isolated boundary; deny-all network & host FS write; explicit resource/timeout caps; no silent failure drop; full correlation IDs; zero verification-state mutation or `IF-014` emission; mandatory cleanup attempt; `EXEC-INFRA-*` never auto-rejects candidates |
| Failure modes | `EXEC-CAND-*` (exception, bad exit, invalid output, contract violation, suspected non-termination); `EXEC-CTRL-*` (wall/CPU timeout, mem/proc/thread/FD/disk/output cap, net denied, cancel, supervisor kill); `EXEC-INFRA-*` (sandbox unavailable, worker crash, host resource, storage, artifact fetch, provisioning, enforcement, cleanup failure) |
| Recovery | Auto-retry **only** `EXEC-INFRA-*` up to policy `max_infra_retries` (`OQ-021`); force-kill process tree on timeout/limit/cancel; quarantine worker slot on `EXEC-INFRA-CLEANUP` while preserving partial evidence; reconcile in-flight runs on host restart |
| Observability | Emits structured lifecycle, resource-limit, safety, infra, and cleanup events correlated by `correlation_id`, `execution_id`, and `request_id` for Section 15 |
| Traceability | `SYS-A-07`, Section 9 (`09_execution_safety.md`), `EXT-002`, `IF-006`, `IF-018..020`, `INV-EXEC-001..010`, `THR-001..014`, `OQ-008`, `OQ-014..016`, `OQ-018`, `OQ-019`, `OQ-021`, `OQ-022`, `ASM-010`, `ASM-012`, `ASM-013` |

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

## 4.6b Post-MVP System A proposed modules (Phase 4 CDAT & Phase 5 DSM/SADC)

> Added during Phase 5 consolidation (`OQ-034`, `OQ-039`). All entries below are **`[PROPOSED]`** pending Taha sign-off; no frozen Phase 1–3 module IDs were changed.

| Module ID | Name | Directory | Owning phase | Research contribution | Spec |
|---|---|---|---|---|---|
| `MOD-A-013` `[PROPOSED]` | CDAT Pattern Extractor | `prometheus/transfer/` | Phase 4 | `RC-003` | `docs/design/12_cdat.md` §12.4 |
| `MOD-A-014` `[PROPOSED]` | CDAT Structural Mapper | `prometheus/transfer/` | Phase 4 | `RC-003` | `docs/design/12_cdat.md` §12.5 |
| `MOD-A-015` `[PROPOSED]` | CDAT Domain Adapter | `prometheus/transfer/` | Phase 4 | `RC-003` | `docs/design/12_cdat.md` §12.6 |
| `MOD-A-016` `[PROPOSED]` | Discovery Storage and Memory (DSM) | `prometheus/discovery_memory/` | Phase 5 | `RC-004` | `docs/design/13_dsm_sadc.md` §13.3 |
| `MOD-A-017` `[PROPOSED]` | Self-Adaptive Discovery Controller (SADC) | `prometheus/adaptive_controller/` | Phase 5 | `RC-005` | `docs/design/13_dsm_sadc.md` §13.4 |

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
| MOD-A-008 | MOD-A-009 | verification request (`IF-011`) | sync |
| MOD-A-009 | MOD-A-008 | obligations input (legacy read ref) | sync |
| MOD-A-009 | MOD-A-011 | execution dispatch (`IF-018..020` `[PROPOSED]`) | async (opt. sync) |
| MOD-A-009 | MOD-A-012 | append evidence & counterexamples (`IF-013`, `IF-014`) | sync |
| MOD-A-010 | MOD-R-001 | read verification state (`IF-012`) | sync |
| MOD-A-010 | MOD-A-011 | execution dispatch (`IF-018..020` `[PROPOSED]`) | async (opt. sync) |
| MOD-A-010 | MOD-A-012 | append evaluation records (`IF-016`) | sync |
| MOD-A-011 | MOD-A-012 | artifact/log/audit persistence | sync |
| System A Orchestrator (§3.1 diagram; no module ID assigned) | MOD-R-001 | read persisted evaluation records (`IF-017`) | sync |
| System A Orchestrator (§3.1 diagram; no module ID assigned) | MOD-A-009 | initiate verification request (`IF-011`) | sync |
| MOD-A-007 | MOD-R-001 | read evaluation records (`IF-017`) | sync |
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
| IF-011 | VerificationRequest | MOD-A-009 | System A Orchestrator (§3.1 diagram; no module ID assigned), MOD-A-008 |
| IF-012 | VerificationResultRead | MOD-R-001 | MOD-A-010, MOD-A-007, MOD-A-012, MOD-B-006 (read-only via repo) |
| IF-013 | VerificationEvidenceAppend | MOD-A-009 | MOD-A-012 |
| IF-014 | CounterexampleRecord | MOD-A-009 | MOD-A-012 (read by MOD-A-007, MOD-A-008, MOD-A-010 via repo) |
| IF-015 | EvaluationRequest | MOD-A-010 | System A Orchestrator (§3.1 diagram; no module ID assigned), MOD-A-007 |
| IF-016 | EvaluationRecordAppend | MOD-A-010 | MOD-A-012 |
| IF-017 | EvaluationResultRead | MOD-R-001 | System A Orchestrator (§3.1 diagram; no module ID assigned), MOD-A-007, MOD-A-012, MOD-B-006 (read-only via repo) |
| IF-018 | ExecutionDispatch `[PROPOSED]` | MOD-A-011 | MOD-A-009, MOD-A-010 |
| IF-019 | ExecutionStatusRead `[PROPOSED]` | MOD-A-011 | MOD-A-009, MOD-A-010 |
| IF-020 | ExecutionCancel `[PROPOSED]` | MOD-A-011 | MOD-A-009, MOD-A-010, ACT-002 (Operator) |
| IF-021 | ResearchQueryParse `[PROPOSED]` | MOD-B-001 | UI / System B Orchestrator |
| IF-022 | LiteratureRetrieve `[PROPOSED]` | MOD-B-002 | System B Orchestrator |
| IF-023 | KnowledgeExtract `[PROPOSED]` | MOD-B-003 | System B Orchestrator |
| IF-024 | ResearchCompareAndGap `[PROPOSED]` | MOD-B-004 | System B Orchestrator |
| IF-025 | HypothesisAndProposalDraft `[PROPOSED]` | MOD-B-004 | System B Orchestrator |
| IF-026 | ResearchReportGenerate `[PROPOSED]` | MOD-B-005 | System B Orchestrator / UI |
| IF-027 | SystemBArtifactBridge `[PROPOSED]` | MOD-B-006 | MOD-B-001..005 |
| IF-028 | CDATFeatureExtract `[PROPOSED]` | MOD-A-013 `[PROPOSED]` | System A Orchestrator / MOD-A-014 |
| IF-029 | CDATStructuralMap `[PROPOSED]` | MOD-A-014 `[PROPOSED]` | System A Orchestrator / MOD-A-015 |
| IF-030 | CDATDomainAdapt `[PROPOSED]` | MOD-A-015 `[PROPOSED]` | System A Orchestrator |
| IF-031 | DSMIndexEntry `[PROPOSED]` | MOD-A-016 `[PROPOSED]` | System A Orchestrator |
| IF-032 | DSMRetrieve `[PROPOSED]` | MOD-A-016 `[PROPOSED]` | System A Orchestrator (`MOD-A-006`, `MOD-A-007` via Orchestrator) |
| IF-033 | DSMDisableAndReset `[PROPOSED]` | MOD-A-016 `[PROPOSED]` | Experiment Harness (`EXP-006`), `ACT-002` |
| IF-034 | SADCRecommendAllocation `[PROPOSED]` | MOD-A-017 `[PROPOSED]` | System A Orchestrator |
| IF-035 | SADCLogAndRollback `[PROPOSED]` | MOD-A-017 `[PROPOSED]` | System A Orchestrator, `ACT-002` |
| IF-036 | SADCDisableHook `[PROPOSED]` | MOD-A-017 `[PROPOSED]` | Experiment Harness (`EXP-006`), `ACT-002` |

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
