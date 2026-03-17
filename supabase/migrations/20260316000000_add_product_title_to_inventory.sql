-- Add product_title to inventory_ledger (source of truth per variant/location)
ALTER TABLE inventory_ledger
  ADD COLUMN IF NOT EXISTS product_title text;

-- Add product_title to inventory_sku_settings (denormalized for quick lookup in ROP queries)
ALTER TABLE inventory_sku_settings
  ADD COLUMN IF NOT EXISTS product_title text;
