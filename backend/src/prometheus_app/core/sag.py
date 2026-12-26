from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, model_validator


class SAGNode(BaseModel):
    model_config = ConfigDict(extra="forbid")
    node_id: str
    node_type: str  # Frozen Phase 1 vocabulary: N-INPUT, N-OP, N-CONTROL, N-INVARIANT, N-RETURN
    operation_kind: str | None = None
    parameters: dict[str, Any] = Field(default_factory=dict)
    declared_type: str
    invariant_ids: list[str] = Field(default_factory=list)
    preconditions: list[str] = Field(default_factory=list)
    postconditions: list[str] = Field(default_factory=list)


class SAGEdge(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source: str
    target: str
    edge_type: str  # Frozen Phase 1 vocabulary: E-DATA, E-CONTROL, E-INV, E-OUTPUT


class SAG(BaseModel):
    """Versioned SAG serialized with the required Phase 1 field contract."""

    model_config = ConfigDict(extra="forbid")
    schema_id: str = "prometheus.sag.mvc"
    schema_version: str = "1.0.0"
    genome_id: str = Field(default_factory=lambda: str(uuid4()))
    node_records: list[SAGNode]
    edge_records: list[SAGEdge]
    type_information: dict[str, str]
    invariant_references: list[dict[str, str]]
    complexity_annotations: list[dict[str, str]] = Field(default_factory=list)
    provenance: dict[str, Any]
    lineage: list[str] = Field(default_factory=list)
    verification_state: str = "Unverified"
    serialisation_version: str = "1.0"
    preconditions: list[str] = Field(default_factory=list)
    postconditions: list[str] = Field(default_factory=list)
    created_at_utc: str = Field(default_factory=lambda: datetime.now(UTC).isoformat())

    @property
    def sag_id(self) -> str:
        return self.genome_id

    @property
    def nodes(self) -> list[SAGNode]:
        return self.node_records

    @property
    def edges(self) -> list[SAGEdge]:
        return self.edge_records

    @model_validator(mode="after")
    def validate_structure(self) -> SAG:
        ids = [n.node_id for n in self.node_records]
        if len(ids) != len(set(ids)):
            raise ValueError("SAG node IDs must be unique.")
        node_map = {n.node_id: n for n in self.node_records}
        valid_edge_types = {"E-DATA", "E-CONTROL", "E-INV", "E-OUTPUT"}
        for edge in self.edge_records:
            if edge.source not in node_map or edge.target not in node_map:
                raise ValueError("SAG edge references a missing node.")
            if edge.edge_type not in valid_edge_types:
                raise ValueError(f"Unsupported SAG edge type: {edge.edge_type}")
            source = node_map[edge.source].node_type
            target = node_map[edge.target].node_type
            allowed = {
                "E-DATA": source in {"N-INPUT", "N-OP", "N-CONTROL"}
                and target in {"N-OP", "N-CONTROL", "N-RETURN"},
                "E-CONTROL": source in {"N-CONTROL", "N-OP"} and target in {"N-OP", "N-CONTROL"},
                "E-INV": source == "N-INVARIANT" and target in {"N-OP", "N-CONTROL"},
                "E-OUTPUT": source in {"N-OP", "N-CONTROL"} and target == "N-RETURN",
            }[edge.edge_type]
            if not allowed:
                raise ValueError(f"Invalid {edge.edge_type} connection: {source} -> {target}.")
        if sum(n.node_type == "N-INPUT" for n in self.node_records) != 1:
            raise ValueError("SAG must have exactly one N-INPUT node.")
        if sum(n.node_type == "N-RETURN" for n in self.node_records) != 1:
            raise ValueError("SAG must have exactly one N-RETURN node.")
        operations = [n for n in self.node_records if n.node_type == "N-OP"]
        if len(operations) != 1 or operations[0].operation_kind != "mvc_greedy":
            raise ValueError("MVP SAG must contain exactly one supported mvc_greedy N-OP.")
        if not any(
            e.edge_type == "E-DATA" and e.target == operations[0].node_id for e in self.edge_records
        ):
            raise ValueError("N-OP must receive its input through E-DATA.")
        if not any(
            e.edge_type == "E-INV" and e.target == operations[0].node_id for e in self.edge_records
        ):
            raise ValueError("MVC operation must have its feasibility invariant attached.")
        if not any(
            e.edge_type == "E-OUTPUT" and e.source == operations[0].node_id
            for e in self.edge_records
        ):
            raise ValueError("MVC operation must connect to N-RETURN through E-OUTPUT.")
        if self.type_information.keys() != set(ids):
            raise ValueError("type_information must declare exactly one type for every node.")
        for node in self.node_records:
            if self.type_information[node.node_id] != node.declared_type:
                raise ValueError(f"Type information mismatch for node {node.node_id}.")
        for node in self.node_records:
            if node.node_type == "N-INVARIANT" and not any(
                edge.edge_type == "E-INV" and edge.source == node.node_id
                for edge in self.edge_records
            ):
                raise ValueError(
                    f"Invariant node {node.node_id} is not attached to a governed operation."
                )
        # N-RETURN must be reachable from N-INPUT through the declared dependency graph.
        adjacency: dict[str, list[str]] = {node_id: [] for node_id in ids}
        for edge in self.edge_records:
            if edge.edge_type in {"E-DATA", "E-CONTROL", "E-OUTPUT"}:
                adjacency[edge.source].append(edge.target)
        start = next(node.node_id for node in self.node_records if node.node_type == "N-INPUT")
        target = next(node.node_id for node in self.node_records if node.node_type == "N-RETURN")
        seen, stack = set(), [start]
        while stack:
            current = stack.pop()
            if current == target:
                break
            if current not in seen:
                seen.add(current)
                stack.extend(adjacency[current])
        else:
            raise ValueError("N-RETURN is not reachable from N-INPUT.")
        if self.verification_state not in {"Verified", "Tested", "Unverified", "Rejected"}:
            raise ValueError("Invalid SAG verification state.")
        return self


def build_mvc_sag(
    heuristic: str,
    tie_break: str = "lowest_id",
    randomization: float = 0.0,
    lineage_parents: list[str] | None = None,
) -> SAG:
    nodes = [
        SAGNode(
            node_id="n_input",
            node_type="N-INPUT",
            declared_type="MVCProblem",
            parameters={"schema": "MVCProblem"},
        ),
        SAGNode(
            node_id="n_greedy",
            node_type="N-OP",
            operation_kind="mvc_greedy",
            declared_type="VertexCover",
            parameters={
                "heuristic": heuristic,
                "tie_break": tie_break,
                "randomization": randomization,
            },
            invariant_ids=["INV-FEAS"],
        ),
        SAGNode(
            node_id="n_invariant",
            node_type="N-INVARIANT",
            declared_type="BooleanProperty",
            parameters={"invariant_id": "INV-FEAS"},
        ),
        SAGNode(
            node_id="n_return",
            node_type="N-RETURN",
            declared_type="VertexCover",
            parameters={"schema": "VertexCover"},
        ),
    ]
    return SAG(
        node_records=nodes,
        edge_records=[
            SAGEdge(source="n_input", target="n_greedy", edge_type="E-DATA"),
            SAGEdge(source="n_invariant", target="n_greedy", edge_type="E-INV"),
            SAGEdge(source="n_greedy", target="n_return", edge_type="E-OUTPUT"),
        ],
        type_information={n.node_id: n.declared_type for n in nodes},
        invariant_references=[
            {
                "invariant_id": "INV-FEAS",
                "expression": "For every edge (u,v), u is selected or v is selected.",
                "scope": "MVC candidate output",
            }
        ],
        complexity_annotations=[
            {
                "time_claim": "O(|V|(|V|+|E|))",
                "space_claim": "O(|V|+|E|)",
                "parameter_definitions": "V = vertices; E = edges",
                "case_interpretation": "worst-case",
                "evidence_source": "algorithmic analysis of the reference implementation",
                "confidence_or_proof_status": "proposed; validate during implementation review",
            }
        ],
        provenance={
            "origin": "MOD-A-006 candidate synthesis",
            "generator": "mvc_greedy_template_registry",
        },
        lineage=list(lineage_parents or []),
        verification_state="Unverified",
        preconditions=["Input is a validated finite undirected simple graph."],
        postconditions=["Output is a subset of input vertices and covers every input edge."],
    )
