CREATE TABLE leases (key TEXT PRIMARY KEY, token TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX leases_expiry ON leases(expires);
CREATE INDEX cache_expiry ON cache(expires);
CREATE INDEX usage_expiry ON usage(expires);
