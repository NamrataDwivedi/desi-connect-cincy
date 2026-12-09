export const Colors = {
  // Brand Palette - Warm Saffron, Marigold & Peacock Teal
  primary: '#D9531E', // Deep Saffron
  primaryDark: '#B33F12',
  primaryLight: '#FFF1E8',
  secondary: '#0F766E', // Peacock Teal
  secondaryLight: '#CCFBF1',
  gold: '#D97706', // Marigold Gold (Festive & Boosted)
  goldLight: '#FEF3C7',
  whatsapp: '#16A34A',
  whatsappDark: '#15803D',
  whatsappLight: '#DCFCE7',

  // Surfaces (Android-first Material-inspired tonal hierarchy)
  background: '#FFFBF5',
  surface: '#FFFFFF',
  surfaceAlt: '#F8F4EE',
  border: '#E7E0D6',
  borderLight: '#F1ECE4',

  // Typography
  text: '#1C1917',
  textSecondary: '#57534E',
  textMuted: '#78716C',
  textOnPrimary: '#FFFFFF',

  // Semantic
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#B91C1C',
  dangerBg: '#FEE2E2',
  info: '#0369A1',
  infoBg: '#E0F2FE',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const AndroidElevation = {
  card: {
    elevation: 2,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  raised: {
    elevation: 4,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
} as const;
