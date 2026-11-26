// Text utilities implementing FR-APP-41 (Arabic search ignores diacritics / tashkeel)

export const normalizeArabic = (text) => {
  if (!text) return '';
  return text
    // Remove Arabic diacritics (fatha, damma, kasra, sukun, shaddah, tanween, etc.)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    // Normalize alefs
    .replace(/[إأآٱ]/g, 'ا')
    // Normalize ya / alef maqsura
    .replace(/ى/g, 'ي')
    // Normalize taa marbuta
    .replace(/ة/g, 'ه')
    // Remove tatweel (kashida)
    .replace(/\u0640/g, '')
    .trim()
    .toLowerCase();
};

export const normalizeSearchText = (text) => {
  if (!text) return '';
  return normalizeArabic(text)
    .toLowerCase()
    .trim();
};

export const formatDuration = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0 min';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return `${h}h ${remM}m`;
  }
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export const formatTimeSeconds = (secs) => {
  if (isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};
