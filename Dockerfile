# ==========================================================
# CIVIC EAR — Ultra-Lightweight Production Build for Render
# ==========================================================
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    SQLITE_PATH=/data/citypulse.db

WORKDIR /app

# Install lightweight dependencies
COPY requirements-docker.txt .
RUN pip install --no-cache-dir -r requirements-docker.txt

# Copy backend modules and server
COPY backend/lib ./lib
COPY backend/models ./models
COPY backend/routers ./routers
COPY server.py seed.py ./

# Copy pre-compiled frontend assets
COPY frontend/dist ./frontend/dist

RUN mkdir -p /data
EXPOSE 8001
CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port ${PORT:-8001}"]
