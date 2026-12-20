/**
 * Shared vibrant Islamic jewel-toned design system for SeHletmo.
 * Supports luminous light mode and deep midnight-emerald dark mode
 * without requiring extra native dependencies.
 */

export const PALETTE = {
  emerald: '#059669',
  emeraldDeep: '#022C22',
  emeraldForest: '#064E3B',
  teal: '#0D9488',
  tealBright: '#14B8A6',
  tealSoft: '#2DD4BF',
  gold: '#D97706',
  goldBright: '#F59E0B',
  goldCream: '#FDE68A',
  indigo: '#4F46E5',
  indigoSoft: '#818CF8',
  sapphire: '#2563EB',
  sky: '#0284C7',
  crimson: '#DC2626',
  rose: '#E11D48',
  violet: '#7C3AED',
};

export const CATEGORY_COLOR_MAP = {
  cat_aqeedah: '#0D9488',
  cat_manhaj: '#4F46E5',
  cat_tafsir: '#059669',
  cat_hadith: '#D97706',
  cat_fiqh: '#2563EB',
  cat_khutbah: '#DC2626',
  cat_silte: '#0284C7',
  cat_tazkiyah: '#E11D48',
  cat_occasions: '#7C3AED',
  cat_seerah: '#EA580C',
};

export function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || '#0D9488').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(13, 148, 136, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getCategoryColor(categoryId, fallback = PALETTE.teal) {
  return CATEGORY_COLOR_MAP[categoryId] || fallback;
}

export function getThemeTokens(isDark) {
  return isDark
    ? {
        bg: '#08111B',
        bgElevated: '#101D2C',
        bgSoft: '#16273A',
        bgTealTint: '#0B2B29',
        bgGoldTint: '#2B200B',
        border: '#203247',
        borderStrong: '#2D4561',
        text: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        primary: '#14B8A6',
        primaryStrong: '#2DD4BF',
        gold: '#FBBF24',
        goldBg: '#2C210C',
        cardShadow: {
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.28,
          shadowRadius: 12,
          elevation: 5,
        },
      }
    : {
        bg: '#F3F7F6',
        bgElevated: '#FFFFFF',
        bgSoft: '#EBF3F1',
        bgTealTint: '#ECFDF5',
        bgGoldTint: '#FFFBEB',
        border: '#DCE7E4',
        borderStrong: '#C5D8D3',
        text: '#0F172A',
        textSecondary: '#334155',
        textMuted: '#64748B',
        primary: '#0D9488',
        primaryStrong: '#0F766E',
        gold: '#D97706',
        goldBg: '#FEF3C7',
        cardShadow: {
          shadowColor: '#0F766E',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 10,
          elevation: 3,
        },
      };
}
