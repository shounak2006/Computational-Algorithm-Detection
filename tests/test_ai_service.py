import json

import httpx
import pytest
from prometheus_app.ai.config import AISettings
from prometheus_app.ai.service import AIProviderError, AIService


def make_settings(**overrides):
    values = {
        "default_provider": "groq",
        "default_model": "",
        "timeout_seconds": 10,
        "max_prompt_chars": 1000,
        "groq_api_key": "test-groq-key",
        "groq_base_url": "https://groq.test/openai/v1",
        "groq_model": "test-groq-model",
        "gemini_api_key": "test-gemini-key",
        "gemini_base_url": "https://gemini.test/v1beta",
        "gemini_model": "test-gemini-model",
        "ollama_base_url": "http://ollama.test:11434",
        "ollama_model": "test-ollama-model",
    }
    values.update(overrides)
    return AISettings(**values)


@pytest.mark.asyncio
async def test_groq_generation_uses_openai_compatible_api():
    def handler(request):
        body = json.loads(request.content)
        assert body["model"] == "test-groq-model"
        assert request.headers["Authorization"] == "Bearer test-groq-key"
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Groq test response"}}]},
        )

    service = AIService(
        make_settings(),
        transport=httpx.MockTransport(handler),
    )
    result = await service.generate(None, None, "Explain graph theory.")

    assert result["provider"] == "groq"
    assert result["response"] == "Groq test response"


@pytest.mark.asyncio
async def test_gemini_generation_parses_candidate_parts():
    def handler(request):
        assert request.url.path.endswith("/models/test-gemini-model:generateContent")
        assert request.headers["x-goog-api-key"] == "test-gemini-key"
        return httpx.Response(
            200,
            json={"candidates": [{"content": {"parts": [{"text": "Gemini response"}]}}]},
        )

    service = AIService(
        make_settings(),
        transport=httpx.MockTransport(handler),
    )
    result = await service.generate("gemini", None, "Explain recursion.")

    assert result["response"] == "Gemini response"


@pytest.mark.asyncio
async def test_ollama_generation_uses_local_chat_api():
    def handler(request):
        assert request.url.path == "/api/chat"
        body = json.loads(request.content)
        assert body["model"] == "test-ollama-model"
        return httpx.Response(
            200,
            json={"message": {"content": "Local model response"}},
        )

    service = AIService(
        make_settings(),
        transport=httpx.MockTransport(handler),
    )
    result = await service.generate("ollama", None, "Explain dynamic programming.")

    assert result["response"] == "Local model response"


@pytest.mark.asyncio
async def test_unconfigured_cloud_provider_is_rejected():
    service = AIService(make_settings(groq_api_key=""))

    with pytest.raises(AIProviderError) as error:
        await service.generate("groq", None, "Hello")

    assert error.value.status_code == 503


@pytest.mark.asyncio
async def test_unsupported_provider_is_rejected():
    service = AIService(make_settings())

    with pytest.raises(AIProviderError) as error:
        await service.generate("unknown", None, "Hello")

    assert error.value.status_code == 422


@pytest.mark.asyncio
async def test_prompt_limit_is_enforced():
    service = AIService(make_settings(max_prompt_chars=100))

    with pytest.raises(AIProviderError) as error:
        await service.generate("groq", None, "x" * 101)

    assert error.value.status_code == 413


@pytest.mark.asyncio
async def test_health_checks_all_providers_and_reports_ollama_models():
    def handler(request):
        if request.url.host == "groq.test":
            assert request.url.path.endswith("/models")
            return httpx.Response(200, json={"data": []})

        if request.url.host == "gemini.test":
            assert request.url.path.endswith("/models")
            return httpx.Response(200, json={"models": []})

        if request.url.host == "ollama.test":
            assert request.url.path == "/api/tags"
            return httpx.Response(
                200,
                json={
                    "models": [
                        {"name": "test-ollama-model"},
                        {"name": "another-model"},
                    ]
                },
            )

        return httpx.Response(404)

    service = AIService(
        make_settings(),
        transport=httpx.MockTransport(handler),
    )

    result = await service.health()

    providers = {item["provider"]: item for item in result["providers"]}

    assert result["default_provider"] == "groq"
    assert set(providers) == {"groq", "gemini", "anthropic", "ollama"}

    assert providers["groq"]["reachable"] is True
    assert providers["gemini"]["reachable"] is True
    assert providers["ollama"]["reachable"] is True
    assert providers["anthropic"]["configured"] is False
    assert providers["anthropic"]["status"] == "not_configured"

    assert providers["ollama"]["installed_models"] == [
        "test-ollama-model",
        "another-model",
    ]
    assert providers["ollama"]["configured_model_available"] is True


