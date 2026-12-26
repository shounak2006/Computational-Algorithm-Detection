from __future__ import annotations

from prometheus_app.core.problem import MVCProblem
from pydantic import BaseModel, ConfigDict, Field


class DiscoveryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    problem: MVCProblem
    population_size: int = Field(default=12, ge=2, le=40)
    generations: int = Field(default=3, ge=0, le=20)
    seed: int = Field(default=42, ge=0, le=2**31 - 1)


class VerificationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    problem: MVCProblem
    cover: list[int]


class ProblemValidationResponse(BaseModel):
    valid: bool
    problem_type: str
    vertex_count: int
    edge_count: int
    canonical_problem: dict


class ProblemValidationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    problem: MVCProblem
