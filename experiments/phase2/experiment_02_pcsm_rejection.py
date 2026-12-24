
from z3 import *

# Experiment 02: PCSM Mutation Rejection

# Original graph
vertices = [0, 1, 2]
edges = [(0, 1), (1, 2), (0, 2)]

# Original valid vertex cover
parent_cover = {0, 1}

# Mutation proposal:
# Remove vertex 0 from the cover.
mutated_cover = {1}

print("Parent cover:", parent_cover)
print("Proposed mutated cover:", mutated_cover)

solver = Solver()

# Encode the proposed mutation as a fixed candidate.
selected = {
    v: Bool(f"selected_{v}")
    for v in vertices
}

for v in vertices:
    solver.add(selected[v] == (v in mutated_cover))

# Every edge must have at least one selected endpoint.
for u, v in edges:
    solver.add(Or(selected[u], selected[v]))

# Evaluate the proposed mutation.
result = solver.check()

if result == sat:
    print("Mutation decision: ACCEPTED")
    print("Reason: All MVC constraints are satisfied.")
else:
    print("Mutation decision: REJECTED")
    print("Reason: The mutation violates an MVC constraint.")
