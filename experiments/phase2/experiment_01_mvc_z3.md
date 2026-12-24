
# Experiment 01 — MVC Constraint Solving with Z3

**Status:** Successful

## Objective

Demonstrate that Z3 can encode and solve the
Minimum Vertex Cover (MVC) feasibility constraint.

## Graph

Vertices: {0, 1, 2}

Edges:
- (0, 1)
- (1, 2)
- (0, 2)

## Constraint

For every edge (u, v):

selected[u] OR selected[v]

The objective is to minimize the number of selected vertices.

## Solver

- Python: 3.12.10
- Z3: 5.5.0
- Solver: Z3 Optimize

## Result

Satisfiable: True

Selected vertices: [0, 1]

Vertex cover size: 2

## Conclusion

Z3 successfully found a valid minimum vertex cover
for the test graph.

The experiment demonstrates that MVC feasibility
constraints can be represented and optimized using Z3.

## Limitation

This experiment validates one small MVC instance.
It does not establish correctness for all graphs or
prove executable algorithm correctness.