@pytest.mark.asyncio
async def test_health_reports_unreachable_provider_without_failing_others():
    def handler(request):
        if request.url.host == "groq.test":
            return httpx.Response(503)

        return httpx.Response(200, json={"models": []})

    service = AIService(
        make_settings(),
        transport=httpx.MockTransport(handler),
    )

    result = await service.health()

    providers = {item["provider"]: item for item in result["providers"]}

    assert providers["groq"]["reachable"] is False
    assert providers["groq"]["status"] == "unreachable"

    assert providers["gemini"]["reachable"] is True
    assert providers["ollama"]["reachable"] is True
    assert providers["anthropic"]["status"] == "not_configured"


def test_health_timeout_configuration_is_validated():
    with pytest.raises(ValueError, match="health timeout"):
        AIService(make_settings(health_timeout_seconds=31))


@pytest.mark.asyncio
async def test_anthropic_generation_uses_messages_api():
    def handler(request):
        assert request.url.path == "/v1/messages"
        assert request.headers["x-api-key"] == "test-anthropic-key"
        assert request.headers["anthropic-version"] == "2023-06-01"

        body = json.loads(request.content)
        assert body["model"] == "claude-sonnet-4-5"
        assert body["max_tokens"] == 2048

        return httpx.Response(
            200,
            json={
                "content": [
                    {"type": "text", "text": "Anthropic response"}
                ]
            },
        )

    service = AIService(
        make_settings(anthropic_api_key="test-anthropic-key"),
        transport=httpx.MockTransport(handler),
    )

    result = await service.generate(
        "anthropic", None, "Explain algorithm analysis."
    )

    assert result["provider"] == "anthropic"
    assert result["response"] == "Anthropic response"
    assert result["fallback_used"] is False


@pytest.mark.asyncio
async def test_groq_byok_key_is_used_without_server_key():
    def handler(request):
        assert request.headers["Authorization"] == "Bearer request-only-key"
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "BYOK response"}}]},
        )

    service = AIService(
        make_settings(groq_api_key=""),
        transport=httpx.MockTransport(handler),
    )

    result = await service.generate(
        "groq",
        None,
        "Hello",
        provider_api_key="request-only-key",
    )

    assert result["provider"] == "groq"
    assert result["response"] == "BYOK response"


@pytest.mark.asyncio
async def test_cloud_server_error_falls_back_to_ollama():
    def handler(request):
        if request.url.host == "groq.test":
            return httpx.Response(503)

        if request.url.host == "ollama.test":
            return httpx.Response(
                200,
                json={"message": {"content": "Ollama fallback response"}},
            )

        return httpx.Response(404)

    service = AIService(
        make_settings(),
        transport=httpx.MockTransport(handler),
    )

    result = await service.generate("groq", None, "Hello")

    assert result["requested_provider"] == "groq"
    assert result["provider"] == "ollama"
    assert result["fallback_used"] is True
    assert result["response"] == "Ollama fallback response"


@pytest.mark.asyncio
async def test_cloud_authentication_failure_does_not_fall_back():
    def handler(request):
        if request.url.host == "groq.test":
            return httpx.Response(401)

        pytest.fail("Ollama must not be called after an authentication failure.")

    service = AIService(
        make_settings(),
        transport=httpx.MockTransport(handler),
    )

    with pytest.raises(AIProviderError) as error:
        await service.generate("groq", None, "Hello")

    assert error.value.status_code == 503


@pytest.mark.asyncio
async def test_missing_cloud_key_does_not_trigger_fallback():
    def handler(request):
        pytest.fail("Ollama must not be called when cloud credentials are missing.")

    service = AIService(
        make_settings(groq_api_key=""),
        transport=httpx.MockTransport(handler),
    )

    with pytest.raises(AIProviderError) as error:
        await service.generate("groq", None, "Hello")

    assert error.value.status_code == 503
