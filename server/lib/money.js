/** Money is integer piastres everywhere; formatting happens at the edges. */

export const FREE_SHIPPING_THRESHOLD = 90000; // 900.00 EGP

export function formatEGP(piastres) {
  const value = piastres / 100;
  const hasFraction = piastres % 100 !== 0;
  return `${value.toLocaleString('en-EG', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })} ج.م`;
}

export function toPiastres(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}
