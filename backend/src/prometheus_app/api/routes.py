from __future__ import annotations

import hmac

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.security import APIKeyHeader
from prometheus_app import __version__
from prometheus_app.ai.config import AISettings
from prometheus_app.ai.schemas import AIGenerateRequest, AIGenerateResponse
from prometheus_app.ai.service import AIProviderError, AIService
from prometheus_app.api.schemas import (
    DiscoveryRequest,
    ProblemValidationRequest,
    ProblemValidationResponse,
    VerificationRequest,
)
from prometheus_app.discovery.evolution import run_discovery
from prometheus_app.evaluation.benchmarks import benchmark_problem
from prometheus_app.verification.mvc import verify_cover

router = APIRouter(prefix="/api/v1")
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def require_api_key(
    request: Request, supplied_key: str | None = Depends(api_key_header)
) -> None:
    expected = request.app.state.settings.api_key
    if not supplied_key or not hmac.compare_digest(
        supplied_key.encode("utf-8"), expected.encode("utf-8")
    ):
        raise HTTPException(status_code=401, detail="A valid X-API-Key header is required.")


@router.get("/health")
def health(request: Request) -> dict:
    return {
        "status": "ok",
        "service": "PROMETHEUS",
        "version": __version__,
        "environment": request.app.state.settings.environment,
    }


@router.post(
    "/problems/validate",
    response_model=ProblemValidationResponse,
    dependencies=[Depends(require_api_key)],
)
def validate_problem(payload: ProblemValidationRequest) -> dict:
    problem = payload.problem
    return {
        "valid": True,
        "problem_type": problem.problem_type,
        "vertex_count": len(problem.vertices),
        "edge_count": len(problem.edges),
        "canonical_problem": problem.to_canonical_dict(),
    }


@router.post("/verification/mvc", dependencies=[Depends(require_api_key)])
def verify_mvc(payload: VerificationRequest, request: Request) -> dict:
    settings = request.app.state.settings
    result = verify_cover(payload.problem, payload.cover, timeout_ms=settings.solver_timeout_ms)
    return result.__dict__


@router.post("/discovery/runs", dependencies=[Depends(require_api_key)])
def create_discovery_run(payload: DiscoveryRequest, request: Request) -> dict:
    settings = request.app.state.settings
    if len(payload.problem.vertices) > settings.max_vertices:
        raise HTTPException(
            status_code=413,
            detail=f"Graph exceeds configured vertex limit ({settings.max_vertices}).",
        )
    if payload.population_size > settings.max_candidates:
        raise HTTPException(
            status_code=422,
            detail=f"population_size exceeds configured limit ({settings.max_candidates}).",
        )
    if payload.generations > settings.max_generations:
        raise HTTPException(
            status_code=422,
            detail=f"generations exceeds configured limit ({settings.max_generations}).",
        )

    semaphore = request.app.state.discovery_semaphore
    if not semaphore.acquire(blocking=False):
        raise HTTPException(
            status_code=429, detail="A discovery run is already active. Retry after it completes."
        )
    try:
        result = run_discovery(
            payload.problem,
            population_size=payload.population_size,
            generations=payload.generations,
            seed=payload.seed,
            solver_timeout_ms=settings.solver_timeout_ms,
        )
    finally:
        semaphore.release()
    from uuid import uuid4

    run_id = str(uuid4())
    config = {
        "population_size": payload.population_size,
        "generations": payload.generations,
        "seed": payload.seed,
        "solver_timeout_ms": settings.solver_timeout_ms,
    }
    repo = request.app.state.repository
    repo.save_run(run_id, payload.seed, payload.problem.to_canonical_dict(), config, result)
    for candidate in result["candidate_history"]:
        repo.save_artifact("sag_candidate", candidate["sag"])
    repo.save_artifact(
        "discovery_run",
        {
            "run_id": run_id,
            "config": config,
            "best_candidate_id": result["best_candidate"]["candidate_id"],
        },
    )
    return {"run_id": run_id, "status": "completed", "config": config, "result": result}


@router.get("/discovery/runs/{run_id}", dependencies=[Depends(require_api_key)])
def read_discovery_run(run_id: str, request: Request) -> dict:
    result = request.app.state.repository.get_run(run_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Discovery run not found.")
    return result


@router.get("/artifacts/{artifact_id}", dependencies=[Depends(require_api_key)])
def read_artifact(artifact_id: str, request: Request) -> dict:
    try:
        artifact = request.app.state.repository.read_artifact(artifact_id)
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    if artifact is None:
        raise HTTPException(status_code=404, detail="Artifact not found.")
    return artifact


@router.get("/artifacts", dependencies=[Depends(require_api_key)])
def list_artifacts(request: Request, limit: int = 50) -> dict:
    if limit < 1 or limit > 200:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 200.")
    items = request.app.state.repository.list_artifacts(limit)
    return {"items": items, "count": len(items)}


@router.post("/benchmarks/mvc", dependencies=[Depends(require_api_key)])
def run_mvc_benchmarks(payload: VerificationRequest, request: Request) -> dict:
    settings = request.app.state.settings
    if len(payload.problem.vertices) > settings.max_vertices:
        raise HTTPException(status_code=413, detail="Graph exceeds configured vertex limit.")
    return benchmark_problem(payload.problem, seed=42, timeout_ms=settings.solver_timeout_ms)


@router.get("/ai/providers", dependencies=[Depends(require_api_key)])
def list_ai_providers() -> dict:
    service = AIService(AISettings.from_env())
    return service.provider_catalog()


@router.get("/ai/health", dependencies=[Depends(require_api_key)])
async def ai_health() -> dict:
    service = AIService(AISettings.from_env())
    return await service.health()


@router.post(
    "/ai/generate",
    response_model=AIGenerateResponse,
    dependencies=[Depends(require_api_key)],
)
async def generate_ai_response(
    payload: AIGenerateRequest,
    x_groq_api_key: str | None = Header(default=None, alias="X-Groq-API-Key"),
    x_gemini_api_key: str | None = Header(default=None, alias="X-Gemini-API-Key"),
    x_anthropic_api_key: str | None = Header(
        default=None, alias="X-Anthropic-API-Key"
    ),
) -> dict:
    settings = AISettings.from_env()
    provider = (payload.provider or settings.default_provider).strip().lower()

    provider_keys = {
        "groq": x_groq_api_key,
        "gemini": x_gemini_api_key,
        "anthropic": x_anthropic_api_key,
    }

    selected_key = provider_keys.get(provider)
    selected_key = selected_key.strip() if selected_key else None
    selected_key = selected_key or None

    service = AIService(settings)

    try:
        return await service.generate(
            provider=provider,
            model=payload.model,
            prompt=payload.prompt,
            provider_api_key=selected_key,
            fallback_enabled=payload.fallback_enabled,
        )
    except AIProviderError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=str(exc),
        ) from exc
