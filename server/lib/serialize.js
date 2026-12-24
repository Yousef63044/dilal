/** Row -> API shape. Keeps SQL columns out of the JSON contract. */

export function productCard(row) {
  const notes = safeJson(row.tasting_notes, []);
  const price = row.min_price_cents ?? row.base_price_cents;
  const maxPrice = row.max_price_cents ?? price;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    category: { slug: row.category_slug, name: row.category_name },
    priceCents: price,
    maxPriceCents: maxPrice,
    compareAtCents: row.compare_at_cents ?? null,
    currency: 'EGP',
    image: row.image,
    imageThumb: row.thumb ?? row.image,
    tastingNotes: notes,
    roastLevel: row.roast_level,
    rating: row.rating,
    ratingCount: row.rating_count,
    inStock: (row.stock ?? 0) > 0,
    lowStock: (row.stock ?? 0) > 0 && row.stock <= 5,
    stock: row.stock ?? 0,
    defaultVariantId: row.default_variant_id ?? null,
    isFeatured: Boolean(row.is_featured),
    isOnSale: Boolean(row.compare_at_cents && row.compare_at_cents > price),
  };
}

export function productDetail(row, images, variants, grinds, related) {
  const base = productCard(row);
  return {
    ...base,
    description: row.description,
    story: row.story,
    origin: row.origin,
    process: row.process,
    altitude: row.altitude,
    brewRecipe: safeJson(row.brew_recipe, null),
    images: images.map((i) => ({ path: i.path, thumb: i.thumb, alt: i.alt })),
    variants: variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      label: v.label,
      weightG: v.weight_g,
      priceCents: v.price_cents,
      stock: v.stock,
      isDefault: Boolean(v.is_default),
      inStock: v.stock > 0,
    })),
    grinds: grinds.map((g) => g.label),
    related,
  };
}

export function orderSummary(row) {
  return {
    orderNumber: row.order_number,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customer: { name: row.customer_name, phone: row.phone, email: row.email },
    governorate: { slug: row.governorate_slug, name: row.governorate },
    address: row.address,
    notes: row.notes,
    paymentMethod: row.payment_method,
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    itemCount: row.item_count,
  };
}

export function orderLine(row) {
  return {
    id: row.id,
    productSlug: row.product_slug,
    name: row.product_name,
    variantLabel: row.variant_label,
    grind: row.grind_label,
    unitPriceCents: row.unit_price_cents,
    quantity: row.quantity,
    lineTotalCents: row.line_total_cents,
    image: row.image,
  };
}

export function safeJson(value, fallback) {
  if (value === null || value === undefined) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
