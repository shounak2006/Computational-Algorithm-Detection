# Section 5 — Semantic Algorithm Genome (SAG) Formal Specification

**Section owner:** Taha (Phase 1)  
**Research contribution:** RC-001 (SAG)  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]  
**CODE-ADJACENT: CONTRACT ONLY** for all interface-like content.

---

## 5.1 Conceptual model

[REQUIREMENT] A SAG is a typed computational graph representing:

- operations
- data dependencies
- control flow
- mathematical invariants
- preconditions
- postconditions
- complexity information
- transformation constraints

[REQUIREMENT] A SAG is not merely a source-code string. Modifying source text does not necessarily modify the underlying algorithmic strategy.

[PROPOSED] SAG is defined as a tuple $(N, E, \tau, I, C)$ where:

- $N$ = set of typed nodes
- $E$ = set of typed directed edges
- $\tau$ = type assignment
- $I$ = invariant set
- $C$ = control-flow structure

[OPEN QUESTION] OQ-010 — the source does not provide a complete formal grammar. The tuple above is a proposed formalisation.

---

## 5.2 Node types

| Node ID | Category | Meaning | Attributes | Type constraints | Incoming edge constraints | Outgoing edge constraints | Preconditions | Postconditions | Invariants | Source reference |
|---|---|---|---|---|---|---|---|---|---|---|
| N-INPUT | Data | Receives problem input | input_type, schema | Input type must match problem spec | None or entry | Data dependency | Problem spec valid | Input well-formed | Input satisfies spec | Stage 2 example |
| N-OP | Operation | Performs a computation | operation_kind, parameters | Parameter types declared | Data dependency | Data dependency or control | Inputs available | Output type matches declaration | Operation semantics declared | Stage 2 example |
| N-CONTROL | Control | Branch, loop, termination | control_kind, condition | Condition well-typed | Control or data | Control | Condition evaluable | Control-flow semantics defined | Termination condition declared | Stage 2 example |
| N-INVARIANT | Property | Declares a mathematical invariant | invariant_id, statement | Statement well-formed | Data or control | None | Invariant scope defined | Invariant preserved or explicitly changed | Invariant must be preserved across permitted mutations | Stage 2 |
| N-RETURN | Output | Returns solution | output_type | Output type matches spec | Data dependency | None | Solution constructed | Output satisfies postcondition | Output type invariant | Stage 2 example |

[PROPOSED] Additional node types (scoring, selection, termination-check) appear in the blueprint examples but the source does not provide a complete final node vocabulary. They are marked [PROPOSED] until a source-approved IR specification exists.

---

## 5.3 Edge types

| Edge ID | Meaning | Permitted source nodes | Permitted target nodes | Direction | Cardinality | Semantic meaning | Constraints | Source reference |
|---|---|---|---|---|---|---|---|---|
| E-DATA | Data dependency | N-INPUT, N-OP, N-CONTROL | N-OP, N-CONTROL, N-RETURN | Source to target | Many-to-many | Target consumes source output | Type compatibility required | Stage 2 example |
| E-CONTROL | Execution dependency | N-CONTROL, N-OP | N-OP, N-CONTROL | Source to target | Many-to-many | Target executes after source | Must not create invalid control cycles | Stage 2 example |
| E-INV | Invariant attachment | N-INVARIANT | N-OP, N-CONTROL | Invariant to governed node | Many-to-one | Invariant applies to target | Target must declare scope | Stage 2 |
| E-OUTPUT | Output dependency | N-OP, N-CONTROL | N-RETURN | Source to target | Many-to-one | Target returns source output | Output type must match spec | Stage 2 example |

---

## 5.4 Typing rules

[REQUIREMENT] Well-formedness:

1. Every node has exactly one declared type.
2. Every edge connects nodes with compatible types.
3. Every N-OP has all required inputs satisfied by incoming E-DATA edges or declared constants.
4. Every N-CONTROL condition is well-typed.
5. Every N-INVARIANT is attached to at least one governed node.
6. Every N-RETURN is reachable from an entry node via valid edges.
7. No E-CONTROL cycle exists unless it is part of a declared loop with a termination condition.

[PROPOSED] Type judgment: $\Gamma \vdash n : \tau$ means node $n$ has type $\tau$ under context $\Gamma$. An edge $e = (n_1, n_2)$ is valid if $\tau(n_1)$ and $\tau(n_2)$ satisfy the edge's compatibility rule.

[OPEN QUESTION] OQ-011 — the source does not define a complete type system. The rules above are proposed.

---

## 5.5 Control-flow semantics

[PROPOSED] Execution model:

| Concept | Specification |
|---|---|
| Entry | Exactly one entry node |
| Order | Determined by E-CONTROL and E-DATA dependencies |
| Branch | N-CONTROL with branch condition; both branches must be well-typed |
| Loop | N-CONTROL with loop condition and declared termination condition |
| Termination | Reach N-RETURN or declared termination state |
| Failure | Invalid state transitions produce a verification failure, not silent continuation |

