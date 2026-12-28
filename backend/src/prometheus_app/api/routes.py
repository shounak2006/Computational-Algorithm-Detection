from __future__ import annotations

import hmac
from dataclasses import replace
from typing import Annotated
from uuid import uuid4

from fastapi import (
    APIRouter,
    Cookie,
    Depends,
    Header,
    HTTPException,
    Request,
    Response,
    status,
)
from fastapi.security import APIKeyHeader
from prometheus_app import __version__
from prometheus_app.ai.config import AISettings
from prometheus_app.ai.schemas import (
    AIGenerateRequest,
    AIGenerateResponse,
    ProviderCredentialRequest,
)
from prometheus_app.ai.service import AIProviderError, AIService
from prometheus_app.api.schemas import (
    DiscoveryRequest,
    LoginRequest,
    ProblemValidationRequest,
    ProblemValidationResponse,
    RegisterRequest,
    VerificationRequest,
)
from prometheus_app.core.provider_credentials import (
    SUPPORTED_PROVIDERS,
    CredentialStoreError,
)
from prometheus_app.discovery.evolution import run_discovery
from prometheus_app.evaluation.benchmarks import benchmark_problem
from prometheus_app.verification.mvc import verify_cover

router = APIRouter(prefix="/api/v1")
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)

SESSION_COOKIE = "prometheus_session"
CSRF_COOKIE = "prometheus_csrf"
SESSION_MAX_AGE = 12 * 60 * 60


def _set_session_cookies(
    response: Response,
    request: Request,
    session_token: str,
    csrf_token: str,
) -> None:
    secure = request.app.state.settings.environment == "production"

    response.set_cookie(
        key=SESSION_COOKIE,
        value=session_token,
        max_age=SESSION_MAX_AGE,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/api/v1",
    )
    response.set_cookie(
        key=CSRF_COOKIE,
        value=csrf_token,
        max_age=SESSION_MAX_AGE,
        httponly=False,
        secure=secure,
        samesite="lax",
        path="/",
    )


def _clear_session_cookies(response: Response) -> None:
    response.delete_cookie(
        key=SESSION_COOKIE,
        path="/api/v1",
        httponly=True,
        samesite="lax",
    )
    response.delete_cookie(
        key=CSRF_COOKIE,
        path="/",
        httponly=False,
        samesite="lax",
    )


async def require_principal(
    request: Request,
    supplied_key: str | None = Depends(api_key_header),
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE),
    csrf_cookie: str | None = Cookie(default=None, alias=CSRF_COOKIE),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> dict:
    if session_token and supplied_key:
        raise HTTPException(
            status_code=400,
            detail="Use either a session or an API key, not both.",
        )

    if session_token:
        auth_store = request.app.state.auth_store
        user = auth_store.get_user_for_session(session_token)

        if user is None:
            raise HTTPException(status_code=401, detail="Authentication required.")

        if request.method.upper() not in {"GET", "HEAD", "OPTIONS"}:
            csrf_matches = (
                bool(csrf_cookie)
                and bool(csrf_header)
                and hmac.compare_digest(csrf_cookie, csrf_header)
                and auth_store.verify_csrf(session_token, csrf_cookie)
            )
            if not csrf_matches:
                raise HTTPException(status_code=403, detail="CSRF validation failed.")

        return {"kind": "user", "user_id": user["user_id"], "user": user}

    expected = request.app.state.settings.api_key
    if not supplied_key or not hmac.compare_digest(
        supplied_key.encode("utf-8"), expected.encode("utf-8")
    ):
        raise HTTPException(
            status_code=401,
            detail="A valid session or X-API-Key header is required.",
        )

    return {"kind": "system", "user_id": None, "user": None}

Principal = Annotated[dict, Depends(require_principal)]


def _require_system_ai(principal: dict) -> None:
    if principal["kind"] == "user":
        raise HTTPException(
            status_code=503,
            detail=(
                "Account-scoped AI credentials are not enabled yet. "
                "Configure your account provider credentials after that feature is available."
            ),
        )


def _validate_auth_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if not origin:
        return

    allowed_origins = {
        item.rstrip("/")
        for item in request.app.state.settings.allowed_origins
    }
    if origin.rstrip("/") not in allowed_origins:
        raise HTTPException(
            status_code=403,
            detail="Request origin is not allowed.",
        )


