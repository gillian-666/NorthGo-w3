ALTER TABLE enquiries ADD COLUMN handler_username TEXT;

CREATE INDEX IF NOT EXISTS idx_enquiries_handler ON enquiries (handler_username);
