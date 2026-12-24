/**
 * API tests — run with `npm test`.
 *
 * Each run uses a throwaway SQLite file so the development database is never
 * touched, and the Express app is mounted on an ephemeral port.
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dilal-test-'));
process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
process.env.ADMIN_PASSWORD = 'test-password';
process.env.NODE_ENV = 'test';

let server;
let base;
let cookie = '';

const api = async (pathname, options = {}) => {
  const res = await fetch(base + pathname, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
      ...(options.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, body, headers: res.headers };
};

before(async () => {
  const { createApp } = await import('../server/app.js');
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server?.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('health check reports a seeded catalogue', async () => {
  const { status, body } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.products, 18);
});

test('catalogue lists products with facets and pagination', async () => {
  const { status, body } = await api('/api/products?limit=6');
  assert.equal(status, 200);
  assert.equal(body.items.length, 6);
  assert.equal(body.total, 18);
  assert.equal(body.totalPages, 3);
  assert.equal(body.facets.categories.length, 4);
  const [first] = body.items;
  assert.ok(first.name && first.priceCents > 0 && first.image.startsWith('/img/'));
});

test('category filter narrows the catalogue', async () => {
  const { body } = await api('/api/products?category=arabic');
  assert.equal(body.total, 3);
  assert.ok(body.items.every((p) => p.category.slug === 'arabic'));
});

test('search ignores hamza and ta-marbuta differences', async () => {
  const withHamza = await api(`/api/products?q=${encodeURIComponent('إثيوبيا')}`);
  const withoutHamza = await api(`/api/products?q=${encodeURIComponent('اثيوبيا')}`);
  assert.equal(withHamza.body.total, 1);
  assert.equal(withoutHamza.body.total, 1);
  assert.equal(withHamza.body.items[0].slug, 'ethiopia-guji');

  const arabic = await api(`/api/products?q=${encodeURIComponent('قهوه')}`);
  assert.ok(arabic.body.total >= 3, 'قهوه should match قهوة products');
});

test('product detail carries images, variants and grind options', async () => {
  const { status, body } = await api('/api/products/ethiopia-guji');
  assert.equal(status, 200);
  const p = body.product;
  assert.equal(p.variants.length, 3);
  assert.equal(p.images.length, 2);
  assert.ok(p.grinds.includes('تركي'));
  assert.equal(p.variants.find((v) => v.isDefault).label, '٢٥٠ جم');
  assert.ok(p.related.length > 0);
  assert.ok(Array.isArray(p.tastingNotes) && p.tastingNotes.length === 3);
});

test('unknown product returns 404 in Arabic', async () => {
  const { status, body } = await api('/api/products/does-not-exist');
  assert.equal(status, 404);
  assert.equal(body.error.code, 'not_found');
});

test('quote prices from the database and applies zone shipping', async () => {
  const detail = await api('/api/products/house-blend');
  const variantId = detail.body.product.variants[0].id;

  const { body } = await api('/api/cart/quote', {
    method: 'POST',
    body: JSON.stringify({ items: [{ variantId, quantity: 2 }], governorateSlug: 'alexandria' }),
  });
  assert.equal(body.subtotalCents, 52000);
  assert.equal(body.shippingCents, 5500);
  assert.equal(body.totalCents, 57500);
  assert.equal(body.freeShipping, false);
  assert.equal(body.remainingForFreeCents, 38000);
});

test('shipping becomes free above the threshold', async () => {
  const detail = await api('/api/products/hand-grinder');
  const variantId = detail.body.product.variants[0].id;
  const { body } = await api('/api/cart/quote', {
    method: 'POST',
    body: JSON.stringify({ items: [{ variantId, quantity: 1 }], governorateSlug: 'luxor' }),
  });
  assert.equal(body.freeShipping, true);
  assert.equal(body.shippingCents, 0);
});

test('checkout rejects an invalid phone number', async () => {
  const detail = await api('/api/products/house-blend');
  const variantId = detail.body.product.variants[0].id;
  const { status, body } = await api('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ variantId, quantity: 1 }],
      governorateSlug: 'cairo',
      address: 'شارع التحرير، وسط البلد، الدور الثاني',
      customer: { name: 'سارة أحمد', phone: '12345' },
    }),
  });
  assert.equal(status, 400);
  assert.equal(body.error.code, 'invalid_checkout');
  assert.ok(body.error.details.fields.phone);
});

test('placing an order writes a record, decrements stock and is readable by phone', async () => {
  const detail = await api('/api/products/brazil-cerrado');
  const variant = detail.body.product.variants[0];
  const stockBefore = variant.stock;

  const created = await api('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ variantId: variant.id, quantity: 2, grind: 'فرنش برس' }],
      governorateSlug: 'giza',
      address: '١٢ شارع المرازيق، الدقي، الجيزة، الدور الأرضي',
      notes: 'اتصل قبل الوصول',
      customer: { name: 'عمر حسن', phone: '01011112222' },
    }),
  });
  assert.equal(created.status, 201);
  const order = created.body.order;
  assert.match(order.orderNumber, /^DL-\d{4}-\d{4}$/);
  assert.equal(order.status, 'pending');
  assert.equal(order.subtotalCents, 48000);
  assert.equal(order.shippingCents, 4500);
  assert.equal(order.totalCents, 52500);
  assert.equal(order.items[0].grind, 'فرنش برس');

  const after = await api('/api/products/brazil-cerrado');
  assert.equal(after.body.product.variants[0].stock, stockBefore - 2);

  const lookup = await api(`/api/orders/${order.orderNumber}?phone=01011112222`);
  assert.equal(lookup.status, 200);
  assert.equal(lookup.body.order.customer.name, 'عمر حسن');

  const wrongPhone = await api(`/api/orders/${order.orderNumber}?phone=01099998888`);
  assert.equal(wrongPhone.status, 404);
});

test('admin endpoints require a session', async () => {
  const { status } = await api('/api/admin/orders');
  assert.equal(status, 401);

  const bad = await api('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password: 'nope' }),
  });
  assert.equal(bad.status, 401);

  const ok = await api('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password: 'test-password' }),
  });
  assert.equal(ok.status, 200);
  cookie = ok.headers.getSetCookie()[0].split(';')[0];

  const list = await api('/api/admin/orders');
  assert.equal(list.status, 200);
  assert.ok(list.body.total >= 7);
  assert.equal(list.body.orders[0].status, 'pending');
});

test('admin can move an order forward and cancelling returns stock', async () => {
  const detail = await api('/api/products/moka-pot');
  const variant = detail.body.product.variants[0];
  const stockBefore = variant.stock;

  const created = await api('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ variantId: variant.id, quantity: 1 }],
      governorateSlug: 'cairo',
      address: '٩ شارع ٩، المعادي، القاهرة',
      customer: { name: 'هدى سمير', phone: '01555556666' },
    }),
  });
  const number = created.body.order.orderNumber;

  const patched = await api(`/api/admin/orders/${number}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'confirmed', note: 'تم التأكيد هاتفيًا' }),
  });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.order.status, 'confirmed');
  assert.equal(patched.body.order.events.at(-1).note, 'تم التأكيد هاتفيًا');

  const canceled = await api(`/api/admin/orders/${number}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'canceled' }),
  });
  assert.equal(canceled.body.order.status, 'canceled');

  const restocked = await api('/api/products/moka-pot');
  assert.equal(restocked.body.product.variants[0].stock, stockBefore);
});

test('admin stats aggregate revenue and top products', async () => {
  const { status, body } = await api('/api/admin/stats');
  assert.equal(status, 200);
  assert.ok(body.revenueCents > 0);
  assert.ok(body.topProducts.length > 0);
  assert.ok(Array.isArray(body.lowStock));
});

test('unknown api routes answer with a JSON 404', async () => {
  const { status, body } = await api('/api/nope');
  assert.equal(status, 404);
  assert.equal(body.error.code, 'not_found');
});

test('malformed JSON is rejected cleanly', async () => {
  const res = await fetch(`${base}/api/cart/quote`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{oops',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error.code, 'bad_json');
});
