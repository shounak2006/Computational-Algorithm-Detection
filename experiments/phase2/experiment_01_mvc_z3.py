
from z3 import *

# Minimum Vertex Cover (MVC) experiment

# Graph:
# Vertices: 0, 1, 2
# Edges: (0, 1), (1, 2), (0, 2)

vertices = [0, 1, 2]
edges = [(0, 1), (1, 2), (0, 2)]

# Create a Boolean variable for each vertex.
# True means the vertex belongs to the vertex cover.
selected = {
    v: Bool(f"selected_{v}")
    for v in vertices
}

solver = Optimize()

# Every edge must have at least one selected endpoint.
for u, v in edges:
    solver.add(Or(selected[u], selected[v]))

# Minimize the number of selected vertices.
solver.minimize(
    Sum([If(selected[v], 1, 0) for v in vertices])
)

# Solve the constraints.
if solver.check() == sat:
    model = solver.model()

    cover = [
        v for v in vertices
        if is_true(model.evaluate(selected[v]))
    ]

    print("Satisfiable:", True)
    print("Selected vertices:", cover)
    print("Vertex cover size:", len(cover))
else:
    print("No solution found.")
