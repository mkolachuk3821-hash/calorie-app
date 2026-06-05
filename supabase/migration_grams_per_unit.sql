-- Опціональна вага 1 штуки для страви
ALTER TABLE dishes ADD COLUMN IF NOT EXISTS grams_per_unit numeric;
