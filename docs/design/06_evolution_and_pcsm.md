
# Section 6 — Evolution and Proof-Constrained Structural Mutation (PCSM)

**Section owner:** Phase 2 (Person 2)
**Status:** Phase 2 design in progress
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION] / [DECISION]

---

## 6.1 Purpose and scope

[REQUIREMENT] This section specifies the design of the candidate synthesis,
evolution and proof-constrained structural mutation components of PROMETHEUS.

The section covers:

- MOD-A-006 — Candidate Synthesis
- MOD-A-007 — Evolution and Mutation
- MOD-A-008 — Proof-Constrained Structural Mutation (PCSM)

[REQUIREMENT] Candidate generation and evolution must operate on Semantic
Algorithm Genomes (SAGs), not directly on source-code strings.

[REQUIREMENT] Every candidate must preserve its provenance and lineage.

[REQUIREMENT] Mutations must be checked against applicable structural
constraints and affected invariants before acceptance.

---

## 6.2 High-level workflow

[PROPOSED] The Phase 2 workflow consists of the following stages:

1. Receive a valid MVC ProblemSpecification.
2. Generate initial SAG candidates.
3. Validate candidate structures.
4. Apply typed mutation operators.
5. Identify invariants affected by each mutation.
6. Generate proof obligations.
7. Evaluate applicable constraints.
8. Accept, reject, or mark the mutation as unresolved based on the evaluation result.
9. Record candidate provenance and lineage.

---

## 6.3 Candidate Synthesis (MOD-A-006)

### 6.3.1 Purpose

[REQUIREMENT] MOD-A-006 generates an initial population of candidate
Semantic Algorithm Genomes (SAGs) from a valid ProblemSpecification.

[REQUIREMENT] In the MVP, candidate synthesis is limited to the
Minimum Vertex Cover (MVC) problem.

### 6.3.2 Responsibilities

MOD-A-006 is responsible for:

1. Receiving a valid ProblemSpecification.
2. Reading the candidate-generation policy.
3. Generating one or more candidate SAGs.
4. Ensuring each generated candidate has provenance information.
5. Returning the generated candidates for structural validation.

[REQUIREMENT] Candidate generation must produce SAG structures,
not source-code strings.

### 6.3.3 Inputs

| Input | Description |
|---|---|
| ProblemSpecification | Valid MVC problem definition |
| GenerationPolicy | Configuration controlling candidate generation |

### 6.3.4 Outputs

| Output | Description |
|---|---|
| SAGObject[] | List of generated candidate SAGs |
| Provenance | Information describing how each candidate was generated |

### 6.3.5 Preconditions

1. The ProblemSpecification must be valid.
2. The requested problem domain must be supported by the MVP.
3. The generation policy must be available.

### 6.3.6 Postconditions

1. Every returned candidate must have a SAG representation.
2. Every candidate must have a unique genome identifier.
3. Every candidate must contain provenance information.
4. Generated candidates must be passed to the appropriate validation stage.

### 6.3.7 Dependencies

- MOD-A-001 — Problem Understanding
- MOD-A-002 — SAG Representation
- IF-002 — ProblemSpecRead
- MOD-A-004 — SAG Validation

### 6.3.8 Failure Modes

- Invalid problem specification.
- Unsupported problem domain.
- Missing or invalid generation policy.
- Candidate generation failure.

### 6.3.9 Recovery

Invalid specifications must be rejected with an explanatory error.
Generation failures must be recorded and must not produce a candidate
that is silently treated as valid.

### 6.3.10 Verification Obligations

1. Verify that generated candidates follow the SAG representation contract.
2. Verify that every candidate contains provenance information.
3. Verify that unsupported problem domains are rejected.
4. Verify that candidate generation does not bypass SAG validation.

### 6.3.11 Traceability

MOD-A-006, IF-002, RC-001, REQ-MVC-001.

## 6.4 Evolution and Mutation (MOD-A-007)

### 6.4.1 Purpose

[REQUIREMENT] MOD-A-007 evolves an existing population of candidate
SAGs by applying structural mutation and crossover operations.

[REQUIREMENT] All evolutionary operations must modify SAG structures,
not source-code strings.

### 6.4.2 Responsibilities

MOD-A-007 is responsible for:

