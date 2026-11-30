"""Regenerate the synthetic Bengaluru dataset: `python seed.py`."""
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).parent
BACKEND_DIR = ROOT_DIR / "backend"
if BACKEND_DIR.is_dir():
    sys.path.insert(0, str(BACKEND_DIR))

from lib.civic_db import init_db

if __name__ == "__main__":
    print(f"Seeded {init_db(reseed=True)} reports")
