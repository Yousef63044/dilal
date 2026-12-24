/** Thin fetch wrapper: one place for JSON parsing and API error messages. */

const BASE = import.meta.env.VITE_API_BASE ?? '';

export class ApiError extends Error {
  constructor(status, payload) {
    super(payload?.error?.message || 'تعذّر إتمام الطلب');
    this.status = status;
    this.code = payload?.error?.code || 'error';
    this.details = payload?.error?.details ?? null;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    signal,
    credentials: 'same-origin',
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) throw new ApiError(res.status, payload);
  return payload;
}

export const api = {
  meta: () => request('/api/meta'),
  categories: () => request('/api/categories'),
  products: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') qs.set(key, value);
    });
    return request(`/api/products?${qs.toString()}`);
  },
  product: (slug) => request(`/api/products/${encodeURIComponent(slug)}`),
  suggest: (q) => request(`/api/search/suggest?q=${encodeURIComponent(q)}`),
  quote: (payload) => request('/api/cart/quote', { method: 'POST', body: payload }),
  createOrder: (payload) => request('/api/orders', { method: 'POST', body: payload }),
  order: (number, phone) =>
    request(`/api/orders/${encodeURIComponent(number)}?phone=${encodeURIComponent(phone)}`),

  admin: {
    session: () => request('/api/admin/session'),
    login: (password) => request('/api/admin/login', { method: 'POST', body: { password } }),
    logout: () => request('/api/admin/logout', { method: 'POST' }),
    orders: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      return request(`/api/admin/orders?${qs.toString()}`);
    },
    order: (number) => request(`/api/admin/orders/${encodeURIComponent(number)}`),
    updateStatus: (number, status, note) =>
      request(`/api/admin/orders/${encodeURIComponent(number)}`, {
        method: 'PATCH',
        body: { status, note },
      }),
    stats: () => request('/api/admin/stats'),
  },
};