1. Receiving a population of candidate SAGs.
2. Receiving the fitness values associated with candidates.
3. Selecting candidates for evolutionary operations.
4. Applying supported structural mutation operators.
5. Applying crossover operations between compatible SAGs.
6. Recording the lineage of every newly generated candidate.
7. Passing mutation proposals to MOD-A-008 for proof-constrained evaluation.

### 6.4.3 Mutation Operators

[PROPOSED] The following structural mutation operators are considered:

| Operator | Description |
|---|---|
| Node mutation | Changes an eligible operation node while preserving its declared type constraints. |
| Edge mutation | Changes an eligible connection between compatible SAG nodes. |
| Subgraph mutation | Replaces an eligible subgraph with another structurally compatible subgraph. |
| Crossover | Combines compatible substructures from two parent SAGs to create an offspring candidate. |

[REQUIREMENT] Every mutation must produce a mutation proposal.
It must not directly mark the resulting candidate as Verified.

### 6.4.4 Inputs

| Input | Description |
|---|---|
| CandidatePopulation | Existing population of candidate SAGs |
| FitnessVector | Fitness values associated with the candidates |
| EvolutionPolicy | Configuration controlling selection and evolutionary operations |

### 6.4.5 Outputs

| Output | Description |
|---|---|
| MutationProposal[] | Proposed structural changes to candidate SAGs |
| CandidateLineage | Parent and operation information for generated candidates |

### 6.4.6 Preconditions

1. Every parent candidate must have a valid SAG representation.
2. Fitness information must correspond to the supplied candidates.
3. The selected mutation operator must be supported.
4. Crossover parents must have compatible structures for the selected operation.

### 6.4.7 Postconditions

1. Every proposal must identify its parent candidate.
2. Every proposal must describe the structural change.
3. Every generated candidate must receive a unique genome identifier.
4. Every generated candidate must preserve its lineage information.
5. Every proposal requiring constraint evaluation must be passed to MOD-A-008.

### 6.4.8 Dependencies

- MOD-A-002 — SAG Representation
- MOD-A-004 — SAG Validation
- MOD-A-006 — Candidate Synthesis
- MOD-A-008 — Proof-Constrained Structural Mutation
- IF-004 — SAGRead
- IF-005 — SAGValidate

### 6.4.9 Failure Modes

- Invalid parent SAG.
- Missing or inconsistent fitness information.
- Incompatible crossover parents.
- Unsupported mutation operator.
- Mutation proposal generation failure.

### 6.4.10 Recovery

Invalid candidates must not be used as mutation parents.
Incompatible crossover operations must be rejected.
Failed operations must be recorded without silently accepting an invalid candidate.

### 6.4.11 Verification Obligations

1. Verify that mutation operators modify SAG structures rather than source-code strings.
2. Verify that every mutation proposal identifies its parent.
3. Verify that crossover rejects incompatible parent structures.
4. Verify that lineage is preserved.
5. Verify that proposals requiring proof constraints are passed to MOD-A-008.

### 6.4.12 Traceability

MOD-A-007, MOD-A-002, MOD-A-008, IF-004, IF-005, RC-001, RC-002.

## 6.5 Proof-Constrained Structural Mutation (MOD-A-008)

### 6.5.1 Purpose

[REQUIREMENT] MOD-A-008 evaluates proposed structural mutations against
applicable constraints and invariants before they are accepted.

[REQUIREMENT] A mutation that violates a mandatory constraint must be
rejected.

### 6.5.2 Responsibilities

MOD-A-008 is responsible for:

1. Receiving mutation proposals from MOD-A-007.
2. Identifying the SAG nodes and edges affected by each mutation.
3. Identifying the invariants affected by the proposed change.
4. Generating proof obligations for applicable constraints.
5. Evaluating whether the proposed mutation satisfies those obligations.
6. Accepting, rejecting, or marking the mutation as unresolved based on the evaluation.
7. Recording the evaluation result and supporting evidence.
8. Passing accepted candidates to the appropriate verification stage.

### 6.5.3 Inputs

| Input | Description |
|---|---|
| MutationProposal | Proposed structural change to a candidate SAG |
| AffectedInvariants | Invariants that may be affected by the mutation |
| ConstraintSet | Applicable structural and mathematical constraints |
| ParentSAG | Original SAG before mutation |

### 6.5.4 Outputs

| Output | Description |
|---|---|
| MutationDecision | Accepted, Rejected, or Unresolved |
| ProofObligationList | List of obligations generated for the proposal |
| EvaluationEvidence | Evidence supporting the mutation decision |
| ResultingSAG | Updated SAG when the mutation is accepted |

