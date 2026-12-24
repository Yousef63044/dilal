import { db } from '../db.js';
import { brand } from '../seed-data.js';
import { badRequest, notFound } from './http.js';

export const MAX_LINES = 20;
export const MAX_QTY = 10;

// Statements are prepared lazily: this module is imported before migrate()
// has had a chance to create the tables.
let _variantStmt;
const variantStmt = () => (_variantStmt ??= db.prepare(`
  SELECT v.id, v.label, v.weight_g, v.price_cents, v.stock, v.product_id,
         p.slug, p.name, p.is_active,
         (SELECT path FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order LIMIT 1) AS image
  FROM product_variants v
  JOIN products p ON p.id = v.product_id
  WHERE v.id = ?
`));

/**
 * Turn a client cart payload into authoritative lines.
 *
 * The browser only ever sends variant ids and quantities: names, prices and
 * stock always come from the database, so a tampered payload cannot change
 * what an order costs.
 */
export function priceCart(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest('empty_cart', 'سلتك فارغة');
  }
  if (items.length > MAX_LINES) {
    throw badRequest('too_many_lines', `لا يمكن طلب أكثر من ${MAX_LINES} منتجًا في طلب واحد`);
  }

  const merged = new Map();
  for (const raw of items) {
    const variantId = Number.parseInt(raw?.variantId, 10);
    const quantity = Number.parseInt(raw?.quantity, 10);
    if (!Number.isInteger(variantId)) {
      throw badRequest('invalid_item', 'عنصر غير صالح في السلة');
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
      throw badRequest('invalid_quantity', `الكمية يجب أن تكون بين ١ و${MAX_QTY}`);
    }
    const key = `${variantId}:${raw?.grind ?? ''}`;
    const prev = merged.get(key);
    merged.set(key, {
      variantId,
      quantity: Math.min((prev?.quantity ?? 0) + quantity, MAX_QTY),
      grind: typeof raw?.grind === 'string' ? raw.grind.slice(0, 40) : null,
    });
  }

  const lines = [];
  const issues = [];
  let subtotal = 0;

  for (const item of merged.values()) {
    const variant = variantStmt().get(item.variantId);
    if (!variant || !variant.is_active) {
      issues.push({ variantId: item.variantId, reason: 'unavailable', message: 'هذا المنتج لم يعد متوفرًا' });
      continue;
    }
    if (variant.stock < item.quantity) {
      issues.push({
        variantId: item.variantId,
        reason: 'stock',
        available: variant.stock,
        message: variant.stock === 0 ? 'نفدت الكمية' : `المتوفر ${variant.stock} فقط`,
      });
      if (variant.stock === 0) continue;
    }
    const quantity = Math.min(item.quantity, variant.stock);
    const lineTotal = variant.price_cents * quantity;
    subtotal += lineTotal;
    lines.push({
      variantId: variant.id,
      productId: variant.product_id,
      slug: variant.slug,
      name: variant.name,
      variantLabel: variant.label,
      weightG: variant.weight_g,
      grind: item.grind,
      unitPriceCents: variant.price_cents,
      quantity,
      lineTotalCents: lineTotal,
      stock: variant.stock,
      image: variant.image,
    });
  }

  return { lines, subtotalCents: subtotal, issues };
}

export function shippingFor(governorateSlug) {
  const row = db
    .prepare(
      `SELECT g.slug, g.name, z.code AS zone, z.name AS zone_name, z.fee_cents
       FROM governorates g JOIN shipping_zones z ON z.id = g.zone_id
       WHERE g.slug = ?`
    )
    .get(governorateSlug);
  if (!row) throw badRequest('invalid_governorate', 'اختر محافظة صحيحة');
  return row;
}

export function quote({ items, governorateSlug }) {
  const { lines, subtotalCents, issues } = priceCart(items);
  const gov = shippingFor(governorateSlug);
  const freeShipping = subtotalCents >= brand.freeShippingThreshold && subtotalCents > 0;
  const shippingCents = freeShipping ? 0 : gov.fee_cents;
  const remainingForFree = Math.max(0, brand.freeShippingThreshold - subtotalCents);

  return {
    lines,
    issues,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    freeShipping,
    freeShippingThresholdCents: brand.freeShippingThreshold,
    remainingForFreeCents: remainingForFree,
    governorate: { slug: gov.slug, name: gov.name, zone: gov.zone, zoneName: gov.zone_name },
  };
}

