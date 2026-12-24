
# Experiment 02 — PCSM Mutation Rejection using Z3

**Status:** Successful

## Objective

Demonstrate that a proposed mutation violating
the MVC feasibility invariant is rejected.

## Original Graph

Vertices: {0, 1, 2}

Edges:
- (0, 1)
- (1, 2)
- (0, 2)

## Parent Candidate

Vertex cover: {0, 1}

## Mutation Proposal

Remove vertex 0.

Mutated vertex cover: {1}

## Constraint

For every edge (u, v):

selected[u] OR selected[v]

## Solver Result

Mutation decision: REJECTED

Reason: The edge (0, 2) is not covered.

## Conclusion

Z3 successfully identified that the proposed mutation
violates the MVC feasibility invariant.

The mutation was rejected rather than accepted.

## Limitation

This experiment demonstrates rejection for one
specific invalid mutation. It does not establish
correctness for every possible mutation or graph.