### 6.5.5 Preconditions

1. The mutation proposal must identify its parent SAG.
2. The parent SAG must have a valid representation.
3. Applicable invariants and constraints must be identifiable.
4. The proposed structural change must be available for evaluation.

### 6.5.6 Postconditions

1. Every evaluated proposal must have a recorded decision.
2. Every mandatory constraint must be evaluated or explicitly reported as unresolved.
3. A mutation that violates a mandatory constraint must be rejected.
4. An unresolved proof obligation must not be silently treated as satisfied.
5. Every accepted mutation must retain its provenance and lineage.
6. The result must not automatically be marked Verified merely because its constraints were evaluated.

### 6.5.7 Dependencies

- MOD-A-002 — SAG Representation
- MOD-A-004 — SAG Validation
- MOD-A-007 — Evolution and Mutation
- MOD-A-009 — Verification
- IF-005 — SAGValidate
- External tool dependency: Z3 Constraint Evaluation Engine, used to evaluate SMT-LIB constraints under DEC-001.

### 6.5.8 Failure Modes

- Affected invariants cannot be identified.
- Constraint evaluation fails.
- A proof obligation cannot be discharged.
- The proposed mutation violates a mandatory invariant.
- The evaluation engine returns an unknown or inconclusive result.

### 6.5.9 Recovery

If a mandatory constraint is violated, reject the mutation.

If evaluation is inconclusive, retain the result as unresolved and do not
accept it as proven safe.

If the evaluation engine fails, record the failure and preserve the parent
SAG without modification.

### 6.5.10 Verification Obligations

1. Verify that all relevant affected invariants are identified.
2. Verify that mandatory constraints are evaluated before acceptance.
3. Verify that violating mutations are rejected.
4. Verify that unresolved obligations are not treated as successful proofs.
5. Verify that the parent SAG remains unchanged after a rejected mutation.
6. Verify that accepted mutations preserve provenance and lineage.
7. Verify that constraint evaluation does not automatically establish executable program correctness.

### 6.5.11 Traceability

MOD-A-008, MOD-A-007, MOD-A-009, RC-001, RC-002, OQ-002, OQ-012.


## 6.6 PCSM Constraint Language — OQ-002

### 6.6.1 Evaluated Options

The following options were considered:

| Option | Description |
|---|---|
| A | SMT-LIB expressions evaluated using Z3 |
| B | Domain-specific declarative constraint language |
| C | Custom DSL translated into Z3 constraints |

### 6.6.2 Phase 2 Recommendation

[DECISION] Option A is adopted under DEC-001:
SMT-LIB expressions evaluated using the Z3 solver
for the MVC demonstrator.

This approach provides a standard constraint representation
and avoids introducing a custom constraint language during
the initial implementation.

### 6.6.3 Experimental Evidence

The recommendation is supported by three experiments:

1. `experiment_01_mvc_z3.py`
   - Z3 successfully solved a Minimum Vertex Cover instance.
   - The minimum vertex cover size was 2.

2. `experiment_02_pcsm_rejection.py`
   - Z3 rejected a mutation that left an edge uncovered.
   - The invalid mutation was not accepted.

3. `experiment_03_smtlib_test.py`
   - Z3 successfully parsed and solved MVC constraints
     expressed directly in SMT-LIB.

Detailed experiment reports are stored in:

`experiments/phase2/`

### 6.6.4 Limitations

1. The experiments cover small MVC examples only.
2. They do not establish correctness for every possible graph.
3. A successful SMT constraint check does not prove
   arbitrary executable program correctness.
4. Additional experiments are required before extending
   the constraint framework to other problem domains.

### 6.6.5 Decision Status

[DECISION] OQ-002 is CLOSED under DEC-001.
Option A (SMT-LIB expressions evaluated using Z3) is adopted
for the MVC demonstrator.

This decision does not claim correctness of arbitrary executable
algorithms or extend the MVP beyond Minimum Vertex Cover.



## 6.7 Proof Obligations and Rejection Workflow

### 6.7.1 Purpose

[REQUIREMENT] Every proposed structural mutation must be evaluated
against the applicable SAG constraints and invariants before acceptance.

A proof obligation represents a condition that must be checked
to determine whether a proposed mutation is valid.

### 6.7.2 Proof Obligation Generation

[PROPOSED] MOD-A-008 generates proof obligations by:

1. Receiving a mutation proposal from MOD-A-007.
2. Identifying the nodes and edges affected by the mutation.
3. Identifying the invariants associated with the affected structures.
4. Generating corresponding proof obligations.
5. Passing the obligations to the constraint evaluation mechanism.

### 6.7.3 MVC Proof Obligations

[REQUIREMENT] For the MVC demonstrator, the following feasibility
constraint must hold:

For every edge (u, v):

u belongs to C OR v belongs to C.

[PROPOSED] The constraint is represented using Boolean variables
and evaluated using SMT-LIB expressions with Z3.

[REQUIREMENT] During mutation evaluation, Boolean variables must
represent the actual selection decisions in the proposed candidate.
The solver must evaluate the proposed candidate's fixed assignments
rather than freely choosing alternative assignments.

A SAT result is evidence that the evaluated candidate satisfies
the encoded constraints only when its proposed assignments are fixed.

### 6.7.4 Mutation Evaluation Workflow

[PROPOSED] The workflow is:

1. Receive the mutation proposal.
2. Preserve the original parent SAG.
3. Construct the proposed candidate SAG.
4. Identify affected invariants.
5. Generate proof obligations.
6. Encode applicable constraints.
7. Evaluate the constraints using Z3.
8. Record the solver result.
9. Accept or reject the mutation.
10. Record evidence and lineage.

### 6.7.5 Decision Rules

| Evaluation result | Mutation decision |
|---|---|
| All mandatory constraints are satisfied | Eligible for acceptance |
| A mandatory constraint is violated | Rejected |
| Solver returns unknown | Unresolved; not accepted as proven |
| Solver execution fails | Evaluation failure; not accepted |
| Required obligation is missing | Evaluation incomplete; not accepted |

[REQUIREMENT] A solver result of SAT establishes satisfaction
of the encoded constraints for the evaluated model only.

[REQUIREMENT] A solver result of UNSAT indicates that the
encoded constraints cannot be satisfied together.

[REQUIREMENT] An unresolved or failed evaluation must never
be silently treated as a successful proof.

### 6.7.6 Evidence Recording

Every evaluation must record:

- Mutation proposal identifier.
- Parent genome identifier.
- Resulting genome identifier, if generated.
- Affected invariant identifiers.
- Generated proof obligations.
- Constraint representation.
- Solver name and version.
- Solver result.
- Final mutation decision.
- Evaluation timestamp.

### 6.7.7 Parent Preservation

[REQUIREMENT] A rejected mutation must not modify its parent SAG.

The original candidate must remain available for further
evolutionary operations.

### 6.7.8 Verification Obligations

1. Verify that required proof obligations are generated.
2. Verify that violated MVC feasibility constraints cause rejection.
3. Verify that unresolved solver results do not cause acceptance.
4. Verify that rejected mutations preserve their parent SAG.
5. Verify that every evaluation produces an evidence record.

### 6.7.9 Traceability

MOD-A-007, MOD-A-008, MOD-A-009, RC-001, RC-002,
OQ-002, OQ-012.



## 6.8 Provenance and Lineage

### 6.8.1 Purpose

[REQUIREMENT] Every candidate SAG must maintain provenance
and lineage information throughout synthesis and evolution.

Provenance records how a candidate was created.

Lineage records the relationship between a candidate
and its parent candidates.

### 6.8.2 Provenance Information

[PROPOSED] Each candidate must record:

1. Genome identifier.
2. Creation timestamp.
3. Generation method.
4. Generation policy identifier.
5. Source ProblemSpecification identifier.
6. Originating module identifier.
7. Relevant experiment or configuration reference.

### 6.8.3 Lineage Information

[PROPOSED] Each evolved candidate must record:

1. Its own genome identifier.
2. Parent genome identifier or identifiers.
3. Evolutionary operation performed.
4. Mutation operator identifier, where applicable.
5. Mutation proposal identifier.
6. Resulting genome identifier.
7. Related proof obligation identifiers.

For crossover, both parent genome identifiers must be recorded.

### 6.8.4 Lineage Relationships

[REQUIREMENT] A candidate produced through mutation must
reference its original parent candidate.

[REQUIREMENT] A candidate produced through crossover must
reference both parent candidates.

[REQUIREMENT] Original candidates generated by MOD-A-006
must record their generation provenance.

### 6.8.5 Traceability

[PROPOSED] Candidate provenance and lineage must allow the
system to trace a candidate back to:

