CREATE TABLE posts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT    NOT NULL UNIQUE,
  title        TEXT    NOT NULL,
  summary      TEXT    NOT NULL DEFAULT '',
  body         TEXT    NOT NULL DEFAULT '',
  tags         TEXT    NOT NULL DEFAULT '',          -- comma separated
  published    INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  published_at TEXT,                                 -- ISO 8601 UTC, set on first publish
  created_at   TEXT    NOT NULL,
  updated_at   TEXT    NOT NULL,
  CHECK (published = 0 OR published_at IS NOT NULL)
);
CREATE INDEX posts_published ON posts (published, published_at DESC);

CREATE TABLE sessions (
  token_hash TEXT    PRIMARY KEY,                    -- never the token itself
  expires_at INTEGER NOT NULL                        -- unix ms
);

CREATE TABLE login_attempts (
  id  INTEGER PRIMARY KEY AUTOINCREMENT,
  ip  TEXT    NOT NULL,
  at  INTEGER NOT NULL                               -- unix ms
);
CREATE INDEX login_attempts_ip ON login_attempts (ip, at);
