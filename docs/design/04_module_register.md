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
