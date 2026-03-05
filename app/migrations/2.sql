
-- Clear existing seed data
DELETE FROM toners;
DELETE FROM copiers;

-- Insert actual machines
INSERT INTO copiers (name, model, is_color) VALUES
  ('ALE FIRESTONE', 'ECOSYS M2540dw', 0),
  ('PES Office', 'TASKALFA 5052Ci', 1),
  ('PES SPED CORRIDOR', 'Kyocera 5004i', 1),
  ('PES SPED CORRIDOR #2', 'Kyocera 5004i', 1),
  ('Pre-K office-wood', 'TASKALFA 5002i', 0),
  ('PES NURSE', 'TASKALFA 406Ci', 1),
  ('PES Kitchen manager', 'Brother HL-L6200DW', 0),
  ('PES-SPED-TDELGADO', 'HP OfficeJet Pro 8130e', 1),
  ('PES-SPED-BARNETT', 'HP Color LaserJet MFP M477fnw', 1),
  ('JH Office', 'TASKALFA 5052Ci', 1),
  ('JH ISS room 106', 'Kyocera 5004i', 1),
  ('JH ISS room 106 #2', 'Kyocera 5004i', 1),
  ('107 sped JOEY CHRISTOPHER', 'XEROX B315', 0),
  ('JH nurse WANDA', 'HP Color LaserJet Pro MFP 3301', 1),
  ('SPED-LMADDEN OFFICE', 'HP OfficeJet Pro 8130e', 1),
  ('Pearl Bailey', 'HP Color LaserJet Pro MFP m281fdw', 1),
  ('PHS Office', 'TASKALFA 5052Ci', 1),
  ('PHS Counselor', 'TASKALFA 5002i', 0),
  ('Trish Brown', 'XEROX B315', 0),
  ('PHS Library', 'TASKALFA 5002i', 0),
  ('PHS Library #2', 'TASKALFA 5002i', 0),
  ('Kendra Haynie', 'TOSHIBA e-STUDIO3540C', 1),
  ('Kendra Haynie Office', 'HP Color LaserJet Pro MFP 3301', 1),
  ('Art', 'HP Color LaserJet MFP M281fdw', 1),
  ('GT East. Traci Rucker', 'HP Designjet T650', 1),
  ('GT East. Traci Rucker Office', 'HP LaserJet Pro 400 color M451dn', 1),
  ('GT old East. Traci Rucker', 'HP OfficeJet Pro 7740', 1),
  ('FACS-Benton', 'HP Color LaserJet MFP M477fdn', 1),
  ('Facs Building', 'TASKALFA 4500i', 0),
  ('ISS', 'HP Color LaserJet MFP M476dw', 1),
  ('Arena', 'TASKALFA 4500i', 0),
  ('Arena coach office', 'HP Color LaserJet MFP M477fdn', 1),
  ('Arena 3rd Floor Madden', 'HP Color LaserJet MFP M477fdn', 1),
  ('Agri', 'TASKALFA 4500i', 0),
  ('Admin check', 'HP LaserJet Enterprise M806', 0),
  ('Admin payroll', 'HP LaserJet Enterprise M806', 0),
  ('Admin Office', 'TASKALFA 5052Ci', 1),
  ('E LAWRENCE', 'XEROX 6515DN', 1),
  ('C LAWRENCE', 'XEROX 6515DN', 1),
  ('SUPERINTENDENT', 'XEROX C235', 1),
  ('BUSBARN', 'TASKALFA 5002i', 0),
  ('Tech Director', 'TASKALFA 406Ci', 1),
  ('Tech Assistant', 'TASKALFA 406Ci', 1);

-- Insert toners for B&W machines (black only)
INSERT INTO toners (copier_id, color, level, name)
SELECT id, 'black', 50, 'Black' FROM copiers WHERE is_color = 0;

-- Insert toners for color machines (CMYK)
INSERT INTO toners (copier_id, color, level, name)
SELECT id, 'cyan', 50, 'Cyan' FROM copiers WHERE is_color = 1
UNION ALL
SELECT id, 'magenta', 50, 'Magenta' FROM copiers WHERE is_color = 1
UNION ALL
SELECT id, 'yellow', 50, 'Yellow' FROM copiers WHERE is_color = 1
UNION ALL
SELECT id, 'black', 50, 'Black' FROM copiers WHERE is_color = 1;
