/**
 * Text helpers for Arabic search.
 *
 * SQLite has no Arabic-aware collation, so we normalise both the stored text
 * and the user's query before comparing them. That makes "قهوه" find "قهوة",
 * "أثيوبيا" match "اثيوبيا", and "البن" match "بُنّ" without pulling in a
 * tokenizer.
 */

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;

export function normalizeArabic(input = '') {
  return String(input)
    .toLowerCase()
    .replace(TASHKEEL, '')
    .replace(TATWEEL, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Split a normalised query into unique tokens, dropping 1-character noise. */
export function searchTokens(query) {
  return [...new Set(normalizeArabic(query).split(' ').filter((t) => t.length > 1))];
}