[REQUIREMENT] Formal semantics must be distinguished from informal explanation.

---

## 5.6 Invariant taxonomy

| Invariant ID | Statement | Scope | Preservation requirement | Verification mechanism | Failure interpretation |
|---|---|---|---|---|---|
| INV-FEAS | $\forall (u,v) \in E,\; u \in C \lor v \in C$ | MVC candidate | Must hold for any candidate claimed feasible | Property-based testing, Z3 for small instances | Candidate is Rejected if violated |
| INV-TYPE | Every operation input type matches its declaration | All SAGs | Must hold before execution | Static type check | Candidate is invalid |
| INV-TERM | Declared loops terminate under stated conditions | All loops | Must be declared; proof may be empirical | Invariant check, testing | Candidate is Unverified until evidence exists |
| INV-OUTPUT | Output type and shape match problem spec | All candidates | Must hold on return | Postcondition check | Candidate is Rejected |

[REQUIREMENT] The feasibility invariant for MVC is explicitly defined in the source. Other invariants are [PROPOSED] until the source provides a complete invariant vocabulary.

---

## 5.7 Precondition and postcondition model

[PROPOSED] Each SAG node may carry:

| Field | Meaning |
|---|---|
| preconditions | Conditions that must hold before node execution |
| postconditions | Conditions that must hold after node execution |
| resource_constraints | Time, memory or size assumptions |
| side_effects | Permitted state changes |

[REQUIREMENT] Preconditions and postconditions must be expressible in a form that can be attached to verification obligations. The source does not define a specific specification language.

---

## 5.8 Complexity annotation schema

| Field | Meaning |
|---|---|
| time_claim | Declared time complexity, e.g. $O(n^2)$ |
| space_claim | Declared space complexity |
| parameter_definitions | Definitions of $n$, $m$, etc. |
| case_interpretation | Worst-case, average-case or expected-case |
| evidence_source | Formal proof, empirical measurement or author claim |
| confidence_or_proof_status | Proven, tested, unverified or proposed |

[REQUIREMENT] Theoretical complexity must be distinguished from empirical runtime. They are not interchangeable.

---

## 5.9 Transformation constraints

[PROPOSED] A transformation $A \rightarrow A'$ is admissible only if:

1. $A'$ is well-formed under the typing rules.
2. Every invariant affected by the transformation has either been preserved or explicitly recorded as changed with a new obligation.
3. The transformation does not introduce an undeclared control-flow cycle.
4. The transformation does not remove an output path required by the problem specification.

[REQUIREMENT] This section connects to PCSM (Section 6) but does not redefine PCSM.

---

## 5.10 Serialisation field table

| Field | Meaning | Required |
|---|---|---|
| schema_id | SAG schema identifier | Yes |
| schema_version | Schema version | Yes |
| genome_id | Stable genome identifier | Yes |
| node_records | List of typed nodes | Yes |
| edge_records | List of typed edges | Yes |
| type_information | Type assignments | Yes |
| invariant_references | Invariant IDs and expressions | Yes |
| complexity_annotations | Complexity claims and status | Optional |
| provenance | Origin and history | Yes |
| lineage | Parent genome IDs | Yes |
| verification_state | Verified / Tested / Unverified / Rejected | Yes |
| serialisation_version | Serialisation format version | Yes |

[REQUIREMENT] No JSON implementation file is provided in this design document.

---

## 5.11 SAG-to-executable mapping contract

CODE-ADJACENT: CONTRACT ONLY

| Field | Content |
|---|---|
| Contract name | SAGToExecutableMapping |
| Owner | System A - Representation module |
| Inputs | Validated SAG, target execution environment specification |
| Outputs | Executable candidate reference, mapping evidence record |
| Preconditions | SAG is well-formed and type-consistent |
| Postconditions | Executable artifact is linked to its source SAG and lineage |
| Mapping obligations | Every operation node must have a declared executable correspondence; every invariant must be either enforced at runtime or recorded as a verification obligation |
| Semantics preservation | [OPEN QUESTION] OQ-012 — the source requires the mapping contract but does not provide a proof system. The mapping must not be claimed semantics-preserving until the proof obligation is discharged. |
| Unsupported structures | Structures without an executable correspondence must be rejected and recorded |
| Validation | Type check, invariant presence check, output-path check |
| Error handling | Mapping failure produces an Unverified or Rejected status, never silent success |
| Traceability | Genome ID, executable ID, obligation IDs, experiment ID |

[REQUIREMENT] Z3 verifying a formal encoding is not equivalent to proving correctness of an arbitrary executable program. The mapping contract must preserve this distinction.

---

**Open questions:** OQ-010 (complete SAG grammar), OQ-011 (complete type system), OQ-012 (semantics-preservation proof obligations).  
**Assumptions introduced:** ASM-005 (the proposed tuple and typing rules are a starting formalisation).  
**Traceability:** RC-001 (SAG), REQ-MVC-001, MOD-SAG, INV-FEAS, INV-TYPE, PO-SAG-001.
