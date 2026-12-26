import pytest
from prometheus_app.core.problem import MVCProblem
from prometheus_app.core.sag import SAG, build_mvc_sag
from pydantic import ValidationError


def test_valid_mvc_problem_normalizes_edges():
    problem = MVCProblem(vertices=[2, 0, 1], edges=[(2, 1), (0, 1)])
    assert problem.normalized_edges() == [(0, 1), (1, 2)]


def test_rejects_missing_vertex_reference():
    with pytest.raises(ValidationError):
        MVCProblem(vertices=[0, 1], edges=[(0, 2)])


def test_rejects_duplicate_edges_in_reverse_order():
    with pytest.raises(ValidationError):
        MVCProblem(vertices=[0, 1], edges=[(0, 1), (1, 0)])


def test_sag_is_structured_and_valid():
    sag = build_mvc_sag("max_degree")
    assert sag.schema_id == "prometheus.sag.mvc"
    assert len(sag.nodes) == 4
    assert len(sag.edges) == 3
    assert sag.genome_id
    assert sag.verification_state == "Unverified"
    assert sag.lineage == []
    assert sag.invariant_references[0]["invariant_id"] == "INV-FEAS"


def test_sag_rejects_unknown_edge_node():
    data = build_mvc_sag("max_degree").model_dump()
    data["edge_records"][0]["target"] = "not-a-node"
    with pytest.raises(ValidationError):
        SAG.model_validate(data)
