from pydantic import BaseModel, ConfigDict, Field


class AIGenerateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: str | None = Field(default=None, max_length=30)
    model: str | None = Field(default=None, max_length=200)
    prompt: str = Field(min_length=1, max_length=100000)

    fallback_enabled: bool = True


class AIGenerateResponse(BaseModel):
    provider: str
    model: str
    response: str
    latency_ms: float
    requested_provider: str
    fallback_used: bool
    fallback_reason: str | None = None

class ProviderCredentialRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    api_key: str = Field(min_length=1, max_length=4096)