def _enforce_auth_rate_limit(
    request: Request,
    key: str,
    *,
    limit: int,
    window_seconds: int,
) -> None:
    retry_after = request.app.state.auth_store.consume_rate_limit(
        key,
        limit=limit,
        window_seconds=window_seconds,
    )
    if retry_after:
        raise HTTPException(
            status_code=429,
            detail="Too many authentication attempts. Please try again later.",
            headers={"Retry-After": str(retry_after)},
        )


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register_account(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    existing_session: str | None = Cookie(default=None, alias=SESSION_COOKIE),
) -> dict:
    _validate_auth_origin(request)

    if not request.app.state.settings.registration_enabled:
        raise HTTPException(status_code=403, detail="Account registration is currently disabled.")

    client_host = request.client.host if request.client else "unknown"
    _enforce_auth_rate_limit(
        request,
        f"register:ip:{client_host}",
        limit=5,
        window_seconds=3600,
    )

    auth_store = request.app.state.auth_store

    try:
        user = auth_store.register(payload.email, payload.password)
    except ValueError as exc:
        message = str(exc)
        code = 409 if "already exists" in message else 422
        raise HTTPException(status_code=code, detail=message) from exc

    if existing_session:
        auth_store.revoke_session(existing_session)

    session_token, csrf_token = auth_store.create_session(user["user_id"])
    _set_session_cookies(response, request, session_token, csrf_token)

    return {"user": user}


@router.post("/auth/login")
def login_account(
    payload: LoginRequest,
    request: Request,
    response: Response,
    existing_session: str | None = Cookie(default=None, alias=SESSION_COOKIE),
) -> dict:
    _validate_auth_origin(request)

    client_host = request.client.host if request.client else "unknown"
    _enforce_auth_rate_limit(
        request,
        f"login:ip:{client_host}",
        limit=20,
        window_seconds=900,
    )
    _enforce_auth_rate_limit(
        request,
        f"login:email:{payload.email.strip().casefold()}",
        limit=8,
        window_seconds=900,
    )

    auth_store = request.app.state.auth_store
    user = auth_store.authenticate(payload.email, payload.password)

    if user is None:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if existing_session:
        auth_store.revoke_session(existing_session)

    session_token, csrf_token = auth_store.create_session(user["user_id"])
    _set_session_cookies(response, request, session_token, csrf_token)

    return {"user": user}


@router.get("/auth/me")
def current_account(principal: Principal) -> dict:
    if principal["kind"] != "user":
        raise HTTPException(status_code=401, detail="An account session is required.")
    return {"user": principal["user"]}


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout_account(
    request: Request,
    response: Response,
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE),
    csrf_cookie: str | None = Cookie(default=None, alias=CSRF_COOKIE),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> Response:
    auth_store = request.app.state.auth_store

    if session_token:
        user = auth_store.get_user_for_session(session_token)

        if user is not None:
            csrf_matches = (
                bool(csrf_cookie)
                and bool(csrf_header)
                and hmac.compare_digest(csrf_cookie, csrf_header)
                and auth_store.verify_csrf(session_token, csrf_cookie)
            )
            if not csrf_matches:
                raise HTTPException(status_code=403, detail="CSRF validation failed.")

        auth_store.revoke_session(session_token)

    _clear_session_cookies(response)
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.get("/health")
def health(request: Request) -> dict:
    return {
        "status": "ok",
        "service": "PROMETHEUS",
        "version": __version__,
        "environment": request.app.state.settings.environment,
    }


@router.post("/problems/validate", response_model=ProblemValidationResponse)
def validate_problem(
    payload: ProblemValidationRequest,
    principal: Principal,
) -> dict:
    problem = payload.problem
    return {
        "valid": True,
        "problem_type": problem.problem_type,
        "vertex_count": len(problem.vertices),
        "edge_count": len(problem.edges),
        "canonical_problem": problem.to_canonical_dict(),
    }


