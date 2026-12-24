import { Router } from 'express';
import { db } from '../db.js';
import { brand, shippingZones } from '../seed-data.js';
import { normalizeArabic, searchTokens } from '../lib/arabic.js';
import { asyncRoute, intParam, notFound } from '../lib/http.js';
import { productCard, productDetail, safeJson } from '../lib/serialize.js';

export const catalogue = Router();

const CARD_SQL = `
  SELECT p.*, c.slug AS category_slug, c.name AS category_name,
    (SELECT i.path  FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order LIMIT 1) AS image,
    (SELECT i.thumb FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order LIMIT 1) AS thumb,
    (SELECT MIN(v.price_cents) FROM product_variants v WHERE v.product_id = p.id) AS min_price_cents,
    (SELECT MAX(v.price_cents) FROM product_variants v WHERE v.product_id = p.id) AS max_price_cents,
    (SELECT SUM(v.stock)       FROM product_variants v WHERE v.product_id = p.id) AS stock,
    (SELECT v.id FROM product_variants v WHERE v.product_id = p.id
       ORDER BY v.is_default DESC, v.sort_order LIMIT 1) AS default_variant_id
  FROM products p JOIN categories c ON c.id = p.category_id
`;

const SORTS = {
  featured: 'p.is_featured DESC, p.id ASC',
  newest: 'p.created_at DESC, p.id DESC',
  'price-asc': 'min_price_cents ASC, p.id ASC',
  'price-desc': 'min_price_cents DESC, p.id ASC',
  rating: 'p.rating DESC, p.rating_count DESC',
};

catalogue.get('/meta', (req, res) => {
  res.json({
    brand: {
      name: brand.name,
      latin: brand.latin,
      tagline: brand.tagline,
      promise: brand.promise,
      email: brand.email,
      phone: brand.phone,
      address: brand.address,
      freeShippingThresholdCents: brand.freeShippingThreshold,
    },
    shippingZones: shippingZones.map((z) => ({ code: z.code, name: z.name, feeCents: z.fee })),
    governorates: db
      .prepare(
        `SELECT g.slug, g.name, z.code AS zone, z.fee_cents
         FROM governorates g JOIN shipping_zones z ON z.id = g.zone_id
         ORDER BY g.id`
      )
      .all()
      .map((g) => ({ slug: g.slug, name: g.name, zone: g.zone, shippingCents: g.fee_cents })),
  });
});

catalogue.get('/categories', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.slug, c.name, c.tagline, c.description, c.image,
         (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c ORDER BY c.sort_order`
    )
    .all();
  res.json({
    categories: rows.map((c) => ({
      slug: c.slug,
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      image: c.image,
      productCount: c.product_count,
    })),
  });
});

catalogue.get(
  '/products',
  asyncRoute((req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const sort = SORTS[req.query.sort] ? req.query.sort : 'featured';
    const page = intParam(req.query.page, { fallback: 1, min: 1, max: 500 });
    const limit = intParam(req.query.limit, { fallback: 12, min: 1, max: 48 });
    const featuredOnly = req.query.featured === '1';

    const where = ['p.is_active = 1'];
    const params = [];

    if (category) {
      where.push('c.slug = ?');
      params.push(category);
    }
    if (featuredOnly) where.push('p.is_featured = 1');

    const tokens = searchTokens(q);
    for (const token of tokens) {
      where.push('p.search_blob LIKE ?');
      params.push(`%${token}%`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const total = db
      .prepare(`SELECT COUNT(*) AS n FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`)
      .get(...params).n;

    const rows = db
      .prepare(`${CARD_SQL} ${whereSql} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`)
      .all(...params, limit, (page - 1) * limit);

    const facets = db
      .prepare(
        `SELECT c.slug, c.name, COUNT(p.id) AS n
         FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
         GROUP BY c.id ORDER BY c.sort_order`
      )
      .all();

    res.json({
      items: rows.map(productCard),
      page,
      pageSize: limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      sort,
      query: q,
      normalizedQuery: normalizeArabic(q),
      facets: {
        categories: facets.map((f) => ({ slug: f.slug, name: f.name, count: f.n })),
      },
    });
  })
);

catalogue.get(
  '/products/:slug',
  asyncRoute((req, res) => {
    const row = db.prepare(`${CARD_SQL} WHERE p.slug = ? AND p.is_active = 1`).get(req.params.slug);
    if (!row) throw notFound('المنتج غير موجود');

    const images = db
      .prepare('SELECT path, thumb, alt FROM product_images WHERE product_id = ? ORDER BY sort_order')
      .all(row.id);
    const variants = db
      .prepare('SELECT * FROM product_variants WHERE product_id = ? ORDER BY sort_order')
      .all(row.id);
    const grinds = db
      .prepare('SELECT label FROM grind_options WHERE product_id = ? ORDER BY sort_order')
      .all(row.id);

    const related = db
      .prepare(
        `${CARD_SQL} WHERE p.is_active = 1 AND p.id != ? AND p.category_id = ?
         ORDER BY p.is_featured DESC, p.id LIMIT 4`
      )
      .all(row.id, row.category_id)
      .map(productCard);

    res.json({ product: productDetail(row, images, variants, grinds, related) });
  })
);

/** Full-text-ish search suggestions used by the header search field. */
catalogue.get(
  '/search/suggest',
  asyncRoute((req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
    const tokens = searchTokens(q);
    if (tokens.length === 0) return res.json({ suggestions: [] });
    const where = tokens.map(() => 'search_blob LIKE ?').join(' AND ');
    const rows = db
      .prepare(
        `SELECT slug, name, subtitle FROM products
         WHERE is_active = 1 AND ${where} ORDER BY is_featured DESC, id LIMIT 6`
      )
      .all(...tokens.map((t) => `%${t}%`));
    res.json({ suggestions: rows });
  })
);

export { safeJson };
