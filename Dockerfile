FROM node:24-alpine AS frontend-builder

WORKDIR /frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build


FROM python:3.12-slim AS wheel-builder

WORKDIR /build

COPY pyproject.toml README_DEPLOYMENT.md ./
COPY backend/src ./backend/src

# Replace packaged legacy static assets only inside the Docker build.
RUN rm -rf ./backend/src/prometheus_app/static/*

COPY --from=frontend-builder /frontend/dist/ ./backend/src/prometheus_app/static/

RUN python -m pip install --upgrade pip \
    && pip wheel --no-deps . --wheel-dir /wheels


FROM python:3.12-slim AS test

WORKDIR /tests

COPY --from=wheel-builder /wheels /wheels

RUN python -m pip install --upgrade pip \
    && pip install /wheels/*.whl pytest pytest-asyncio httpx

COPY tests ./

CMD ["python", "-m", "pytest", "-q"]


FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PROMETHEUS_ENV=production \
    PROMETHEUS_DATA_DIR=/app/data

WORKDIR /app

RUN groupadd --system app \
    && useradd --system --gid app --home-dir /app app

COPY --from=wheel-builder /wheels /wheels

RUN python -m pip install --upgrade pip \
    && pip install /wheels/*.whl \
    && rm -rf /wheels \
    && mkdir -p /app/data \
    && chown -R app:app /app

USER app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=3)" || exit 1

CMD ["uvicorn", "prometheus_app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "127.0.0.1"]