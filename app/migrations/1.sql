
CREATE TABLE copiers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  model TEXT NOT NULL,
  is_color BOOLEAN NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE toners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  copier_id INTEGER NOT NULL,
  color TEXT NOT NULL,
  level INTEGER NOT NULL,
  name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_toners_copier_id ON toners(copier_id);

-- Seed data
INSERT INTO copiers (name, model, is_color) VALUES
  ('Main Office Color', 'Canon imageRUNNER C5560i', 1),
  ('Reception B&W', 'HP LaserJet M608', 0),
  ('Design Dept Color', 'Xerox VersaLink C7030', 1),
  ('Warehouse B&W', 'Brother HL-L6400DW', 0),
  ('Marketing Color', 'Ricoh MP C6004', 1);

INSERT INTO toners (copier_id, color, level, name) VALUES
  (1, 'cyan', 75, 'Cyan'),
  (1, 'magenta', 45, 'Magenta'),
  (1, 'yellow', 60, 'Yellow'),
  (1, 'black', 30, 'Black'),
  (2, 'black', 85, 'Black'),
  (3, 'cyan', 20, 'Cyan'),
  (3, 'magenta', 15, 'Magenta'),
  (3, 'yellow', 25, 'Yellow'),
  (3, 'black', 55, 'Black'),
  (4, 'black', 40, 'Black'),
  (5, 'cyan', 90, 'Cyan'),
  (5, 'magenta', 80, 'Magenta'),
  (5, 'yellow', 70, 'Yellow'),
  (5, 'black', 95, 'Black');
