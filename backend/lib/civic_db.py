"""SQLite storage for City Pulse. Zero-config: the DB file is created and seeded on first boot."""
import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DEFAULT_PATH = Path(__file__).resolve().parent.parent / "data" / "citypulse.db"
DB_PATH = Path(os.environ.get("SQLITE_PATH") or DEFAULT_PATH)

SCHEMA = """
CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    ward TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    language TEXT NOT NULL,
    source TEXT NOT NULL,
    status TEXT NOT NULL,
    severity INTEGER NOT NULL,
    safety_flags TEXT NOT NULL DEFAULT '[]',
    upvotes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    resolved_at TEXT,
    audio_event TEXT,
    audio_confidence REAL,
    audio_embedding TEXT,
    acoustic_quality TEXT,
    linked_reports TEXT,
    investigation_notes TEXT
);
CREATE TABLE IF NOT EXISTS evidence_feedback (
    id TEXT PRIMARY KEY,
    report_a TEXT NOT NULL,
    report_b TEXT NOT NULL,
    action TEXT NOT NULL,
    user_note TEXT,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at);
CREATE INDEX IF NOT EXISTS idx_reports_ward_cat ON reports(ward, category);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
"""

COLUMNS = [
    "id", "title", "description", "category", "ward", "lat", "lng", "language", "source",
    "status", "severity", "safety_flags", "upvotes", "created_at", "resolved_at",
    "audio_event", "audio_confidence", "audio_embedding", "acoustic_quality", "linked_reports", "investigation_notes"
]


@contextmanager
def get_conn():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def row_to_dict(row: sqlite3.Row) -> dict:
    d = dict(row)
    d["safety_flags"] = json.loads(d.get("safety_flags") or "[]")
    if "audio_embedding" in d and d["audio_embedding"]:
        try:
            d["audio_embedding"] = json.loads(d["audio_embedding"])
        except Exception:
            d["audio_embedding"] = None
    if "acoustic_quality" in d and d["acoustic_quality"]:
        try:
            d["acoustic_quality"] = json.loads(d["acoustic_quality"])
        except Exception:
            d["acoustic_quality"] = None
    if "linked_reports" in d and d["linked_reports"]:
        try:
            d["linked_reports"] = json.loads(d["linked_reports"])
        except Exception:
            d["linked_reports"] = []
    else:
        d["linked_reports"] = []
    if "investigation_notes" in d and d["investigation_notes"]:
        try:
            d["investigation_notes"] = json.loads(d["investigation_notes"])
        except Exception:
            d["investigation_notes"] = []
    else:
        d["investigation_notes"] = []
    return d


def insert_report(conn: sqlite3.Connection, report: dict) -> None:
    values = {
        **report,
        "safety_flags": json.dumps(report.get("safety_flags", []), ensure_ascii=False),
        "audio_embedding": json.dumps(report.get("audio_embedding")) if report.get("audio_embedding") is not None else None,
        "acoustic_quality": json.dumps(report.get("acoustic_quality")) if report.get("acoustic_quality") is not None else None,
        "linked_reports": json.dumps(report.get("linked_reports", [])) if report.get("linked_reports") is not None else "[]",
        "investigation_notes": json.dumps(report.get("investigation_notes", [])) if report.get("investigation_notes") is not None else "[]",
    }
    placeholders = ",".join("?" for _ in COLUMNS)
    conn.execute(
        f"INSERT INTO reports ({','.join(COLUMNS)}) VALUES ({placeholders})",
        [values.get(c) for c in COLUMNS],
    )


def fetch_all(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute("SELECT * FROM reports ORDER BY created_at DESC").fetchall()
    return [row_to_dict(r) for r in rows]


def init_db(reseed: bool = False) -> int:
    """Create schema; seed the synthetic dataset when the table is empty. Returns row count."""
    from lib.dataset import generate_dataset

    with get_conn() as conn:
        conn.executescript(SCHEMA)

        # Migrate existing table columns if needed
        existing_cols = {row["name"] for row in conn.execute("PRAGMA table_info(reports)").fetchall()}
        new_cols = [
            ("audio_event", "TEXT"),
            ("audio_confidence", "REAL"),
            ("audio_embedding", "TEXT"),
            ("acoustic_quality", "TEXT"),
            ("linked_reports", "TEXT"),
            ("investigation_notes", "TEXT"),
        ]
        for col_name, col_type in new_cols:
            if col_name not in existing_cols:
                try:
                    conn.execute(f"ALTER TABLE reports ADD COLUMN {col_name} {col_type}")
                except Exception:
                    pass

        if reseed:
            conn.execute("DELETE FROM reports")
        count = conn.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
        if count == 0:
            for report in generate_dataset():
                insert_report(conn, report)
            count = conn.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
        return count
