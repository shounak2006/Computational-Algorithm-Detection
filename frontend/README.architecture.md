# Frontend implementation

The first MVP dashboard is currently served same-origin by FastAPI from `backend/src/prometheus_app/static/index.html`. This keeps the MVP deployable as one container without a separate Node build. The folder is reserved for a later independent frontend build when authentication, richer experiment dashboards and multi-page workflows are implemented.
