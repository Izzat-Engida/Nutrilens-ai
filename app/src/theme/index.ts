import { Platform, type ViewStyle } from "react-native";

/**
 * NutriLens design tokens.
 *
 * Colours are named by role (Material 3 style), never by hue, so screens say
 * what a colour is for. Light theme only for now (app.json pins light mode).
 */
export const colors = {
  // Brand / actions
  primary: "#0071E3",
  onPrimary: "#FFFFFF",
  primaryContainer: "#EAF4FF",
  onPrimaryContainer: "#003A75",
  primaryDisabled: "#93C5FD",

  // Surfaces
  background: "#F5F5F7",
  surface: "#FFFFFF",
  surfaceVariant: "#F3F4F6",
  onSurface: "#111827",
  /** Secondary text. 7:1 on white, 6.6:1 on background. */
  onSurfaceVariant: "#4B5563",
  /** Placeholder and tertiary text. 4.8:1 on white. */
  placeholder: "#6B7280",
  /** Decorative only (inactive dots, disabled icons). Not for text. */
  disabled: "#9CA3AF",

  // Lines
  outline: "#D1D5DB",
  outlineVariant: "#E5E7EB",

  // Inverse (dark cards, snackbars)
  inverseSurface: "#1F2937",
  inverseOnSurface: "#FFFFFF",
  inverseOnSurfaceVariant: "#C4CDD9",
  inversePrimary: "#9CCBFF",

  // Status
  error: "#B42318",
  errorContainer: "#FEE4E2",
  errorStrong: "#7A271A",
  success: "#067647",
  warning: "#B54708",
  warningOnDark: "#FEC84B",

  // Camera
  camera: "#000000",
  scrim: "rgba(17,24,39,0.42)",
  scrimBorder: "rgba(255,255,255,0.22)",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** Corner radii. Circles use half their own size instead. */
export const radius = {
  sm: 8, // chips, small controls
  md: 12, // inputs, list rows, inner tiles
  lg: 16, // cards
  xl: 28, // sheets, large hero cards
  full: 999, // buttons, pills
} as const;

const shadow = (level: number, androidElevation: number): ViewStyle =>
  Platform.select<ViewStyle>({
    android: { elevation: androidElevation },
    default: {
      shadowColor: "#111827",
      shadowOffset: { width: 0, height: level },
      shadowOpacity: 0.06 + level * 0.02,
      shadowRadius: level * 4,
    },
  }) ?? {};

/** Use sparingly: cards sit on the grey background and rarely need depth. */
export const elevation = {
  level0: {} as ViewStyle,
  level1: shadow(1, 1),
  level2: shadow(2, 3),
  level3: shadow(4, 6),
} as const;

/** Minimum touch target (Material: 48 dp). */
export const touchTarget = 48;

/**
 * Inter, one file per weight: Android ignores fontWeight on custom fonts, so
 * weight is chosen by family name. Loaded in app/_layout.tsx.
 */
export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

/** Type roles (Material 3 scale, trimmed to what the app uses). Sizes are sp. */
export const type = {
  headlineLarge: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 40 },
  headline: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36 },
  title: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 28 },
  titleSmall: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodySmall: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  /** Hero numbers (calories). Tabular so digits don't jitter as they change. */
  number: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 48, fontVariant: ["tabular-nums"] as const },
} as const;

export const theme = { colors, spacing, radius, elevation, touchTarget, fonts, type };
export default theme;
