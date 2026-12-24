import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');

export const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(DATA_DIR, 'dilal.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

/** Create every table / index that does not exist yet. Idempotent. */
export function migrate() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);
}

export function isSeeded() {
  try {
    const row = db.prepare('SELECT COUNT(*) AS n FROM products').get();
    return row.n > 0;
  } catch {
    return false;
  }
}

export function resetDatabase() {
  const tables = [
    'order_events', 'order_items', 'orders', 'admin_sessions',
    'grind_options', 'product_variants', 'product_images', 'products',
    'categories', 'governorates', 'shipping_zones',
  ];
  const tx = db.transaction(() => {
    for (const t of tables) db.exec(`DELETE FROM ${t}`);
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('" + tables.join("','") + "')");
  });
  tx();
}
