
from z3 import *

smtlib_constraints = """
(declare-const x0 Bool)
(declare-const x1 Bool)
(declare-const x2 Bool)

(assert (or x0 x1))
(assert (or x1 x2))
(assert (or x0 x2))
"""

solver = Solver()
solver.from_string(smtlib_constraints)

result = solver.check()

print("SMT-LIB result:", result)

if result == sat:
    print("SMT-LIB constraints successfully solved.")
    print("Model:", solver.model())
else:
    print("No valid solution.")
