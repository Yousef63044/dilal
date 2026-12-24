/** Small helpers shared by the route modules. */

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (code, message, details) => new ApiError(400, code, message, details);
export const notFound = (message = 'العنصر غير موجود') => new ApiError(404, 'not_found', message);

/** Wrap an async handler so thrown errors reach the error middleware. */
export const asyncRoute = (fn) => (req, res, next) => {
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === 'function') out.catch(next);
  } catch (err) {
    next(err);
  }
};

/** Read an integer query parameter inside a range. */
export function intParam(value, { fallback, min, max }) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

export function requireString(value, field, { min = 1, max = 2000 } = {}) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min) {
    throw badRequest('invalid_field', `الحقل «${field}» مطلوب`, { field });
  }
  if (text.length > max) {
    throw badRequest('invalid_field', `الحقل «${field}» أطول من المسموح`, { field });
  }
  return text;
}
