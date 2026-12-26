from prometheus_app.core.sag import build_mvc_sag
from prometheus_app.verification.pcsm import validate_sag_mutation


def test_pcsm_accepts_registered_sag_configuration():
    result = validate_sag_mutation(build_mvc_sag("max_degree"))
    assert result.decision == "ACCEPTED"
    assert result.solver_status in {"SAT", "DETERMINISTIC_CHECK"}


def test_pcsm_rejects_unsupported_heuristic():
    result = validate_sag_mutation(build_mvc_sag("arbitrary_python"))
    assert result.decision == "REJECTED"
    assert result.solver_status in {"UNSAT", "DETERMINISTIC_CHECK"}


def test_pcsm_rejects_randomization_outside_policy():
    result = validate_sag_mutation(build_mvc_sag("max_degree", randomization=0.9))
    assert result.decision == "REJECTED"
