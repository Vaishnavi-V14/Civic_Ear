#!/usr/bin/env bash
# ==========================================================
# CIVIC EAR — Startup script for Backend & Frontend
# ==========================================================

set -euo pipefail

echo "🎙️ Starting CIVIC EAR System..."

# 1. Start Backend FastAPI Server
echo "🚀 Launching FastAPI Backend on port 8001..."
python server.py &
BACKEND_PID=$!

# 2. Start Frontend Dev Server
echo "🌐 Launching Vite Frontend on port 3000..."
npm --prefix frontend run dev &
FRONTEND_PID=$!

echo "✅ All CIVIC EAR services started successfully."
echo "👉 Dashboard: http://localhost:3000"
echo "👉 Backend API: http://localhost:8001"

trap "kill $BACKEND_PID $FRONTEND_PID" EXIT
wait