function nextOrderNumber() {
  const now = new Date();
  const prefix = `DL-${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const { n } = db
    .prepare('SELECT COUNT(*) AS n FROM orders WHERE order_number LIKE ?')
    .get(`${prefix}-%`);
  return `${prefix}-${String(n + 1).padStart(4, '0')}`;
}

const EGYPT_MOBILE = /^01[0125]\d{8}$/;

let _orderByNumber;
const orderByNumber = () => (_orderByNumber ??= db.prepare('SELECT * FROM orders WHERE order_number = ?'));

export function createOrder(payload) {
  const name = String(payload?.customer?.name ?? '').trim();
  const phone = String(payload?.customer?.phone ?? '').replace(/[\s-]/g, '');
  const email = String(payload?.customer?.email ?? '').trim();
  const address = String(payload?.address ?? '').trim();
  const notes = String(payload?.notes ?? '').trim();
  const governorateSlug = String(payload?.governorateSlug ?? '').trim();
  const paymentMethod = payload?.paymentMethod === 'cod' ? 'cod' : 'cod';

  const fieldErrors = {};
  if (name.length < 3) fieldErrors.name = 'اكتب الاسم بالكامل';
  if (!EGYPT_MOBILE.test(phone)) fieldErrors.phone = 'رقم موبايل مصري غير صحيح (مثال: 01012345678)';
  if (address.length < 10) fieldErrors.address = 'اكتب العنوان بالتفصيل: الشارع، المبنى، علامة مميزة';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fieldErrors.email = 'بريد إلكتروني غير صحيح';
  if (Object.keys(fieldErrors).length > 0) {
    throw badRequest('invalid_checkout', 'راجع البيانات المطلوبة', { fields: fieldErrors });
  }

  const priced = quote({ items: payload?.items, governorateSlug });
  if (priced.lines.length === 0) {
    throw badRequest('empty_cart', 'لا توجد منتجات متاحة في سلتك');
  }

  const run = db.transaction(() => {
    const orderNumber = nextOrderNumber();
    const gov = shippingFor(governorateSlug);

    const info = db
      .prepare(
        `INSERT INTO orders (order_number, status, customer_name, phone, email, governorate,
          governorate_slug, address, notes, payment_method, subtotal_cents, shipping_cents,
          total_cents, item_count)
         VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        orderNumber, name, phone, email || null, gov.name, gov.slug, address, notes || null,
        paymentMethod, priced.subtotalCents, priced.shippingCents, priced.totalCents, priced.itemCount
      );

    const orderId = info.lastInsertRowid;
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, variant_id, product_slug, product_name,
        variant_label, grind_label, unit_price_cents, quantity, line_total_cents, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const takeStock = db.prepare(
      'UPDATE product_variants SET stock = stock - ? WHERE id = ? AND stock >= ?'
    );

    for (const line of priced.lines) {
      const taken = takeStock.run(line.quantity, line.variantId, line.quantity);
      if (taken.changes !== 1) {
        throw badRequest('stock_changed', `نفدت كمية ${line.name}. راجع سلتك.`);
      }
      insertItem.run(
        orderId, line.productId, line.variantId, line.slug, line.name, line.variantLabel,
        line.grind, line.unitPriceCents, line.quantity, line.lineTotalCents, line.image
      );
    }

    db.prepare(
      `INSERT INTO order_events (order_id, status, note, actor) VALUES (?, 'pending', ?, 'customer')`
    ).run(orderId, 'تم إنشاء الطلب من المتجر');

    return orderNumber;
  });

  const orderNumber = run();
  return getOrder(orderNumber);
}

export function getOrder(orderNumber) {
  const order = orderByNumber().get(orderNumber);
  if (!order) throw notFound('الطلب غير موجود');
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(order.id);
  const events = db
    .prepare('SELECT status, note, actor, created_at FROM order_events WHERE order_id = ? ORDER BY created_at, id')
    .all(order.id);
  return { ...order, items, events };
}
