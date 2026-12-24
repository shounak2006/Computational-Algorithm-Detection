
# Experiment 03 — SMT-LIB Constraint Evaluation using Z3

**Status:** Successful

## Objective

Verify that Z3 can directly parse and solve MVC
feasibility constraints expressed in SMT-LIB.

## Constraints

For every edge (u, v):

selected[u] OR selected[v]

## Solver

- Python: 3.12.10
- Z3: 5.5.0
- Input format: SMT-LIB
- Solver: Z3 Solver

## Result

SMT-LIB result: sat

Model:
- x0 = True
- x1 = True
- x2 = False

## Conclusion

Z3 successfully parsed and evaluated the MVC
constraints expressed directly in SMT-LIB.

This provides evidence that SMT-LIB can serve
as the constraint representation for the MVC
demonstrator.

## Limitation

This experiment checks feasibility, not
optimization or the correctness of arbitrary
executable algorithms.
