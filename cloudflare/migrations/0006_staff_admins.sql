CREATE TABLE IF NOT EXISTS staff_admins (
 id TEXT PRIMARY KEY, workshop_id TEXT NOT NULL, name TEXT NOT NULL,
 email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN(0,1)),
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(workshop_id,id)
);
CREATE TABLE IF NOT EXISTS staff_sessions (
 token_hash TEXT PRIMARY KEY, workshop_id TEXT NOT NULL, staff_id TEXT NOT NULL,
 csrf TEXT NOT NULL, expires_at INTEGER NOT NULL, seen_at INTEGER NOT NULL,
 FOREIGN KEY(workshop_id,staff_id) REFERENCES staff_admins(workshop_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS staff_sessions_owner ON staff_sessions(workshop_id,staff_id,seen_at);
CREATE INDEX IF NOT EXISTS staff_sessions_expires ON staff_sessions(expires_at);
