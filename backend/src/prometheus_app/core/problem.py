from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class MVCProblem(BaseModel):
    """A simple undirected graph and the Minimum Vertex Cover objective."""

    model_config = ConfigDict(extra="forbid")

    problem_type: str = "minimum_vertex_cover"
    vertices: list[int] = Field(default_factory=list, max_length=300)
    edges: list[tuple[int, int]] = Field(default_factory=list, max_length=100_000)
    directed: bool = False

    @field_validator("problem_type")
    @classmethod
    def only_mvc(cls, value: str) -> str:
        if value != "minimum_vertex_cover":
            raise ValueError("This MVP supports only 'minimum_vertex_cover'.")
        return value

    @field_validator("directed")
    @classmethod
    def require_undirected(cls, value: bool) -> bool:
        if value:
            raise ValueError("Minimum Vertex Cover MVP requires an undirected graph.")
        return value

    @model_validator(mode="after")
    def validate_graph(self) -> MVCProblem:
        vertex_set = set(self.vertices)
        if len(vertex_set) != len(self.vertices):
            raise ValueError("vertices must be unique.")
        normalized: set[tuple[int, int]] = set()
        for u, v in self.edges:
            if u == v:
                raise ValueError(f"Self-loops are not supported: ({u}, {v}).")
            if u not in vertex_set or v not in vertex_set:
                raise ValueError(f"Edge ({u}, {v}) refers to a vertex not in vertices.")
            edge = (u, v) if u < v else (v, u)
            if edge in normalized:
                raise ValueError(f"Duplicate undirected edge: {edge}.")
            normalized.add(edge)
        return self

    def normalized_edges(self) -> list[tuple[int, int]]:
        return sorted((min(u, v), max(u, v)) for u, v in self.edges)

    def to_canonical_dict(self) -> dict:
        return {
            "problem_type": self.problem_type,
            "vertices": sorted(self.vertices),
            "edges": [list(e) for e in self.normalized_edges()],
            "directed": False,
        }
