-- SupplyShipper database schema. Run using the API's db:setup script.
CREATE SEQUENCE IF NOT EXISTS shipper_number_seq START WITH 1046;
CREATE SEQUENCE IF NOT EXISTS item_number_seq START WITH 2188;
CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY CHECK (id ~ '^SHP-[0-9]+$'),
  description TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '',
  pickup_date DATE,
  eta DATE,
  items TEXT NOT NULL DEFAULT '',
  pickup_by TEXT NOT NULL DEFAULT '',
  attachments TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Draft','Pending','In transit','Delivered','Canceled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT shipment_date_order CHECK (eta IS NULL OR pickup_date IS NULL OR eta >= pickup_date)
);
CREATE INDEX IF NOT EXISTS shipments_updated_idx ON shipments (updated_at DESC);
CREATE INDEX IF NOT EXISTS shipments_status_idx ON shipments (status);
CREATE TABLE IF NOT EXISTS inventory_items (
  id TEXT PRIMARY KEY CHECK (id ~ '^ITM-[0-9]+$'),
  description TEXT NOT NULL,
  owner TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available','Reserved','Review')),
  weight NUMERIC(12,2) CHECK (weight >= 0),
  length NUMERIC(12,2) CHECK (length > 0),
  width NUMERIC(12,2) CHECK (width > 0),
  height NUMERIC(12,2) CHECK (height > 0),
  location TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT dimensions_all_or_none CHECK ((length IS NULL AND width IS NULL AND height IS NULL) OR
    (length IS NOT NULL AND width IS NOT NULL AND height IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS inventory_items_updated_idx ON inventory_items (updated_at DESC);
CREATE INDEX IF NOT EXISTS inventory_items_location_idx ON inventory_items (location);
CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
