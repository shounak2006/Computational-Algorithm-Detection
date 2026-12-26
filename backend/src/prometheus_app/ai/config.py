import os
from dataclasses import dataclass

from dotenv import load_dotenv


@dataclass(frozen=True)
class AISettings:
    default_provider: str
    default_model: str
    timeout_seconds: float
    max_prompt_chars: int

    groq_api_key: str
    groq_base_url: str
    groq_model: str

    gemini_api_key: str
    gemini_base_url: str
    gemini_model: str

    ollama_base_url: str
    ollama_model: str

    health_timeout_seconds: float = 6.0

    anthropic_api_key: str = ""
    anthropic_base_url: str = "https://api.anthropic.com"
    anthropic_model: str = "claude-sonnet-4-5"

    fallback_enabled: bool = True

    @classmethod
    def from_env(cls) -> "AISettings":
        load_dotenv()

        return cls(
            default_provider=os.getenv(
                "PROMETHEUS_AI_DEFAULT_PROVIDER", "ollama"
            ).strip().lower(),
            default_model=os.getenv(
                "PROMETHEUS_AI_DEFAULT_MODEL", ""
            ).strip(),
            timeout_seconds=float(
                os.getenv("PROMETHEUS_AI_TIMEOUT_SECONDS", "90")
            ),
            max_prompt_chars=int(
                os.getenv("PROMETHEUS_AI_MAX_PROMPT_CHARS", "12000")
            ),
            groq_api_key=os.getenv("GROQ_API_KEY", "").strip(),
            groq_base_url=os.getenv(
                "GROQ_BASE_URL",
                "https://api.groq.com/openai/v1",
            ).rstrip("/"),
            groq_model=os.getenv(
                "GROQ_MODEL", "llama-3.3-70b-versatile"
            ).strip(),
            gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
            gemini_base_url=os.getenv(
                "GEMINI_BASE_URL",
                "https://generativelanguage.googleapis.com/v1beta",
            ).rstrip("/"),
            gemini_model=os.getenv(
                "GEMINI_MODEL", "gemini-2.5-flash"
            ).strip(),
            ollama_base_url=os.getenv(
                "OLLAMA_BASE_URL",
                "http://host.docker.internal:11434",
            ).rstrip("/"),
            ollama_model=os.getenv(
                "OLLAMA_MODEL", "gemma4:latest"
            ).strip(),
            health_timeout_seconds=float(
                os.getenv("PROMETHEUS_AI_HEALTH_TIMEOUT_SECONDS", "6")
            ),
            anthropic_api_key=os.getenv(
                "ANTHROPIC_API_KEY", ""
            ).strip(),
            anthropic_base_url=os.getenv(
                "ANTHROPIC_BASE_URL", "https://api.anthropic.com"
            ).rstrip("/"),
            anthropic_model=os.getenv(
                "ANTHROPIC_MODEL", "claude-sonnet-4-5"
            ).strip(),
            fallback_enabled=os.getenv(
                "PROMETHEUS_AI_FALLBACK_ENABLED", "true"
            ).strip().lower() in {"1", "true", "yes", "on"},
        )

    def validate(self) -> None:
        if self.default_provider not in {
            "groq", "gemini", "anthropic", "ollama"
        }:
            raise ValueError("Invalid default AI provider.")

        if not 1 <= self.timeout_seconds <= 600:
            raise ValueError(
                "AI timeout must be between 1 and 600 seconds."
            )

        if not 100 <= self.max_prompt_chars <= 100000:
            raise ValueError(
                "AI prompt limit must be between 100 and 100000."
            )

        if not 1 <= self.health_timeout_seconds <= 30:
            raise ValueError(
                "AI health timeout must be between 1 and 30 seconds."
            )
