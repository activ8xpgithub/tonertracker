
-- Create inventory table for tracking toner stock on hand
CREATE TABLE toner_inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  color TEXT NOT NULL,
  model_compatibility TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  part_number TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create transaction log for tracking check-ins and check-outs
CREATE TABLE inventory_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inventory_id INTEGER NOT NULL,
  transaction_type TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  copier_id INTEGER,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed some initial inventory items for common toner types
INSERT INTO toner_inventory (color, model_compatibility, quantity, part_number) VALUES
  ('Black', 'TASKALFA 5052Ci', 0, 'TK-5242K'),
  ('Cyan', 'TASKALFA 5052Ci', 0, 'TK-5242C'),
  ('Magenta', 'TASKALFA 5052Ci', 0, 'TK-5242M'),
  ('Yellow', 'TASKALFA 5052Ci', 0, 'TK-5242Y'),
  ('Black', 'TASKALFA 5002i', 0, 'TK-5234K'),
  ('Black', 'TASKALFA 406Ci', 0, 'TK-5244K'),
  ('Cyan', 'TASKALFA 406Ci', 0, 'TK-5244C'),
  ('Magenta', 'TASKALFA 406Ci', 0, 'TK-5244M'),
  ('Yellow', 'TASKALFA 406Ci', 0, 'TK-5244Y'),
  ('Black', 'Kyocera 5004i', 0, 'TK-5234K'),
  ('Cyan', 'Kyocera 5004i', 0, 'TK-5234C'),
  ('Magenta', 'Kyocera 5004i', 0, 'TK-5234M'),
  ('Yellow', 'Kyocera 5004i', 0, 'TK-5234Y'),
  ('Black', 'HP Color LaserJet MFP M477fnw', 0, 'CF410A'),
  ('Cyan', 'HP Color LaserJet MFP M477fnw', 0, 'CF411A'),
  ('Magenta', 'HP Color LaserJet MFP M477fnw', 0, 'CF413A'),
  ('Yellow', 'HP Color LaserJet MFP M477fnw', 0, 'CF412A'),
  ('Black', 'HP OfficeJet Pro 8130e', 0, 'HP 962 Black'),
  ('Cyan', 'HP OfficeJet Pro 8130e', 0, 'HP 962 Cyan'),
  ('Magenta', 'HP OfficeJet Pro 8130e', 0, 'HP 962 Magenta'),
  ('Yellow', 'HP OfficeJet Pro 8130e', 0, 'HP 962 Yellow'),
  ('Black', 'XEROX B315', 0, 'B315'),
  ('Black', 'Brother HL-L6200DW', 0, 'TN-880'),
  ('Black', 'TASKALFA 4500i', 0, 'TK-6309K');
