-- Run once after contact-inbox.sql. Inspect PRAGMA table_info before applying.
ALTER TABLE contact_messages ADD COLUMN request_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS contact_messages_request_id ON contact_messages(request_id);
ALTER TABLE contact_messages ADD COLUMN notification_state TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE contact_messages ADD COLUMN notification_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE contact_messages ADD COLUMN next_attempt_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE contact_messages ADD COLUMN lease_until INTEGER NOT NULL DEFAULT 0;
ALTER TABLE contact_messages ADD COLUMN first_attempt_at INTEGER;
CREATE INDEX IF NOT EXISTS contact_messages_pending ON contact_messages(notification_state, next_attempt_at, lease_until);
