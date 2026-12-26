from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


@dataclass(frozen=True)
class Settings:
    environment: str
    api_key: str
    data_dir: Path
    allowed_origins: tuple[str, ...]
    max_vertices: int
    max_candidates: int
    max_generations: int
    solver_timeout_ms: int

    @classmethod
    def from_env(cls) -> Settings:
        load_dotenv()
        raw_origins = os.getenv("PROMETHEUS_ALLOWED_ORIGINS", "http://localhost:8000")
        origins = tuple(x.strip() for x in raw_origins.split(",") if x.strip())
        return cls(
            environment=os.getenv("PROMETHEUS_ENV", "development").strip().lower(),
            api_key=os.getenv("PROMETHEUS_API_KEY", "local-development-key").strip(),
            data_dir=Path(os.getenv("PROMETHEUS_DATA_DIR", "./data")).resolve(),
            allowed_origins=origins,
            max_vertices=int(os.getenv("PROMETHEUS_MAX_VERTICES", "300")),
            max_candidates=int(os.getenv("PROMETHEUS_MAX_CANDIDATES", "40")),
            max_generations=int(os.getenv("PROMETHEUS_MAX_GENERATIONS", "20")),
            solver_timeout_ms=int(os.getenv("PROMETHEUS_SOLVER_TIMEOUT_MS", "5000")),
        )

    def validate_for_startup(self) -> None:
        if self.environment == "production" and (
            len(self.api_key) < 32
            or self.api_key == "local-development-key"
            or self.api_key.startswith("replace-")
        ):
            raise RuntimeError(
                "Production requires PROMETHEUS_API_KEY to be a unique secret of at least 32 characters."
            )
        if self.max_vertices < 1 or self.max_candidates < 2 or self.max_generations < 0:
            raise RuntimeError("Invalid PROMETHEUS resource limits.")
        self.data_dir.mkdir(parents=True, exist_ok=True)
