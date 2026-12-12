-- Start Pages at the old site's total without summing the two counters.
-- Leave this table empty on new installations. Import a snapshot only at cutover.
CREATE TABLE IF NOT EXISTS remembrance_baseline (
  id           INTEGER PRIMARY KEY CHECK (id = 1),
  source_total INTEGER NOT NULL CHECK (source_total >= 0),
  pages_total  INTEGER NOT NULL CHECK (pages_total BETWEEN 0 AND source_total),
  imported_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
