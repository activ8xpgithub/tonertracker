
ALTER TABLE toner_inventory ADD COLUMN barcode TEXT;
CREATE INDEX idx_toner_inventory_barcode ON toner_inventory(barcode);