@router.post("/verification/mvc")
def verify_mvc(
    payload: VerificationRequest,
    request: Request,
    principal: Principal,
) -> dict:
    settings = request.app.state.settings
    result = verify_cover(payload.problem, payload.cover, timeout_ms=settings.solver_timeout_ms)
    return result.__dict__


@router.post("/discovery/runs")
def create_discovery_run(
    payload: DiscoveryRequest,
    request: Request,
    principal: Principal,
) -> dict:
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

    run_id = str(uuid4())
    config = {
        "population_size": payload.population_size,
        "generations": payload.generations,
        "seed": payload.seed,
        "solver_timeout_ms": settings.solver_timeout_ms,
    }

    user_id = principal["user_id"]
    repo = request.app.state.repository
    repo.save_run(
        run_id,
        payload.seed,
        payload.problem.to_canonical_dict(),
        config,
        result,
        user_id=user_id,
    )

    for candidate in result["candidate_history"]:
        repo.save_artifact("sag_candidate", candidate["sag"], user_id=user_id)

    repo.save_artifact(
        "discovery_run",
        {
            "run_id": run_id,
            "config": config,
            "best_candidate_id": result["best_candidate"]["candidate_id"],
        },
        user_id=user_id,
    )

    return {"run_id": run_id, "status": "completed", "config": config, "result": result}


