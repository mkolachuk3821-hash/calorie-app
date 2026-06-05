-- Міграція для підтримки імпорту (записи без прив'язки до страви)
ALTER TABLE food_entries
  ALTER COLUMN dish_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS entry_name text;
