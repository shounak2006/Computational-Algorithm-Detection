from __future__ import annotations

import asyncio
import time
from typing import Any

import httpx

from prometheus_app.ai.config import AISettings

PROVIDERS = ("groq", "gemini", "anthropic", "ollama")


class AIProviderError(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 502,
        fallback_eligible: bool = False,
    ):
        super().__init__(message)
        self.status_code = status_code
        self.fallback_eligible = fallback_eligible


class AIService:
    def __init__(
        self,
        settings: AISettings,
        transport: httpx.AsyncBaseTransport | None = None,
    ):
        settings.validate()
        self.settings = settings
        self.transport = transport

    def _model(self, provider: str, requested_model: str | None) -> str:
        if requested_model:
            model = requested_model.strip()
            if not model or len(model) > 200:
                raise AIProviderError("Invalid model name.", 422)
            return model

        if (
            self.settings.default_model
            and provider == self.settings.default_provider
        ):
            return self.settings.default_model

        return {
            "groq": self.settings.groq_model,
            "gemini": self.settings.gemini_model,
            "anthropic": self.settings.anthropic_model,
            "ollama": self.settings.ollama_model,
        }[provider]

    def _configured(self, provider: str) -> bool:
        if provider == "groq":
            return bool(self.settings.groq_api_key)
        if provider == "gemini":
            return bool(self.settings.gemini_api_key)
        if provider == "anthropic":
            return bool(self.settings.anthropic_api_key)
        if provider == "ollama":
            return bool(
                self.settings.ollama_base_url
                and self.settings.ollama_model
            )
        return False

    def provider_catalog(self) -> dict[str, Any]:
        provider_types = {
            "groq": "cloud",
            "gemini": "cloud",
            "anthropic": "cloud",
            "ollama": "local",
        }

        return {
            "default_provider": self.settings.default_provider,
            "providers": [
                {
                    "id": provider,
                    "configured": self._configured(provider),
                    "default_model": self._model(provider, None),
                    "type": provider_types[provider],
                    "supports_byok": provider != "ollama",
                }
                for provider in PROVIDERS
            ],
        }

    async def _get_client(
        self,
        timeout_seconds: float | None = None,
    ) -> httpx.AsyncClient:
        timeout = (
            self.settings.timeout_seconds
            if timeout_seconds is None
            else timeout_seconds
        )
        return httpx.AsyncClient(
            timeout=httpx.Timeout(timeout),
            transport=self.transport,
        )

    async def _request_provider(
        self,
        provider: str,
        model: str,
        prompt: str,
        api_key: str | None = None,
    ) -> str:
        if provider == "groq":
            key = api_key or self.settings.groq_api_key
            if not key:
                raise AIProviderError(
                    "Groq is not configured. Supply a provider API key or configure the server.",
                    503,
                    fallback_eligible=False,
                )

        elif provider == "gemini":
            key = api_key or self.settings.gemini_api_key
            if not key:
                raise AIProviderError(
                    "Gemini is not configured. Supply a provider API key or configure the server.",
                    503,
                    fallback_eligible=False,
                )

        elif provider == "anthropic":
            key = api_key or self.settings.anthropic_api_key
            if not key:
                raise AIProviderError(
                    "Anthropic is not configured. Supply a provider API key or configure the server.",
                    503,
                    fallback_eligible=False,
                )

        elif provider == "ollama":
            if not self._configured("ollama"):
                raise AIProviderError(
                    "The Ollama provider is not configured.",
                    503,
                )
            key = None

        else:
            raise AIProviderError("Unsupported AI provider.", 422)

        try:
            async with await self._get_client() as client:
                if provider == "groq":
                    response = await client.post(
                        f"{self.settings.groq_base_url}/chat/completions",
                        headers={
                            "Authorization": f"Bearer {key}",
                            "Content-Type": "application/json",
                        },
                        json={
                            "model": model,
                            "messages": [
                                {"role": "user", "content": prompt}
                            ],
                            "stream": False,
                        },
                    )
                    response.raise_for_status()
                    data = response.json()
                    generated = data["choices"][0]["message"]["content"]

                elif provider == "gemini":
                    response = await client.post(
                        f"{self.settings.gemini_base_url}/models/{model}:generateContent",
                        headers={"x-goog-api-key": key},
                        json={
                            "contents": [
                                {"parts": [{"text": prompt}]}
                            ]
                        },
                    )
                    response.raise_for_status()
                    data = response.json()
                    generated = "".join(
                        part.get("text", "")
                        for part in data["candidates"][0]["content"]["parts"]
                    )

                elif provider == "anthropic":
                    response = await client.post(
                        f"{self.settings.anthropic_base_url}/v1/messages",
                        headers={
                            "x-api-key": key,
                            "anthropic-version": "2023-06-01",
                            "content-type": "application/json",
                        },
                        json={
                            "model": model,
                            "max_tokens": 2048,
                            "messages": [
                                {"role": "user", "content": prompt}
                            ],
                        },
                    )
                    response.raise_for_status()
                    data = response.json()
                    generated = "".join(
                        block.get("text", "")
                        for block in data["content"]
                        if isinstance(block, dict)
                        and block.get("type") == "text"
                    )

                else:
                    response = await client.post(
                        f"{self.settings.ollama_base_url}/api/chat",
                        json={
                            "model": model,
                            "messages": [
                                {"role": "user", "content": prompt}
                            ],
                            "stream": False,
                        },
                    )
                    response.raise_for_status()
                    data = response.json()
                    generated = data["message"]["content"]

        except httpx.TimeoutException:
            raise AIProviderError(
                f"The {provider} provider timed out.",
                504,
                fallback_eligible=True,
            ) from None

        except httpx.HTTPStatusError as exc:
            status = exc.response.status_code
            fallback_eligible = status >= 500

            safe_status = (
                503 if status in (401, 403, 404, 429) else 502
            )

            raise AIProviderError(
                f"The {provider} provider returned HTTP {status}. "
                "Check provider credentials, model availability, and quota.",
                safe_status,
                fallback_eligible=fallback_eligible,
            ) from None

        except httpx.RequestError:
            raise AIProviderError(
                f"Unable to connect to the {provider} provider.",
                502,
                fallback_eligible=True,
            ) from None

        except (KeyError, IndexError, TypeError, ValueError):
            raise AIProviderError(
                f"Unable to parse the {provider} provider response.",
                502,
            ) from None

        if not isinstance(generated, str) or not generated.strip():
            raise AIProviderError(
                f"The {provider} provider returned an empty response.",
                502,
            )

        return generated

    async def generate(
        self,
        provider: str | None,
        model: str | None,
        prompt: str,
        provider_api_key: str | None = None,
        fallback_enabled: bool | None = None,
    ) -> dict[str, Any]:
        selected = (
            provider or self.settings.default_provider
        ).strip().lower()

        if selected not in PROVIDERS:
            raise AIProviderError(
                "Unsupported provider. Choose groq, gemini, anthropic, or ollama.",
                422,
            )

        if not prompt.strip():
            raise AIProviderError("Prompt cannot be empty.", 422)

        if len(prompt) > self.settings.max_prompt_chars:
            raise AIProviderError(
                f"Prompt exceeds the configured limit of "
                f"{self.settings.max_prompt_chars} characters.",
                413,
            )

        use_fallback = (
            self.settings.fallback_enabled
            if fallback_enabled is None
            else fallback_enabled
        )

        selected_model = self._model(selected, model)
        started = time.perf_counter()

        try:
            generated = await self._request_provider(
                selected,
                selected_model,
                prompt,
                provider_api_key,
            )

            actual_provider = selected
            actual_model = selected_model
            fallback_used = False

        except AIProviderError as exc:
            can_fallback = (
                selected != "ollama"
                and use_fallback
                and self._configured("ollama")
                and exc.fallback_eligible
            )

            if not can_fallback:
                raise

            actual_provider = "ollama"
            actual_model = self._model("ollama", None)

            generated = await self._request_provider(
                "ollama",
                actual_model,
                prompt,
            )
            fallback_used = True

        return {
            "provider": actual_provider,
            "model": actual_model,
            "response": generated,
            "latency_ms": round(
                (time.perf_counter() - started) * 1000,
                3,
            ),
            "requested_provider": selected,
            "fallback_used": fallback_used,
            "fallback_reason": (
                "The selected cloud provider was unavailable; local Ollama was used."
                if fallback_used
                else None
            ),
        }

    async def _check_provider(self, provider: str) -> dict[str, Any]:
        configured = self._configured(provider)

        item: dict[str, Any] = {
            "provider": provider,
            "configured": configured,
            "reachable": False,
        }

        if not configured:
            item["status"] = "not_configured"
            return item

        try:
            async with await self._get_client(
                self.settings.health_timeout_seconds
            ) as client:
                if provider == "groq":
                    response = await client.get(
                        f"{self.settings.groq_base_url}/models",
                        headers={
                            "Authorization": (
                                f"Bearer {self.settings.groq_api_key}"
                            )
                        },
                    )

                elif provider == "gemini":
                    response = await client.get(
                        f"{self.settings.gemini_base_url}/models",
                        headers={
                            "x-goog-api-key": self.settings.gemini_api_key
                        },
                    )

                elif provider == "anthropic":
                    response = await client.get(
                        f"{self.settings.anthropic_base_url}/v1/models",
                        headers={
                            "x-api-key": self.settings.anthropic_api_key,
                            "anthropic-version": "2023-06-01",
                        },
                    )

                else:
                    response = await client.get(
                        f"{self.settings.ollama_base_url}/api/tags"
                    )

                response.raise_for_status()
                data = response.json()

                item["reachable"] = True
                item["status"] = "online"

                if provider == "ollama":
                    models = data.get("models", [])
                    installed = [
                        entry.get("name")
                        for entry in models
                        if isinstance(entry, dict)
                        and isinstance(entry.get("name"), str)
                    ]

                    item["installed_models"] = installed
                    item["configured_model_available"] = (
                        self.settings.ollama_model in installed
                    )

        except (
            httpx.HTTPError,
            ValueError,
            TypeError,
            AttributeError,
        ):
            item["status"] = "unreachable"

        return item

    async def health(self) -> dict[str, Any]:
        results = await asyncio.gather(
            *(
                self._check_provider(provider)
                for provider in PROVIDERS
            )
        )

        return {
            "default_provider": self.settings.default_provider,
            "providers": results,
        }
