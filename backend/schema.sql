-- ==========================================================
-- CIVIC EAR — SQLite Municipal Incident Schema
-- ==========================================================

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

-- Performance & Spatial Query Indexes
CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at);
CREATE INDEX IF NOT EXISTS idx_reports_ward_cat ON reports(ward, category);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_coordinates ON reports(lat, lng);
