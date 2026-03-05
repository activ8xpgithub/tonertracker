-- TonerTrack PostgreSQL Schema + Seed Data

CREATE TABLE IF NOT EXISTS copiers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  model TEXT NOT NULL,
  is_color BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS toners (
  id SERIAL PRIMARY KEY,
  copier_id INTEGER NOT NULL REFERENCES copiers(id) ON DELETE CASCADE,
  color TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 50,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_toners_copier_id ON toners(copier_id);

CREATE TABLE IF NOT EXISTS toner_inventory (
  id SERIAL PRIMARY KEY,
  color TEXT NOT NULL,
  model_compatibility TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  part_number TEXT,
  barcode TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_toner_inventory_barcode ON toner_inventory(barcode);

CREATE TABLE IF NOT EXISTS inventory_transactions (
  id SERIAL PRIMARY KEY,
  inventory_id INTEGER NOT NULL REFERENCES toner_inventory(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  copier_id INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  id SERIAL PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed copiers
INSERT INTO copiers (name, model, is_color) VALUES
  ('ALE FIRESTONE', 'ECOSYS M2540dw', false),
  ('PES Office', 'TASKALFA 5052Ci', true),
  ('PES SPED CORRIDOR', 'Kyocera 5004i', true),
  ('PES SPED CORRIDOR #2', 'Kyocera 5004i', true),
  ('Pre-K office-wood', 'TASKALFA 5002i', false),
  ('PES NURSE', 'TASKALFA 406Ci', true),
  ('PES Kitchen manager', 'Brother HL-L6200DW', false),
  ('PES-SPED-TDELGADO', 'HP OfficeJet Pro 8130e', true),
  ('PES-SPED-BARNETT', 'HP Color LaserJet MFP M477fnw', true),
  ('JH Office', 'TASKALFA 5052Ci', true),
  ('JH ISS room 106', 'Kyocera 5004i', true),
  ('JH ISS room 106 #2', 'Kyocera 5004i', true),
  ('107 sped JOEY CHRISTOPHER', 'XEROX B315', false),
  ('JH nurse WANDA', 'HP Color LaserJet Pro MFP 3301', true),
  ('SPED-LMADDEN OFFICE', 'HP OfficeJet Pro 8130e', true),
  ('Pearl Bailey', 'HP Color LaserJet Pro MFP m281fdw', true),
  ('PHS Office', 'TASKALFA 5052Ci', true),
  ('PHS Counselor', 'TASKALFA 5002i', false),
  ('Trish Brown', 'XEROX B315', false),
  ('PHS Library', 'TASKALFA 5002i', false),
  ('PHS Library #2', 'TASKALFA 5002i', false),
  ('Kendra Haynie', 'TOSHIBA e-STUDIO3540C', true),
  ('Kendra Haynie Office', 'HP Color LaserJet Pro MFP 3301', true),
  ('Art', 'HP Color LaserJet MFP M281fdw', true),
  ('GT East. Traci Rucker', 'HP Designjet T650', true),
  ('GT East. Traci Rucker Office', 'HP LaserJet Pro 400 color M451dn', true),
  ('GT old East. Traci Rucker', 'HP OfficeJet Pro 7740', true),
  ('FACS-Benton', 'HP Color LaserJet MFP M477fdn', true),
  ('Facs Building', 'TASKALFA 4500i', false),
  ('ISS', 'HP Color LaserJet MFP M476dw', true),
  ('Arena', 'TASKALFA 4500i', false),
  ('Arena coach office', 'HP Color LaserJet MFP M477fdn', true),
  ('Arena 3rd Floor Madden', 'HP Color LaserJet MFP M477fdn', true),
  ('Agri', 'TASKALFA 4500i', false),
  ('Admin check', 'HP LaserJet Enterprise M806', false),
  ('Admin payroll', 'HP LaserJet Enterprise M806', false),
  ('Admin Office', 'TASKALFA 5052Ci', true),
  ('E LAWRENCE', 'XEROX 6515DN', true),
  ('C LAWRENCE', 'XEROX 6515DN', true),
  ('SUPERINTENDENT', 'XEROX C235', true),
  ('BUSBARN', 'TASKALFA 5002i', false),
  ('Tech Director', 'TASKALFA 406Ci', true),
  ('Tech Assistant', 'TASKALFA 406Ci', true)
ON CONFLICT DO NOTHING;

-- Set display order
UPDATE copiers SET display_order = id WHERE display_order = 0;

-- Seed toners for B&W machines
INSERT INTO toners (copier_id, color, level, name)
SELECT id, 'black', 50, 'Black' FROM copiers WHERE is_color = false
ON CONFLICT DO NOTHING;

-- Seed toners for color machines
INSERT INTO toners (copier_id, color, level, name)
SELECT id, 'cyan', 50, 'Cyan' FROM copiers WHERE is_color = true
UNION ALL
SELECT id, 'magenta', 50, 'Magenta' FROM copiers WHERE is_color = true
UNION ALL
SELECT id, 'yellow', 50, 'Yellow' FROM copiers WHERE is_color = true
UNION ALL
SELECT id, 'black', 50, 'Black' FROM copiers WHERE is_color = true
ON CONFLICT DO NOTHING;

-- Seed inventory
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
  ('Black', 'TASKALFA 4500i', 0, 'TK-6309K')
ON CONFLICT DO NOTHING;

-- Seed app settings
INSERT INTO app_settings (key, value)
VALUES ('common_models_order', '["Kyocera 5002i","Kyocera 5004i","Kyocera 5052i"]')
ON CONFLICT (key) DO NOTHING;
