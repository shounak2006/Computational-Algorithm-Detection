# PROMETHEUS — deployable MVP implementation

This release adds a real, bounded MVP implementation to the existing design repository. It targets the repository's documented MVP demonstrator: **Minimum Vertex Cover (MVC)**.

## What is implemented

- FastAPI service and browser-based local dashboard.
- Strict MVC graph input validation.
- Versioned, typed Semantic Algorithm Genome (SAG) records for registered MVC strategies.
- Initial candidate synthesis, parameter mutation and bounded evolutionary search.
- Trusted strategy registry: the service never executes arbitrary user-supplied source code.
- Deterministic MVC feasibility checking and Z3 exact-instance optimum checking when the solver proves it within the configured timeout.
- Clear distinction between `Tested`, `Rejected`, and an instance-specific optimality result. The MVP does not claim universal `Verified` status without general proof obligations.
- Five transparent MVC baseline strategies (max-degree, min-degree, randomized degree, maximal-matching 2-approximation and edge-greedy).
- SQLite append-only artifact records, SHA-256 integrity hashes, experiment run history and reproducibility parameters.
- API-key protection for write/read-sensitive API operations, request limits, Docker non-root runtime, read-only container filesystem and local-only port binding.
- Unit/integration smoke tests.

## Explicit scope limits

This is an initial deployable **MVC MVP**, not the complete long-term PROMETHEUS research platform. It does not yet implement arbitrary algorithm synthesis, arbitrary generated-code execution, a fully audited OS/container sandbox, research-literature ingestion, CDAT, DSM, SADC, multi-user authentication, distributed workers or production-grade multi-tenant operations. Those capabilities must be implemented and validated as subsequent releases. Do not expose this single-node MVP directly to the public internet without TLS termination, stronger authentication, rate limiting, monitoring and an independent security review.

## Prerequisites

- Git
- Docker Desktop with Docker Compose (recommended), or Python 3.11–3.13
- PowerShell 7 or Windows PowerShell 5.1

## Run with Docker Compose

1. Copy `.env.example` to `.env` and set a unique `PROMETHEUS_API_KEY` (at least 32 characters). The bootstrap script creates `.env` with a random key if it does not exist.
2. Run `docker compose up --build -d`.
3. Open `http://localhost:8000`.
4. Copy the API key from `.env` into the dashboard.
5. API health: `http://localhost:8000/api/v1/health`.
6. OpenAPI docs: `http://localhost:8000/docs`.

The Compose port is intentionally bound to `127.0.0.1`; remote access requires a properly configured TLS reverse proxy.

## Run with Python

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -e ".[dev]"
Copy-Item .env.example .env
# Edit .env and set PROMETHEUS_API_KEY to a random secret of at least 32 characters.
python -m pytest
python -m uvicorn prometheus_app.main:app --app-dir backend/src --host 127.0.0.1 --port 8000
```

## API example

```powershell
$headers = @{ "X-API-Key" = "YOUR_API_KEY" }
$body = @{
  problem = @{
    problem_type = "minimum_vertex_cover"
    vertices = @(0, 1, 2, 3)
    edges = @(@(0,1), @(1,2), @(2,3), @(0,3))
    directed = $false
  }
  population_size = 8
  generations = 2
  seed = 42
} | ConvertTo-Json -Depth 10
Invoke-RestMethod -Method Post -Uri "http://localhost:8000/api/v1/discovery/runs" -Headers $headers -ContentType "application/json" -Body $body
```

## Verification semantics

- `Rejected`: the candidate output fails an MVC feasibility check for the supplied graph.
- `Tested`: the output passes feasibility checks on the supplied graph.
- `exact_optimum` is populated only when Z3 proves the instance optimum within the configured timeout; it is not a proof that the candidate algorithm is optimal for every graph.
- `Verified` is deliberately not assigned by this MVP. General correctness requires proof obligations for the executable mapping and candidate algorithm, which the design register still identifies as unresolved.

## Data and backups

The container stores SQLite data in the named `prometheus-data` volume. Back up the volume before upgrades. For a local Python run, data defaults to `./data`.

## Development commands

```powershell
python -m pytest
ruff check backend/src tests
```
