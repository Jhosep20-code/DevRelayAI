CREATE TABLE sessions (
  id TEXT PRIMARY KEY, actor TEXT NOT NULL DEFAULT 'Ana',
  expires INTEGER NOT NULL, mutations INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE TABLE owners (
  session TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  branch TEXT NOT NULL, owner TEXT NOT NULL, PRIMARY KEY(session, branch)
);
CREATE TABLE handoffs (
  id TEXT PRIMARY KEY, session TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  branch TEXT NOT NULL, sender TEXT NOT NULL, recipient TEXT NOT NULL,
  base TEXT NOT NULL, head TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'PENDING',
  note TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '', previous TEXT,
  payload TEXT NOT NULL, created TEXT NOT NULL, resolved TEXT,
  CHECK(sender <> recipient)
);
CREATE UNIQUE INDEX one_pending ON handoffs(session, branch) WHERE state='PENDING';
CREATE INDEX by_session ON handoffs(session, created);
CREATE TRIGGER accept_owner AFTER UPDATE OF state ON handoffs WHEN NEW.state='ACCEPTED'
BEGIN
  UPDATE owners SET owner=NEW.recipient
    WHERE session=NEW.session AND branch=NEW.branch AND owner=NEW.sender;
  SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'owner changed') END;
END;
CREATE TABLE cache (key TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE usage (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
