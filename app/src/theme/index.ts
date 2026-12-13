import { Platform, useColorScheme, type ViewStyle } from "react-native";

/**
 * NutriLens design tokens: the "aurora" look.
 *
 * Colours are named by role (Material 3 style), never by hue, so screens say
 * what a colour is for. There is a light and a dark set with identical keys;
 * the app follows the phone's appearance setting. Components read colours
 * through `useTheme()` / `useThemedStyles()`, never by importing a palette.
 */
const light = {
  // Brand / actions (terracotta)
  primary: "#B5532A",
  onPrimary: "#FFFFFF",
  primaryPressed: "#974421",
  primaryContainer: "#F6E3D9",
  onPrimaryContainer: "#6E2E12",
  primaryContainerPressed: "#EFD3C4",
  primaryDisabled: "#E2B8A3",

  // Surfaces. `background` is the solid base under the aurora; `card` is the
  // slightly translucent card that sits on the aurora; `surface` is opaque
  // (inputs, sheets, anything that must not show the glow through).
  background: "#F4EFE9",
  surface: "#FFFFFF",
  card: "rgba(255,255,255,0.88)",
  cardBorder: "rgba(255,255,255,0.9)",
  surfaceVariant: "#F2EEEA",
  onSurface: "#16161A",
  /** Secondary text. 7.3:1 on white. */
  onSurfaceVariant: "#55555E",
  /** Placeholder and tertiary text. 5.3:1 on white. */
  placeholder: "#6B6B74",
  /** Decorative only (inactive dots, disabled icons). Not for text. */
  disabled: "#A3A3AB",

  // Lines
  outline: "#D6D2CE",
  outlineVariant: "#E8E4E0",

  // Inverse (snackbars, one highlighted block per screen)
  inverseSurface: "#1F2023",
  inverseOnSurface: "#FFFFFF",
  inverseOnSurfaceVariant: "#C4C8CF",
  inversePrimary: "#F4A47E",
  /** Warning text on the inverse surface. */
  warningOnInverse: "#FEC84B",

  // Status
  error: "#B42318",
  errorContainer: "#FEE4E2",
  errorStrong: "#7A271A",
  success: "#2F7A4A",
  successContainer: "#E3F3E8",
  /** Water tracking: its own blue, apart from protein's. */
  water: "#1F8AB3",
  waterText: "#17698A",
  waterTrack: "#DCEFF6",
  /** "AI estimate" badge: a soft teal from the aurora, not a warning. */
  aiContainer: "#E3F1EE",
  onAiContainer: "#1D5A53",
  warning: "#B54708",
  warningContainer: "#FBEFD9",
  onWarningContainer: "#8A5A00",

  // Macros: `x` for rings/bars, `xText` for labels, `xTrack` for empty track.
  protein: "#2F7FC8",
  proteinText: "#2367A8",
  proteinTrack: "#DCE9F6",
  carbs: "#D08F1F",
  carbsText: "#8A5A00",
  carbsTrack: "#F7E9CC",
  fat: "#7C55E0",
  fatText: "#6D3FC0",
  fatTrack: "#E9E1FB",

  // Meal-type accents (filled circles with white icons)
  breakfast: "#A86F1C",
  lunch: "#B5532A",
  dinner: "#6B4FC4",
  snack: "#1E7F70",
  onMealAccent: "#FFFFFF",

  // Chrome
  navBar: "rgba(255,255,255,0.94)",
  navBorder: "rgba(22,22,26,0.06)",
  navActive: "#F1E3DA",
  onNavActive: "#7E3719",
  chipBar: "rgba(255,255,255,0.55)",

  // Aurora background: a vertical base gradient plus three soft glows.
  auroraBase: ["#F4EFE9", "#EEEAF2"] as readonly [string, string],
  auroraGlows: ["rgba(240,160,100,0.55)", "rgba(110,196,186,0.55)", "rgba(150,140,230,0.42)"] as readonly [string, string, string],

  // Camera
  camera: "#000000",
  /** Icons and text drawn over the live camera feed: always white. */
  onCamera: "#FFFFFF",
  scrim: "rgba(17,24,39,0.42)",
  scrimBorder: "rgba(255,255,255,0.22)",
};

export type ThemeColors = { [K in keyof typeof light]: (typeof light)[K] extends readonly string[] ? (typeof light)[K] : string };

