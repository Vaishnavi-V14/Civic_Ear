"""City Pulse Bengaluru — FastAPI backend (SQLite, no secret keys required)."""
import logging
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
BACKEND_DIR = ROOT_DIR / "backend"
if BACKEND_DIR.is_dir():
    sys.path.insert(0, str(BACKEND_DIR))
load_dotenv(ROOT_DIR / ".env")  # optional: the app runs fine without a .env file

from lib.civic_db import init_db  # noqa: E402
from routers.civic import router as civic_router  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    count = init_db()
    logger.info("SQLite ready with %s reports", count)
    try:
        from lib.speech_engine import SpeechIntelligenceEngine
        SpeechIntelligenceEngine.get_instance()
    except Exception as e:
        logger.warning(f"Speech engine pre-warm notice: {e}")
    print("\n" + "=" * 62, flush=True)
    print("🚀 CIVIC EAR SYSTEM IS LIVE & READY!", flush=True)
    print("👉 OPEN APPLICATION IN BROWSER: http://localhost:3000", flush=True)
    print("   (Direct API/App mirror:      http://localhost:8001)", flush=True)
    print("=" * 62 + "\n", flush=True)
    yield


app = FastAPI(title="City Pulse Bengaluru API", lifespan=lifespan)
api_router = APIRouter(prefix="/api")


@api_router.get("/")
def api_root():
    return {"message": "City Pulse Bengaluru API", "status": "ok"}


@api_router.get("/health")
def health():
    return {"status": "ok"}


api_router.include_router(civic_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include the API router
app.include_router(api_router)

# Mount static files and SPA fallback
DIST_DIR = ROOT_DIR / "frontend" / "dist"
if not DIST_DIR.is_dir():
    DIST_DIR = ROOT_DIR / "dist"

if DIST_DIR.is_dir():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            return {"detail": "Not Found"}
        target_file = DIST_DIR / full_path
        if full_path and target_file.is_file():
            return FileResponse(target_file)
        index_file = DIST_DIR / "index.html"
        if index_file.is_file():
            return FileResponse(index_file)
        return {"message": "City Pulse Bengaluru API", "status": "ok"}
else:
    @app.get("/")
    def fallback_root():
        return {
            "message": "CIVIC EAR API running. Open http://localhost:3000 for the UI.",
            "frontend_url": "http://localhost:3000",
            "api_health": "http://localhost:8001/api/health",
        }


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", 8001))
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False)

