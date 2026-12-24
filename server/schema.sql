-- ===========================================================================
--  دِلَال / Dilal — database schema
--  SQLite 3 (better-sqlite3). Money is stored as INTEGER piastres (1 EGP = 100).
--  Every timestamp is an ISO-8601 UTC string.
-- ===========================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY,
  slug        TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  tagline     TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  image       TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id             INTEGER PRIMARY KEY,
  slug           TEXT    NOT NULL UNIQUE,
  name           TEXT    NOT NULL,
  subtitle       TEXT    NOT NULL DEFAULT '',
  description    TEXT    NOT NULL DEFAULT '',
  story          TEXT    NOT NULL DEFAULT '',
  category_id    INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  origin         TEXT,
  process        TEXT,
  altitude       TEXT,
  roast_level    TEXT CHECK (roast_level IN ('light','medium-light','medium','medium-dark','dark')),
  tasting_notes  TEXT    NOT NULL DEFAULT '[]',   -- JSON array of strings
  brew_recipe    TEXT,                            -- JSON {dose, water, temp, time, grind}
  base_price_cents INTEGER NOT NULL,
  compare_at_cents INTEGER,
  rating         REAL,
  rating_count   INTEGER NOT NULL DEFAULT 0,
  is_featured    INTEGER NOT NULL DEFAULT 0,
  is_active      INTEGER NOT NULL DEFAULT 1,
  search_blob    TEXT    NOT NULL DEFAULT '',     -- normalised text used by search
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured, is_active);

CREATE TABLE IF NOT EXISTS product_images (
  id         INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  path       TEXT    NOT NULL,
  thumb      TEXT,
  alt        TEXT    NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id, sort_order);

-- A variant is the purchasable unit: weight (coffee) or a single size (gear).
CREATE TABLE IF NOT EXISTS product_variants (
  id          INTEGER PRIMARY KEY,
  product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku         TEXT    NOT NULL UNIQUE,
  label       TEXT    NOT NULL,
  weight_g    INTEGER,
  price_cents INTEGER NOT NULL,
  stock       INTEGER NOT NULL DEFAULT 0,
  is_default  INTEGER NOT NULL DEFAULT 0,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id, sort_order);

-- Grind is a free choice that does not change the price, so it is its own
-- list per product rather than a variant dimension.
CREATE TABLE IF NOT EXISTS grind_options (
  id         INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label      TEXT    NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_grinds_product ON grind_options(product_id, sort_order);

-- ---------------------------------------------------------------------------
-- Delivery
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS shipping_zones (
  id        INTEGER PRIMARY KEY,
  code      TEXT    NOT NULL UNIQUE,
  name      TEXT    NOT NULL,
  fee_cents INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS governorates (
  id      INTEGER PRIMARY KEY,
  slug    TEXT    NOT NULL UNIQUE,
  name    TEXT    NOT NULL,
  zone_id INTEGER NOT NULL REFERENCES shipping_zones(id)
);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS orders (
  id              INTEGER PRIMARY KEY,
  order_number    TEXT    NOT NULL UNIQUE,
  status          TEXT    NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','confirmed','packed','shipped','delivered','canceled')),
  customer_name   TEXT    NOT NULL,
  phone           TEXT    NOT NULL,
  email           TEXT,
  governorate     TEXT    NOT NULL,          -- display name, kept for the receipt
  governorate_slug TEXT   NOT NULL,
  address         TEXT    NOT NULL,
  notes           TEXT,
  payment_method  TEXT    NOT NULL DEFAULT 'cod',
  subtotal_cents  INTEGER NOT NULL,
  shipping_cents  INTEGER NOT NULL,
  total_cents     INTEGER NOT NULL,
  item_count      INTEGER NOT NULL,
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_status  ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_phone   ON orders(phone);

-- Order lines keep a snapshot of what was bought, so a later price change or
-- a deleted product never rewrites an old receipt.
CREATE TABLE IF NOT EXISTS order_items (
  id               INTEGER PRIMARY KEY,
  order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       INTEGER REFERENCES products(id) ON DELETE SET NULL,
  variant_id       INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  product_slug     TEXT    NOT NULL,
  product_name     TEXT    NOT NULL,
  variant_label    TEXT    NOT NULL,
  grind_label      TEXT,
  unit_price_cents INTEGER NOT NULL,
  quantity         INTEGER NOT NULL,
  line_total_cents INTEGER NOT NULL,
  image            TEXT
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_events (
  id         INTEGER PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status     TEXT    NOT NULL,
  note       TEXT,
  actor      TEXT    NOT NULL DEFAULT 'system',
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id, created_at);

-- ---------------------------------------------------------------------------
-- Admin sessions (opaque random token, only its SHA-256 hash is stored)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT    PRIMARY KEY,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  expires_at TEXT    NOT NULL,
  last_seen_at TEXT  NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
