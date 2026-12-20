/**
 * Kohra Design System Tokens — "Calm Highway Folk"
 * Crafted with ui-design skills (color-system, typography-scale, spacing-system,
 * visual-hierarchy, von-restorff-effect, illustration-style).
 *
 * Calm off-white parchment base paired with Indian truck-art highlights
 * (peacock teal, marigold saffron, sindoor vermilion, sky cobalt).
 */

export const Colors = {
  // Calm Off-White Neutrals (low glare for night / early-morning fog drives)
  canvas: '#F7F3EB',        // Warm ivory parchment — main background
  surface: '#FFFDF8',       // Soft chalk white — cards & modals
  surfaceMuted: '#EFE9DC',  // Aged cotton — subtle pills & inset boxes
  surfaceDeep: '#E4DAC6',   // Border sand — dividers & track grooves
  border: '#D9CEB8',        // Crisp hairline border

  // Ink Scale (WCAG AA+ contrast on off-white)
  ink: '#1F2421',           // ~14.2:1 on canvas
  inkSecondary: '#4D554F',  // ~6.8:1 on canvas
  inkTertiary: '#6A716B',   // ~4.6:1 on canvas
  inkInverse: '#FFFDF8',

  // Peacock / Truck Teal (from uploaded truck art panels — calm structural brand hue)
  teal: '#1C7C6B',
  tealDark: '#125348',
  tealSoft: '#E2F1ED',
  tealBorder: '#9EC9BF',

  // Marigold / Saffron Ochre (chevron safety stripes, fog caution, lotus trim)
  marigold: '#D98A16',
  marigoldBright: '#F0B429',
  marigoldDark: '#8A5406',
  marigoldSoft: '#FBF0D9',
  marigoldBorder: '#E9C98A',

  // Vermilion / Sindoor Red — RESERVED (Von Restorff Effect)
  // Used primarily for the central Report Incident/Fog button & critical hazard pins
  vermilion: '#C7432B',
  vermilionDark: '#8E2A18',
  vermilionSoft: '#FBEAE6',
  vermilionBorder: '#E5B0A5',

  // Sky / Truck Cobalt (walkie-talkie radio, call mode, scalloped trim)
  cobalt: '#236B9E',
  cobaltDark: '#17486B',
  cobaltSoft: '#E4EFF7',
  cobaltBorder: '#A6C7DF',

  // Semantic aliases
  safe: '#1C7C6B',
  caution: '#D98A16',
  danger: '#C7432B',
  info: '#236B9E',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const Typography = {
  display: {
    fontSize: 30,
    fontWeight: '800' as const,
    letterSpacing: -0.6,
    lineHeight: 36,
    color: Colors.ink,
  },
  heroMetric: {
    fontSize: 36,
    fontWeight: '800' as const,
    letterSpacing: -0.8,
    lineHeight: 40,
    fontVariant: ['tabular-nums' as const],
    color: Colors.ink,
  },
  heading: {
    fontSize: 20,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
    lineHeight: 26,
    color: Colors.ink,
  },
  subheading: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
    color: Colors.ink,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 22,
    color: Colors.ink,
  },
  bodyMuted: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
    color: Colors.inkSecondary,
  },
  // Stenciled Indian truck-art style label ("BLOW HORN", "STOP", "NH-44")
  stencil: {
    fontSize: 11,
    fontWeight: '800' as const,
    letterSpacing: 1.1,
    textTransform: 'uppercase' as const,
    color: Colors.tealDark,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
    color: Colors.inkTertiary,
  },
};

export const Shadows = {
  card: {
    shadowColor: '#1F2421',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  hero: {
    shadowColor: '#125348',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.10,
    shadowRadius: 16,
    elevation: 5,
  },
  reportBtn: {
    shadowColor: '#8E2A18',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 10,
  },
};
