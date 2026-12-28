from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path
from threading import BoundedSemaphore

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from prometheus_app import __version__
from prometheus_app.api.routes import router
from prometheus_app.core.auth import AuthStore
from prometheus_app.core.provider_credentials import ProviderCredentialStore
from prometheus_app.core.repository import ArtifactRepository
from prometheus_app.settings import Settings

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("prometheus")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = Settings.from_env()
    settings.validate_for_startup()

    repository = ArtifactRepository(settings.data_dir)

    app.state.settings = settings
    app.state.repository = repository
    app.state.auth_store = AuthStore(repository.db_path)
    app.state.provider_credentials = ProviderCredentialStore(
        repository.db_path, settings.credential_encryption_key or None
    )
    app.state.discovery_semaphore = BoundedSemaphore(1)

    logger.info(
        "PROMETHEUS started; environment=%s data_dir=%s",
        settings.environment,
        settings.data_dir,
    )

    yield

    logger.info("PROMETHEUS stopped")


app = FastAPI(
    title="PROMETHEUS Algorithm Discovery Platform",
    version=__version__,
    description=(
        "MVP implementation for Minimum Vertex Cover: versioned SAG candidates, "
        "bounded heuristic evolution, instance-level verification, reproducible records. "
        "This is not yet a general-purpose autonomous algorithm inventor."
    ),
    lifespan=lifespan,
)

settings_for_cors = Settings.from_env()

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings_for_cors.allowed_origins),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=[
        "Content-Type",
        "X-API-Key",
        "X-CSRF-Token",
        "X-Groq-API-Key",
        "X-Gemini-API-Key",
        "X-Anthropic-API-Key",
    ],
)

app.include_router(router)

static_dir = Path(__file__).parent / "static"
app.mount("/static", StaticFiles(directory=static_dir), name="static")

assets_dir = static_dir / "assets"
if assets_dir.is_dir():
    app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")


@app.get("/", include_in_schema=False)
async def root() -> FileResponse:
    return FileResponse(static_dir / "index.html")