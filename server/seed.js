import { db, migrate, isSeeded, resetDatabase } from './db.js';
import { normalizeArabic } from './lib/arabic.js';
import { brand, categories, governorates, products, shippingZones } from './seed-data.js';

const baseSku = (slug) => slug.replace(/[^a-z0-9]+/gi, '-').toUpperCase().slice(0, 16);
const variantSku = (slug, variant, index) =>
  `${baseSku(slug)}-${variant.weight ? `${variant.weight}G` : 'STD'}-${index + 1}`;

function insertCatalogue() {
  const catStmt = db.prepare(
    `INSERT INTO categories (slug, name, tagline, description, image, sort_order)
     VALUES (@slug, @name, @tagline, @description, @image, @sort)`
  );
  const catIds = new Map();
  categories.forEach((c, i) => {
    const info = catStmt.run({ ...c, sort: i });
    catIds.set(c.slug, info.lastInsertRowid);
  });

  const zoneStmt = db.prepare(
    'INSERT INTO shipping_zones (code, name, fee_cents) VALUES (?, ?, ?)'
  );
  const zoneIds = new Map();
  for (const z of shippingZones) {
    const info = zoneStmt.run(z.code, z.name, z.fee);
    zoneIds.set(z.code, info.lastInsertRowid);
  }

  const govStmt = db.prepare(
    'INSERT INTO governorates (slug, name, zone_id) VALUES (?, ?, ?)'
  );
  for (const [slug, name, zone] of governorates) {
    govStmt.run(slug, name, zoneIds.get(zone));
  }

  const prodStmt = db.prepare(`
    INSERT INTO products
      (slug, name, subtitle, description, story, category_id, origin, process, altitude,
       roast_level, tasting_notes, brew_recipe, base_price_cents, compare_at_cents,
       rating, rating_count, is_featured, is_active, search_blob)
    VALUES
      (@slug, @name, @subtitle, @description, @story, @categoryId, @origin, @process, @altitude,
       @roast, @notes, @recipe, @price, @compareAt, @rating, @ratingCount, @featured, 1, @blob)
  `);
  const imgStmt = db.prepare(
    'INSERT INTO product_images (product_id, path, thumb, alt, sort_order) VALUES (?, ?, ?, ?, ?)'
  );
  const varStmt = db.prepare(`
    INSERT INTO product_variants (product_id, sku, label, weight_g, price_cents, stock, is_default, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const grindStmt = db.prepare(
    'INSERT INTO grind_options (product_id, label, sort_order) VALUES (?, ?, ?)'
  );

  const categoryName = new Map(categories.map((c) => [c.slug, c.name]));

  for (const p of products) {
    const blob = normalizeArabic(
      [p.name, p.subtitle, p.origin, p.process, categoryName.get(p.category), ...p.notes, p.description]
        .filter(Boolean)
        .join(' ')
    );
    const info = prodStmt.run({
      slug: p.slug,
      name: p.name,
      subtitle: p.subtitle ?? '',
      description: p.description ?? '',
      story: p.story ?? '',
      categoryId: catIds.get(p.category),
      origin: p.origin ?? null,
      process: p.process ?? null,
      altitude: p.altitude ?? null,
      roast: p.roast ?? null,
      notes: JSON.stringify(p.notes ?? []),
      recipe: p.recipe ? JSON.stringify(p.recipe) : null,
      price: p.price,
      compareAt: p.compareAt ?? null,
      rating: p.rating ?? null,
      ratingCount: p.ratingCount ?? 0,
      featured: p.featured ?? 0,
      blob,
    });
    const productId = info.lastInsertRowid;

    p.images.forEach((path, i) => {
      const thumb = path.replace(/\.webp$/, '-600.webp');
      imgStmt.run(productId, path, thumb, `${p.name} — صورة ${i + 1}`, i);
    });

    p.variants.forEach((v, i) => {
      varStmt.run(
        productId,
        variantSku(p.slug, v, i),
        v.label,
        v.weight ?? null,
        v.price,
        v.stock,
        v.default ? 1 : 0,
        i
      );
    });

    (p.grinds ?? []).forEach((g, i) => grindStmt.run(productId, g, i));
  }
}

/** A handful of orders so the admin screen is not empty on first run. */
function insertDemoOrders() {
  const variants = db
    .prepare(
      `SELECT v.id, v.label, v.price_cents, p.id AS product_id, p.slug, p.name,
              (SELECT path FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order LIMIT 1) AS image
       FROM product_variants v JOIN products p ON p.id = v.product_id
       WHERE v.is_default = 1`
    )
    .all();
  const bySlug = new Map(variants.map((v) => [v.slug, v]));

  const demo = [
    {
      daysAgo: 9, status: 'delivered', name: 'منة الله شريف', phone: '01012345678',
      gov: 'cairo', address: '٧ شارع البطل أحمد عبد العزيز، المهندسين، الدور الثالث',
      items: [['house-blend', 2, 'حبوب كاملة'], ['mug-gold', 1, null]],
    },
    {
      daysAgo: 6, status: 'shipped', name: 'أحمد الطنطاوي', phone: '01198765432',
      gov: 'alexandria', address: '١٢ شارع صفية زغلول، محرم بك، أمام صيدلية النور',
      items: [['ethiopia-guji', 1, 'في ٦٠'], ['v60-dripper', 1, null], ['brew-scale', 1, null]],
    },
    {
      daysAgo: 4, status: 'packed', name: 'سلمى عبد الرحمن', phone: '01234567890',
      gov: 'giza', address: '٥٤ شارع الهرم، الجيزة، عمارة ٥، شقة ١٢',
      items: [['arabic-cardamom', 2, 'ناعم جدًا (تركي)'], ['cup-set', 1, null]],
    },
    {
      daysAgo: 2, status: 'confirmed', name: 'يوسف كمال', phone: '01055556666',
      gov: 'dakahlia', address: '١٨ شارع الجيش، المنصورة، بجوار مسجد النصر',
      items: [['colombia-huela', 1, 'حبوب كاملة'], ['hand-grinder', 1, null]],
    },
    {
      daysAgo: 1, status: 'pending', name: 'نورهان مصطفى', phone: '01555667788',
      gov: 'luxor', address: '٣ شارع المدينة، الأقصر، خلف معبد الكرنك',
      items: [['yemen-haraz', 1, 'حبوب كاملة'], ['arabic-saffron', 1, 'ناعم (دلّة)']],
    },
    {
      daysAgo: 0, status: 'pending', name: 'كريم فتحي', phone: '01099887766',
      gov: 'cairo', address: '٩ شارع ٩، المعادي، الدور الأرضي',
      items: [['moka-pot', 1, null], ['brazil-cerrado', 2, 'موكا']],
    },
  ];

  const zoneFee = new Map(
    db
      .prepare(
        `SELECT g.slug AS slug, z.fee_cents AS fee
         FROM governorates g JOIN shipping_zones z ON z.id = g.zone_id`
      )
      .all()
      .map((r) => [r.slug, r.fee])
  );
  const govName = new Map(
    db.prepare('SELECT slug, name FROM governorates').all().map((r) => [r.slug, r.name])
  );

  const insertOrder = db.prepare(`
    INSERT INTO orders (order_number, status, customer_name, phone, governorate, governorate_slug,
      address, payment_method, subtotal_cents, shipping_cents, total_cents, item_count, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'cod', ?, ?, ?, ?, ?, ?)
  `);
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, variant_id, product_slug, product_name,
      variant_label, grind_label, unit_price_cents, quantity, line_total_cents, image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertEvent = db.prepare(
    'INSERT INTO order_events (order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?)'
  );

  const now = Date.now();
  demo.forEach((order, idx) => {
    const created = new Date(now - order.daysAgo * 86400000 - idx * 3600000);
    const iso = created.toISOString().replace(/\.\d{3}Z$/, 'Z');
    const monthKey = `${String(created.getUTCFullYear()).slice(2)}${String(created.getUTCMonth() + 1).padStart(2, '0')}`;
    const number = `DL-${monthKey}-${String(idx + 101).padStart(4, '0')}`;

    let subtotal = 0;
    const lines = order.items.map(([slug, qty, grind]) => {
      const v = bySlug.get(slug);
      const lineTotal = v.price_cents * qty;
      subtotal += lineTotal;
      return { v, qty, grind, lineTotal };
    });
    const fee = zoneFee.get(order.gov) ?? 4500;
    const shipping = subtotal >= brand.freeShippingThreshold ? 0 : fee;
    const total = subtotal + shipping;

    const info = insertOrder.run(
      number, order.status, order.name, order.phone, govName.get(order.gov), order.gov,
      order.address, subtotal, shipping, total,
      lines.reduce((n, l) => n + l.qty, 0), iso, iso
    );
    const orderId = info.lastInsertRowid;

    for (const l of lines) {
      insertItem.run(
        orderId, l.v.product_id, l.v.id, l.v.slug, l.v.name, l.v.label, l.grind,
        l.v.price_cents, l.qty, l.lineTotal, l.v.image
      );
    }

    insertEvent.run(orderId, 'pending', 'تم إنشاء الطلب من المتجر', 'customer', iso);
    const flow = ['confirmed', 'packed', 'shipped', 'delivered'];
    const reached = flow.slice(0, Math.max(0, flow.indexOf(order.status) + 1));
    reached.forEach((status, i) => {
      const at = new Date(created.getTime() + (i + 1) * 5 * 3600000).toISOString().replace(/\.\d{3}Z$/, 'Z');
      insertEvent.run(orderId, status, null, 'admin', at);
    });
  });
}

export function seed({ force = false } = {}) {
  migrate();
  if (isSeeded() && !force) return { skipped: true };
  const tx = db.transaction(() => {
    if (force) resetDatabase();
    insertCatalogue();
    insertDemoOrders();
  });
  tx();
  const counts = {
    categories: db.prepare('SELECT COUNT(*) n FROM categories').get().n,
    products: db.prepare('SELECT COUNT(*) n FROM products').get().n,
    variants: db.prepare('SELECT COUNT(*) n FROM product_variants').get().n,
    orders: db.prepare('SELECT COUNT(*) n FROM orders').get().n,
  };
  return { skipped: false, ...counts };
}

const isMain = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isMain) {
  const force = process.argv.includes('--force');
  const result = seed({ force });
  if (result.skipped) {
    console.log('Database already seeded. Use "npm run seed:reset" to rebuild it.');
  } else {
    console.log('Seeded:', result);
  }
}
