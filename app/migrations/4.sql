
ALTER TABLE copiers ADD COLUMN display_order INTEGER DEFAULT 0;
UPDATE copiers SET display_order = id;