@router.get("/discovery/runs/{run_id}")
def read_discovery_run(
    run_id: str,
    request: Request,
    principal: Principal,
) -> dict:
    result = request.app.state.repository.get_run(
        run_id,
        user_id=principal["user_id"],
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Discovery run not found.")
    return result


@router.get("/artifacts/{artifact_id}")
def read_artifact(
    artifact_id: str,
    request: Request,
    principal: Principal,
) -> dict:
    try:
        artifact = request.app.state.repository.read_artifact(
            artifact_id,
            user_id=principal["user_id"],
        )
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    if artifact is None:
        raise HTTPException(status_code=404, detail="Artifact not found.")
    return artifact


@router.get("/artifacts")
def list_artifacts(
    request: Request,
    principal: Principal,
    limit: int = 50,
) -> dict:
    if limit < 1 or limit > 200:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 200.")

    items = request.app.state.repository.list_artifacts(
        limit,
        user_id=principal["user_id"],
    )
    return {"items": items, "count": len(items)}


@router.post("/benchmarks/mvc")
def run_mvc_benchmarks(
    payload: VerificationRequest,
    request: Request,
    principal: Principal,
) -> dict:
    settings = request.app.state.settings
    if len(payload.problem.vertices) > settings.max_vertices:
        raise HTTPException(status_code=413, detail="Graph exceeds configured vertex limit.")
    return benchmark_problem(payload.problem, seed=42, timeout_ms=settings.solver_timeout_ms)


@router.put("/ai/credentials/{provider}")
def save_provider_credential(
    provider: str,
    payload: ProviderCredentialRequest,
    request: Request,
    principal: Principal,
) -> dict:
    if principal["kind"] != "user":
        raise HTTPException(
            status_code=403,
            detail="Provider credentials require a personal account.",
        )

    credential_store = request.app.state.provider_credentials

    try:
        return credential_store.save(
            user_id=principal["user_id"],
            provider=provider,
            secret=payload.api_key,
        )
    except CredentialStoreError as exc:
        raise HTTPException(
            status_code=503,
            detail="Secure provider credential storage is unavailable.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/ai/credentials")
def list_provider_credentials(
    request: Request,
    principal: Principal,
) -> dict:
    if principal["kind"] != "user":
        raise HTTPException(
            status_code=403,
            detail="Provider credentials require a personal account.",
        )

    credential_store = request.app.state.provider_credentials

    try:
        configured = {
            item["provider"]
            for item in credential_store.list_configured(
                principal["user_id"]
            )
        }
    except CredentialStoreError as exc:
        raise HTTPException(
            status_code=503,
            detail="Provider credential storage is unavailable.",
        ) from exc

    return {
        "providers": [
            {
                "provider": provider,
                "configured": provider in configured,
            }
            for provider in sorted(SUPPORTED_PROVIDERS)
        ]
    }


@router.delete("/ai/credentials/{provider}")
def delete_provider_credential(
    provider: str,
    request: Request,
    principal: Principal,
) -> dict:
    if principal["kind"] != "user":
        raise HTTPException(
            status_code=403,
            detail="Provider credentials require a personal account.",
        )

    credential_store = request.app.state.provider_credentials

    try:
        deleted = credential_store.delete(
            user_id=principal["user_id"],
            provider=provider,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return {"provider": provider.strip().lower(), "deleted": deleted}

def _account_ai_settings(
    request: Request,
    user_id: str,
    selected_provider: str | None = None,
) -> AISettings:
    base = AISettings.from_env()
    credential_store = request.app.state.provider_credentials

    keys = {
        "groq": "",
        "gemini": "",
        "anthropic": "",
    }

    try:
        providers = (
            [selected_provider]
            if selected_provider is not None
            else sorted(SUPPORTED_PROVIDERS)
        )

        for provider in providers:
            if provider not in SUPPORTED_PROVIDERS:
                raise HTTPException(
                    status_code=422,
                    detail="Unsupported account AI provider.",
                )

            keys[provider] = (
                credential_store.get(user_id, provider) or ""
            )

    except CredentialStoreError as exc:
        raise HTTPException(
            status_code=503,
            detail="Secure provider credential storage is unavailable.",
        ) from exc

    default_provider = (
        base.default_provider
        if base.default_provider in SUPPORTED_PROVIDERS
        else "groq"
    )

    return replace(
        base,
        default_provider=default_provider,
        groq_api_key=keys["groq"],
        gemini_api_key=keys["gemini"],
        anthropic_api_key=keys["anthropic"],
        ollama_base_url="",
        ollama_model="",
        fallback_enabled=False,
    )


@router.get("/ai/providers")
def list_ai_providers(
    request: Request,
    principal: Principal,
) -> dict:
    if principal["kind"] == "user":
        settings = _account_ai_settings(
            request,
            principal["user_id"],
        )
    else:
        settings = AISettings.from_env()

    service = AIService(settings)
    catalog = service.provider_catalog()

    if principal["kind"] == "user":
        catalog["providers"] = [
            item
            for item in catalog["providers"]
            if item["id"] in SUPPORTED_PROVIDERS
        ]

    return catalog


@router.get("/ai/health")
async def ai_health(
    request: Request,
    principal: Principal,
) -> dict:
    if principal["kind"] == "user":
        settings = _account_ai_settings(
            request,
            principal["user_id"],
        )
    else:
        settings = AISettings.from_env()

    service = AIService(settings)
    result = await service.health()

    if principal["kind"] == "user":
        result["providers"] = [
            item
            for item in result["providers"]
            if item["provider"] in SUPPORTED_PROVIDERS
        ]

    return result


@router.post("/ai/generate", response_model=AIGenerateResponse)
async def generate_ai_response(
    payload: AIGenerateRequest,
    request: Request,
    principal: Principal,
    x_groq_api_key: str | None = Header(default=None, alias="X-Groq-API-Key"),
    x_gemini_api_key: str | None = Header(default=None, alias="X-Gemini-API-Key"),
    x_anthropic_api_key: str | None = Header(
        default=None, alias="X-Anthropic-API-Key"
    ),
) -> dict:
    if principal["kind"] == "user":
        settings = _account_ai_settings(
            request,
            principal["user_id"],
        )
        provider = (
            payload.provider or settings.default_provider
        ).strip().lower()

        if provider == "ollama":
            raise HTTPException(
                status_code=403,
                detail=(
                    "Ollama is not available for personal accounts. "
                    "Use a supported cloud provider with your own API key."
                ),
            )

        if provider not in SUPPORTED_PROVIDERS:
            raise HTTPException(
                status_code=422,
                detail="Unsupported account AI provider.",
            )

        selected_key = getattr(settings, f"{provider}_api_key", None)

        if not selected_key:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"No {provider} API key is configured for this account. "
                    "Add your provider credential first."
                ),
            )

        service = AIService(settings)

        try:
            return await service.generate(
                provider=provider,
                model=payload.model,
                prompt=payload.prompt,
                provider_api_key=selected_key,
                fallback_enabled=False,
            )
        except AIProviderError as exc:
            raise HTTPException(
                status_code=exc.status_code,
                detail=str(exc),
            ) from exc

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
