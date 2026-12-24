import { Router } from 'express';
import { asyncRoute, badRequest, notFound } from '../lib/http.js';
import { createOrder, getOrder, quote, shippingFor } from '../lib/orders.js';
import { orderLine, orderSummary } from '../lib/serialize.js';
import { brand } from '../seed-data.js';

export const checkout = Router();

/** Authoritative price for whatever is in the browser cart. */
checkout.post(
  '/cart/quote',
  asyncRoute((req, res) => {
    const { items, governorateSlug } = req.body ?? {};
    const result = quote({
      items,
      governorateSlug: governorateSlug || 'cairo',
    });
    res.json(result);
  })
);

checkout.post(
  '/orders',
  asyncRoute((req, res) => {
    const order = createOrder(req.body ?? {});
    res.status(201).json({
      order: { ...orderSummary(order), items: order.items.map(orderLine), events: order.events },
    });
  })
);

/** Order lookup: the phone number is the second factor, so a number alone
 *  cannot be used to read someone else's address. */
checkout.get(
  '/orders/:orderNumber',
  asyncRoute((req, res) => {
    const phone = String(req.query.phone ?? '').replace(/[\s-]/g, '');
    if (!phone) throw badRequest('phone_required', 'أدخل رقم الموبايل المستخدم في الطلب');
    let order;
    try {
      order = getOrder(req.params.orderNumber);
    } catch {
      throw notFound('لم نجد طلبًا بهذا الرقم');
    }
    if (order.phone !== phone) throw notFound('لم نجد طلبًا بهذا الرقم');
    res.json({
      order: {
        ...orderSummary(order),
        items: order.items.map(orderLine),
        events: order.events,
        freeShippingThresholdCents: brand.freeShippingThreshold,
      },
    });
  })
);

checkout.get(
  '/shipping/:slug',
  asyncRoute((req, res) => {
    const gov = shippingFor(req.params.slug);
    res.json({
      governorate: { slug: gov.slug, name: gov.name, zone: gov.zone },
      shippingCents: gov.fee_cents,
      freeShippingThresholdCents: brand.freeShippingThreshold,
    });
  })
);