- Its original problem specification.
- Its generation process.
- Its parent candidates.
- Its evolutionary operations.
- Its associated proof obligations.
- Its recorded verification results.

### 6.8.6 Failure Handling

1. Missing required provenance must be reported.
2. Missing parent references must be reported.
3. Invalid lineage references must be rejected.
4. A candidate with incomplete lineage must not be
   silently treated as fully traceable.

### 6.8.7 Verification Obligations

1. Verify that every generated candidate has provenance.
2. Verify that mutation records identify the parent candidate.
3. Verify that crossover records identify both parents.
4. Verify that candidate identifiers are unique.
5. Verify that lineage can be traced across multiple generations.
6. Verify that proof obligation references remain associated
   with the corresponding mutation.

### 6.8.8 Traceability

MOD-A-006, MOD-A-007, MOD-A-008, MOD-A-009,
RC-001, RC-002.



## 6.9 Verification and Testing Requirements

### 6.9.1 Purpose

[REQUIREMENT] Candidate synthesis, evolution and proof-constrained
structural mutation must be tested to ensure that generated candidates
follow the defined SAG contracts and applicable constraints.

### 6.9.2 Candidate Synthesis Tests — MOD-A-006

The following tests are required:

1. Verify that valid MVC specifications generate candidate SAGs.
2. Verify that unsupported problem domains are rejected.
3. Verify that generated candidates contain unique genome identifiers.
4. Verify that every generated candidate contains provenance.
5. Verify that candidate generation does not bypass SAG validation.

### 6.9.3 Evolution and Mutation Tests — MOD-A-007

The following tests are required:

1. Verify that node mutation produces a valid mutation proposal.
2. Verify that edge mutation respects declared edge compatibility.
3. Verify that subgraph mutation preserves required SAG structure.
4. Verify that crossover identifies both parent candidates.
5. Verify that every evolutionary operation records lineage.
6. Verify that mutation operates on SAG structures rather than source-code strings.

[PROPOSED] The exact mutation operators and their eligibility
rules require further specification.

### 6.9.4 PCSM Tests — MOD-A-008

The following tests are required:

1. Verify that affected invariants are identified.
2. Verify that applicable proof obligations are generated.
3. Verify that a mutation violating MVC feasibility is rejected.
4. Verify that a mutation satisfying all encoded mandatory
   constraints is eligible for acceptance.
5. Verify that unresolved solver results do not cause acceptance.
6. Verify that solver failures are recorded.
7. Verify that rejected mutations do not modify their parent SAG.

### 6.9.5 Solver Tests

[PROPOSED] Z3 is used as the constraint evaluation engine
for the MVC demonstrator.

Testing must include:

- SAT results for satisfiable constraint instances.
- UNSAT results for unsatisfiable constraint instances.
- Unknown results where solver evaluation is inconclusive.
- Handling of solver execution failures.
- Validation of the SMT-LIB constraint representation.

### 6.9.6 Provenance and Lineage Tests

The following tests are required:

1. Verify that every candidate has provenance information.
2. Verify that mutation records identify their parent.
3. Verify that crossover records identify both parents.
4. Verify that lineage can be followed across generations.
5. Verify that missing or invalid lineage references are reported.

### 6.9.7 Verification State Handling

[REQUIREMENT] The verification states defined in the
Phase 1 SAG specification must remain unchanged:

- Verified
- Tested
- Unverified
- Rejected

[REQUIREMENT] A successful Z3 constraint check must not
automatically mark an executable candidate as Verified.

[REQUIREMENT] Candidates with unresolved proof obligations
must not be represented as having fully discharged obligations.

### 6.9.8 Test Evidence

Each test execution should record:

1. Test identifier.
2. Module identifier.
3. Input candidate or mutation proposal.
4. Expected result.
5. Actual result.
6. Solver result, where applicable.
7. Pass or fail status.
8. Evidence location.

### 6.9.9 Traceability

MOD-A-006, MOD-A-007, MOD-A-008, MOD-A-009,
RC-001, RC-002, OQ-002, OQ-010, OQ-011, OQ-012.


**Open questions:** OQ-010, OQ-011, OQ-012, OQ-015.
**Closed questions:** OQ-002 (DEC-001).
**Traceability:** RC-001 (SAG), RC-002 (PCSM), REQ-MVC-001, MOD-A-006, MOD-A-007, MOD-A-008.
