# syntax=docker/dockerfile:1

# Build from the repository root, because the image includes the index:
#   docker build -f backend/Dockerfile .

# Build stage: uv installs the locked dependencies and the backend into a virtual environment.
FROM ghcr.io/astral-sh/uv:0.14.0-python3.14-trixie-slim AS build

# Compile bytecode for a faster start, copy files instead of linking them from the cache,
# and use the Python of the image.
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=0

WORKDIR /app

# Dependencies first, in their own layer, so a change to the code alone reuses it.
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

# Then the backend itself, installed as a package so the environment does not need src/.
COPY backend/src ./src
RUN uv sync --locked --no-dev --no-editable

# Run stage: Python and the virtual environment only, without uv.
FROM python:3.14-slim-trixie

LABEL org.opencontainers.image.title="university-hub-backend" \
      org.opencontainers.image.description="Backend of University Hub" \
      org.opencontainers.image.licenses="GPL-3.0"

RUN useradd --system --no-create-home hub

# The database lives in /app/data, which compose mounts as a volume so the collected data survive a
# new container. The folder belongs to the user of the backend, which creates the file at start-up.
RUN mkdir -p /app/data && chown hub /app/data

COPY --from=build /app/.venv /app/.venv

# The index travels inside the image, so the image works alone. A new index needs a new image.
COPY index /app/index

# The catalogue of services and channels travels inside the image too, for the same reason.
COPY backend/catalogue /app/catalogue

ENV PATH="/app/.venv/bin:$PATH" \
    HUB_INDEX_FOLDER=/app/index \
    HUB_DATABASE_PATH=/app/data/hub.sqlite3 \
    HUB_CATALOGUE_FOLDER=/app/catalogue

USER hub

EXPOSE 8000

# The slim image has no curl. urlopen raises on an error status, so the check fails.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"]

CMD ["uvicorn", "hub_backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