const dark: ThemeColors = {
  primary: "#E07A4F",
  onPrimary: "#1A0D06",
  primaryPressed: "#C9683F",
  primaryContainer: "#3A2419",
  onPrimaryContainer: "#F7B394",
  primaryContainerPressed: "#4A2E20",
  primaryDisabled: "#6B4433",

  background: "#0A1520",
  surface: "#17191D",
  card: "rgba(18,20,24,0.86)",
  cardBorder: "rgba(255,255,255,0.06)",
  surfaceVariant: "#23262B",
  onSurface: "#F5F5F7",
  onSurfaceVariant: "#B4B8BF",
  placeholder: "#9499A1",
  disabled: "#5C6068",

  outline: "#3A3E45",
  outlineVariant: "#2A2D33",

  inverseSurface: "#F5F5F7",
  inverseOnSurface: "#16161A",
  inverseOnSurfaceVariant: "#55555E",
  inversePrimary: "#B5532A",
  warningOnInverse: "#8A5A00",

  error: "#F97066",
  errorContainer: "#3D1A17",
  errorStrong: "#FDA29B",
  success: "#6FCF97",
  successContainer: "rgba(111,207,151,0.16)",
  water: "#4FB3D9",
  waterText: "#8FD3EC",
  waterTrack: "rgba(79,179,217,0.18)",
  aiContainer: "rgba(38,128,140,0.24)",
  onAiContainer: "#8FD6CC",
  warning: "#FDB022",
  warningContainer: "rgba(232,176,74,0.16)",
  onWarningContainer: "#F2C26B",

  protein: "#5AA2E6",
  proteinText: "#7DB4EA",
  proteinTrack: "rgba(90,162,230,0.2)",
  carbs: "#E8B04A",
  carbsText: "#F2C26B",
  carbsTrack: "rgba(232,176,74,0.2)",
  fat: "#A98BF8",
  fatText: "#B49AFA",
  fatTrack: "rgba(169,139,248,0.2)",

  breakfast: "#A86F1C",
  lunch: "#B5532A",
  dinner: "#6B4FC4",
  snack: "#1E7F70",
  onMealAccent: "#FFFFFF",

  navBar: "rgba(44,46,52,0.94)",
  navBorder: "rgba(255,255,255,0.06)",
  navActive: "rgba(255,255,255,0.14)",
  onNavActive: "#FFFFFF",
  chipBar: "rgba(255,255,255,0.06)",

  auroraBase: ["#0E2433", "#0A1520"],
  auroraGlows: ["rgba(201,120,52,0.55)", "rgba(38,128,140,0.55)", "rgba(46,78,150,0.5)"],

  camera: "#000000",
  onCamera: "#FFFFFF",
  scrim: "rgba(0,0,0,0.5)",
  scrimBorder: "rgba(255,255,255,0.22)",
};

export const palettes = { light: light as ThemeColors, dark };
export type ColorSchemeName = keyof typeof palettes;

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
  lg: 22, // tiles, small cards
  xl: 32, // cards, sheets, hero cards
  full: 999, // buttons, pills
} as const;

const shadow = (level: number, androidElevation: number): ViewStyle =>
  Platform.select<ViewStyle>({
    android: { elevation: androidElevation },
    default: {
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: level },
      shadowOpacity: 0.06 + level * 0.02,
      shadowRadius: level * 4,
    },
  }) ?? {};

/** Aurora cards are flat; use depth only for floating chrome (nav, snackbars). */
export const elevation = {
  level0: {} as ViewStyle,
  level1: shadow(1, 1),
  level2: shadow(2, 3),
  level3: shadow(4, 6),
} as const;

/** Minimum touch target (Material: 48 dp). */
export const touchTarget = 48;

/**
 * Body: DM Sans. Display (headings, big numbers): Outfit, a geometric face
 * with clear figures. One file per weight: Android ignores fontWeight on
 * custom fonts, so weight is chosen by family name. Loaded in app/_layout.tsx.
 */
export const fonts = {
  regular: "DMSans_400Regular",
  medium: "DMSans_500Medium",
  semibold: "DMSans_600SemiBold",
  bold: "DMSans_700Bold",
  displayMedium: "Outfit_500Medium",
  display: "Outfit_600SemiBold",
  displayBold: "Outfit_700Bold",
  displayHeavy: "Outfit_800ExtraBold",
} as const;

/** Type roles (Material 3 scale, trimmed to what the app uses). Sizes are sp. */
export const type = {
  headlineLarge: { fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 42 },
  headline: { fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
  title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
  titleSmall: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodySmall: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  /** Hero numbers (calories). Tabular so digits don't jitter as they change. */
  number: { fontFamily: fonts.displayHeavy, fontSize: 48, lineHeight: 56, fontVariant: ["tabular-nums"] as const },
} as const;

/** Motion. Enter slower than exit; springs for things the finger moves. */
export const motion = {
  /** Card entrance: fade + rise, staggered by `stagger` per card. */
  enterDuration: 420,
  enterOffset: 16,
  stagger: 60,
  pressScale: 0.97,
  /** One full aurora drift cycle. Slow enough to read as ambient. */
  auroraCycle: 14000,
} as const;

/** The active colour scheme. Falls back to light when the OS reports none. */
export const useColorSchemeName = (): ColorSchemeName => (useColorScheme() === "dark" ? "dark" : "light");

export const useTheme = () => {
  const scheme = useColorSchemeName();
  return { scheme, isDark: scheme === "dark", colors: palettes[scheme] };
};

type StyleFactory<T> = (colors: ThemeColors) => T;
const styleCache = new WeakMap<StyleFactory<unknown>, Partial<Record<ColorSchemeName, unknown>>>();

/**
 * Styles that depend on colours: define `const createStyles = (colors) =>
 * StyleSheet.create({...})` at module level, then call
 * `useThemedStyles(createStyles)` in the component. Built once per scheme.
 */
export function useThemedStyles<T>(factory: StyleFactory<T>): T {
  const scheme = useColorSchemeName();
  let entry = styleCache.get(factory as StyleFactory<unknown>);
  if (!entry) {
    entry = {};
    styleCache.set(factory as StyleFactory<unknown>, entry);
  }
  if (!entry[scheme]) entry[scheme] = factory(palettes[scheme]);
  return entry[scheme] as T;
}
