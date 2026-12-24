import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db.js';
import { asyncRoute, badRequest, intParam, notFound, ApiError } from '../lib/http.js';
import { getOrder } from '../lib/orders.js';
import { orderLine, orderSummary } from '../lib/serialize.js';

export const admin = Router();

const COOKIE = 'dilal_admin';
const SESSION_HOURS = 12;
const STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'canceled'];

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

const adminPassword = () => process.env.ADMIN_PASSWORD || 'dilal-admin';

/** Brute-force guard: 8 attempts per IP per 10 minutes. */
const attempts = new Map();
function throttle(ip) {
  const now = Date.now();
  const record = attempts.get(ip);
  if (!record || now > record.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + 10 * 60_000 });
    return;
  }
  record.count += 1;
  if (record.count > 8) {
    throw new ApiError(429, 'too_many_attempts', 'محاولات كثيرة. حاول بعد عشر دقائق.');
  }
}

function readSession(req) {
  const token = req.cookies?.[COOKIE];
  if (!token) return null;
  const hash = sha256(token);
  const row = db.prepare('SELECT * FROM admin_sessions WHERE token_hash = ?').get(hash);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hash);
    return null;
  }
  return { hash, row };
}

function requireAdmin(req, res, next) {
  const session = readSession(req);
  if (!session) return next(new ApiError(401, 'unauthorized', 'سجّل الدخول أولًا'));
  db.prepare("UPDATE admin_sessions SET last_seen_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE token_hash = ?").run(
    session.hash
  );
  req.adminSession = session;
  next();
}

admin.post(
  '/login',
  asyncRoute((req, res) => {
    throttle(req.ip);
    const password = String(req.body?.password ?? '');
    const expected = sha256(adminPassword());
    const given = sha256(password);
    const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(given));
    if (!ok) throw new ApiError(401, 'invalid_credentials', 'كلمة المرور غير صحيحة');

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600_000)
      .toISOString()
      .replace(/\.\d{3}Z$/, 'Z');
    db.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)').run(
      sha256(token),
      expiresAt
    );
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: SESSION_HOURS * 3600_000,
      path: '/',
    });
    attempts.delete(req.ip);
    res.json({ ok: true, expiresAt });
  })
);

admin.post('/logout', (req, res) => {
  const session = readSession(req);
  if (session) db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(session.hash);
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

admin.get('/session', (req, res) => {
  const session = readSession(req);
  res.json({ authenticated: Boolean(session), expiresAt: session?.row.expires_at ?? null });
});

admin.get(
  '/orders',
  requireAdmin,
  asyncRoute((req, res) => {
    const status = STATUSES.includes(req.query.status) ? req.query.status : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
    const page = intParam(req.query.page, { fallback: 1, min: 1, max: 500 });
    const limit = intParam(req.query.limit, { fallback: 20, min: 1, max: 100 });

    const where = [];
    const params = [];
    if (status) {
      where.push('status = ?');
      params.push(status);
    }
    if (q) {
      where.push('(order_number LIKE ? OR customer_name LIKE ? OR phone LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db.prepare(`SELECT COUNT(*) AS n FROM orders ${whereSql}`).get(...params).n;
    const rows = db
      .prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, (page - 1) * limit);

    const counts = db
      .prepare('SELECT status, COUNT(*) AS n FROM orders GROUP BY status')
      .all()
      .reduce((acc, r) => ({ ...acc, [r.status]: r.n }), {});

    res.json({
      orders: rows.map(orderSummary),
      page,
      pageSize: limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts,
      statuses: STATUSES,
    });
  })
);

admin.get(
  '/orders/:orderNumber',
  requireAdmin,
  asyncRoute((req, res) => {
    const order = getOrder(req.params.orderNumber);
    res.json({
      order: { ...orderSummary(order), items: order.items.map(orderLine), events: order.events },
    });
  })
);

admin.patch(
  '/orders/:orderNumber',
  requireAdmin,
  asyncRoute((req, res) => {
    const status = String(req.body?.status ?? '');
    const note = String(req.body?.note ?? '').trim().slice(0, 300);
    if (!STATUSES.includes(status)) throw badRequest('invalid_status', 'حالة غير معروفة');

    const order = getOrder(req.params.orderNumber);
    if (order.status === status && !note) {
      return res.json({ order: { ...orderSummary(order), items: order.items.map(orderLine), events: order.events } });
    }

    const tx = db.transaction(() => {
      db.prepare(
        "UPDATE orders SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?"
      ).run(status, order.id);
      db.prepare(
        "INSERT INTO order_events (order_id, status, note, actor) VALUES (?, ?, ?, 'admin')"
      ).run(order.id, status, note || null);
      // Cancelling an order returns its units to stock.
      if (status === 'canceled' && order.status !== 'canceled') {
        const restock = db.prepare('UPDATE product_variants SET stock = stock + ? WHERE id = ?');
        for (const item of order.items) {
          if (item.variant_id) restock.run(item.quantity, item.variant_id);
        }
      }
    });
    tx();

    const updated = getOrder(req.params.orderNumber);
    res.json({
      order: { ...orderSummary(updated), items: updated.items.map(orderLine), events: updated.events },
    });
  })
);

admin.get(
  '/stats',
  requireAdmin,
  asyncRoute((req, res) => {
    const revenue = db
      .prepare("SELECT COALESCE(SUM(total_cents),0) AS n FROM orders WHERE status != 'canceled'")
      .get().n;
    const openOrders = db
      .prepare("SELECT COUNT(*) AS n FROM orders WHERE status IN ('pending','confirmed','packed','shipped')")
      .get().n;
    const today = db
      .prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total_cents),0) AS total FROM orders WHERE date(created_at) = date('now')")
      .get();

    const rows = db
      .prepare(
        `SELECT date(created_at) AS day, COUNT(*) AS orders, COALESCE(SUM(total_cents),0) AS total
         FROM orders
         WHERE created_at >= datetime('now','-13 days')
         GROUP BY day ORDER BY day`
      )
      .all();
    const byDay = new Map(rows.map((r) => [r.day, r]));
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10);
      return byDay.get(d) ?? { day: d, orders: 0, total: 0 };
    });

    const top = db
      .prepare(
        `SELECT product_name AS name, SUM(quantity) AS units, SUM(line_total_cents) AS total
         FROM order_items GROUP BY product_slug ORDER BY units DESC LIMIT 5`
      )
      .all();

    const lowStock = db
      .prepare(
        `SELECT p.name, p.slug, v.label, v.stock
         FROM product_variants v JOIN products p ON p.id = v.product_id
         WHERE v.stock <= 5 ORDER BY v.stock ASC LIMIT 6`
      )
      .all();

    res.json({
      revenueCents: revenue,
      openOrders,
      todayOrders: today.n,
      todayRevenueCents: today.total,
      averageOrderCents: Math.round(revenue / Math.max(1, db.prepare("SELECT COUNT(*) n FROM orders WHERE status != 'canceled'").get().n)),
      days,
      topProducts: top,
      lowStock,
    });
  })
);

admin.get(
  '/orders/:orderNumber/exists',
  requireAdmin,
  asyncRoute((req, res) => {
    const row = db.prepare('SELECT 1 AS ok FROM orders WHERE order_number = ?').get(req.params.orderNumber);
    if (!row) throw notFound('الطلب غير موجود');
    res.json({ ok: true });
  })
);
