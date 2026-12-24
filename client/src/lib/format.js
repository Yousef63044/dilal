/** Money, dates and labels. Latin digits with Arabic grouping, Egyptian style. */

const currency = new Intl.NumberFormat('en-EG', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function money(piastres) {
  const value = (piastres ?? 0) / 100;
  const hasFraction = piastres % 100 !== 0;
  const formatted = new Intl.NumberFormat('en-EG', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
  return `${formatted} ج.م`;
}

export const moneyShort = (piastres) => `${currency.format((piastres ?? 0) / 100)} ج.م`;

export function dateLong(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function dateTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const STATUS = {
  pending: { label: 'بانتظار التأكيد', tone: 'warn', step: 0 },
  confirmed: { label: 'تم التأكيد', tone: 'info', step: 1 },
  packed: { label: 'قيد التجهيز', tone: 'info', step: 2 },
  shipped: { label: 'تم الشحن', tone: 'brand', step: 3 },
  delivered: { label: 'تم التوصيل', tone: 'ok', step: 4 },
  canceled: { label: 'ملغي', tone: 'danger', step: -1 },
};

export const STATUS_FLOW = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

export const ROAST = {
  light: { label: 'فاتح', level: 1 },
  'medium-light': { label: 'فاتح إلى وسط', level: 2 },
  medium: { label: 'وسط', level: 3 },
  'medium-dark': { label: 'وسط غامق', level: 4 },
  dark: { label: 'غامق', level: 5 },
};

export function estimatedDelivery(iso) {
  const from = iso ? new Date(iso) : new Date();
  const to = new Date(from.getTime() + 3 * 86400000);
  return `من ${dateLong(from.toISOString())} إلى ${dateLong(to.toISOString())}`;
}
