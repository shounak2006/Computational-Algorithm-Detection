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
    registration_enabled: bool
    credential_encryption_key: str

    @classmethod
    def from_env(cls) -> Settings:
        load_dotenv()

        environment = os.getenv(
            "PROMETHEUS_ENV", "development"
        ).strip().lower()

        raw_origins = os.getenv(
            "PROMETHEUS_ALLOWED_ORIGINS", "http://localhost:8000"
        )
        origins = tuple(
            origin.strip()
            for origin in raw_origins.split(",")
            if origin.strip()
        )

        registration_default = "false" if environment == "production" else "true"

        return cls(
            environment=environment,
            api_key=os.getenv(
                "PROMETHEUS_API_KEY", "local-development-key"
            ).strip(),
            data_dir=Path(
                os.getenv("PROMETHEUS_DATA_DIR", "./data")
            ).resolve(),
            allowed_origins=origins,
            max_vertices=int(
                os.getenv("PROMETHEUS_MAX_VERTICES", "300")
            ),
            max_candidates=int(
                os.getenv("PROMETHEUS_MAX_CANDIDATES", "40")
            ),
            max_generations=int(
                os.getenv("PROMETHEUS_MAX_GENERATIONS", "20")
            ),
            solver_timeout_ms=int(
                os.getenv("PROMETHEUS_SOLVER_TIMEOUT_MS", "5000")
            ),
            registration_enabled=os.getenv(
                "PROMETHEUS_REGISTRATION_ENABLED",
                registration_default,
            ).strip().lower() in {"1", "true", "yes", "on"},
            credential_encryption_key=os.getenv(
                "PROMETHEUS_CREDENTIAL_ENCRYPTION_KEY", ""
            ).strip(),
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

        if self.environment == "production" and self.registration_enabled:
            if not self.credential_encryption_key:
                raise RuntimeError(
                    "Production account registration requires "
                    "PROMETHEUS_CREDENTIAL_ENCRYPTION_KEY."
                )

            try:
                from cryptography.fernet import Fernet

                Fernet(self.credential_encryption_key.encode("ascii"))
            except (ValueError, TypeError, UnicodeEncodeError) as exc:
                raise RuntimeError(
                    "PROMETHEUS_CREDENTIAL_ENCRYPTION_KEY is invalid."
                ) from exc

        if (
            self.max_vertices < 1
            or self.max_candidates < 2
            or self.max_generations < 0
            or self.solver_timeout_ms < 1
        ):
            raise RuntimeError("Invalid PROMETHEUS resource limits.")

        if self.environment == "production" and "*" in self.allowed_origins:
            raise RuntimeError(
                "Production CORS origins must be explicit; wildcard origins are not allowed."
            )

        self.data_dir.mkdir(parents=True, exist_ok=True)