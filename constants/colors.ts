const accent = "#0A84FF";
const accentLight = "#409CFF";

type BlurTint =
  | "systemUltraThinMaterialDark"
  | "systemThinMaterialDark"
  | "systemMaterialDark"
  | "systemUltraThinMaterialLight"
  | "systemThinMaterialLight"
  | "systemMaterialLight"
  | "systemUltraThinMaterial"
  | "systemThinMaterial"
  | "systemMaterial";
type BlurBarTint = "light" | "dark";

export interface ColorPalette {
  background: string;
  gradientTop: string;
  gradientMid: string;
  gradientBottom: string;
  card: string;
  surface: string;
  surfaceLight: string;
  glassBg: string;
  glassBorder: string;
  glassBorderStrong: string;
  glassHighlight: string;
  glassSeparator: string;
  systemFill: string;
  border: string;
  borderLight: string;
  accent: string;
  accentLight: string;
  accentDim: string;
  accentGlass: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  success: string;
  warning: string;
  error: string;
  errorDim: string;
  errorGlass: string;
  isDark: boolean;
  blurTintUltraThin: BlurTint;
  blurTintThin: BlurTint;
  blurTintRegular: BlurTint;
  blurTintBar: BlurBarTint;
}

export const DarkColors: ColorPalette = {
  background: "#000000",
  gradientTop: "#000000",
  gradientMid: "#000000",
  gradientBottom: "#000000",

  card: "#1C1C1E",
  surface: "#2C2C2E",
  surfaceLight: "#3A3A3C",

  glassBg: "rgba(255, 255, 255, 0.07)",
  glassBorder: "rgba(255, 255, 255, 0.18)",
  glassBorderStrong: "rgba(255, 255, 255, 0.28)",
  glassHighlight: "rgba(255, 255, 255, 0.12)",
  glassSeparator: "rgba(255, 255, 255, 0.08)",

  systemFill: "rgba(120, 120, 128, 0.36)",

  border: "rgba(84, 84, 88, 0.65)",
  borderLight: "rgba(84, 84, 88, 0.36)",

  accent,
  accentLight,
  accentDim: "rgba(10, 132, 255, 0.18)",
  accentGlass: "rgba(10, 132, 255, 0.25)",

  text: "#FFFFFF",
  textSecondary: "rgba(235, 235, 245, 0.6)",
  textTertiary: "rgba(235, 235, 245, 0.3)",

  success: "#30D158",
  warning: "#FFD60A",
  error: "#FF453A",
  errorDim: "rgba(255, 69, 58, 0.15)",
  errorGlass: "rgba(255, 69, 58, 0.20)",

  isDark: true as const,
  blurTintUltraThin: "systemUltraThinMaterialDark" as const,
  blurTintThin: "systemThinMaterialDark" as const,
  blurTintRegular: "systemMaterialDark" as const,
  blurTintBar: "dark" as const,
};

export const LightColors: ColorPalette = {
  background: "#FFFFFF",
  gradientTop: "#FFFFFF",
  gradientMid: "#FFFFFF",
  gradientBottom: "#FFFFFF",

  card: "#FFFFFF",
  surface: "#F8F8F8",
  surfaceLight: "#E5E5EA",

  glassBg: "rgba(0, 0, 0, 0.04)",
  glassBorder: "rgba(0, 0, 0, 0.10)",
  glassBorderStrong: "rgba(0, 0, 0, 0.18)",
  glassHighlight: "rgba(0, 0, 0, 0.06)",
  glassSeparator: "rgba(0, 0, 0, 0.06)",

  systemFill: "rgba(60, 60, 67, 0.18)",

  border: "rgba(60, 60, 67, 0.29)",
  borderLight: "rgba(60, 60, 67, 0.18)",

  accent,
  accentLight,
  accentDim: "rgba(10, 132, 255, 0.12)",
  accentGlass: "rgba(10, 132, 255, 0.18)",

  text: "#000000",
  textSecondary: "rgba(60, 60, 67, 0.6)",
  textTertiary: "rgba(60, 60, 67, 0.3)",

  success: "#34C759",
  warning: "#FF9500",
  error: "#FF3B30",
  errorDim: "rgba(255, 59, 48, 0.10)",
  errorGlass: "rgba(255, 59, 48, 0.12)",

  isDark: false,
  blurTintUltraThin: "systemUltraThinMaterialLight",
  blurTintThin: "systemThinMaterialLight",
  blurTintRegular: "systemMaterialLight",
  blurTintBar: "light",
};

export type AppearanceMode = "system" | "light" | "dark";
export type ResolvedAppearance = "light" | "dark";

export function isAppearanceMode(value: unknown): value is AppearanceMode {
  return value === "system" || value === "light" || value === "dark";
}

export function parseSavedAppearance(value: unknown): AppearanceMode {
  return isAppearanceMode(value) ? value : "system";
}

export function resolveAppearance(
  appearance: AppearanceMode,
  systemColorScheme: string | null | undefined,
): ResolvedAppearance {
  if (appearance === "system") {
    return systemColorScheme === "light" ? "light" : "dark";
  }
  return appearance;
}

export function getColors(appearance: ResolvedAppearance): ColorPalette {
  return appearance === "light" ? LightColors : DarkColors;
}

/** Parses a 6-digit hex color string into its RGB integer components. */
function hexToRgbComponents(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(hex);
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

/** Formats a 6-digit hex color as an `rgba(...)` string with the given alpha (0–1). */
export function hexToRgba(hex: string, alpha: number): string {
  const c = hexToRgbComponents(hex);
  if (!c) return "rgba(0, 0, 0, 0)";
  const clampedAlpha = Math.min(1, Math.max(0, alpha));
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${clampedAlpha})`;
}

function relativeLuminance(c: { r: number; g: number; b: number }): number {
  const [r, g, b] = [c.r, c.g, c.b].map((channel) => {
    const v = channel / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns a subtle outline color when a plate color is hard to see against
 * the active surface.
 */
export function getPlateOutlineColor(
  plateHex: string,
  isDark: boolean,
): string | undefined {
  const plate = hexToRgbComponents(plateHex);
  if (!plate) return undefined;
  const surface = hexToRgbComponents(isDark ? DarkColors.card : LightColors.background);
  const minContrast = isDark ? 2.0 : 1.6;
  if (surface && contrastRatio(plate, surface) < minContrast) {
    return isDark ? "rgba(255, 255, 255, 0.35)" : "rgba(0, 0, 0, 0.30)";
  }
  return undefined;
}

/**
 * Returns "#000000" or "#FFFFFF" for text/icons on an accent-colored
 * background, keeping white whenever it meets a 3:1 contrast ratio (the
 * WCAG AA minimum for large/bold text ≥14pt bold and UI glyphs; used here
 * as an intentional iOS tradeoff so saturated accents like blue/red keep
 * crisp white labels even on 12pt semibold buttons).
 */
const WHITE_RGB = { r: 255, g: 255, b: 255 };

export function getContrastTextColor(hex: string): string {
  const c = hexToRgbComponents(hex);
  if (!c) return "#FFFFFF";
  return contrastRatio(c, WHITE_RGB) >= 3.0 ? "#FFFFFF" : "#000000";
}

/** Lightens a hex color by blending it toward white by the given amount (0–1). */
function lightenHex(hex: string, amount: number): string {
  const c = hexToRgbComponents(hex);
  if (!c) return hex;
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${toHex(c.r + (255 - c.r) * amount)}${toHex(c.g + (255 - c.g) * amount)}${toHex(c.b + (255 - c.b) * amount)}`;
}

/**
 * Returns a ColorPalette for the given appearance with accent-related fields
 * overridden to match the provided accent hex color.
 */
export function getColorsWithAccent(appearance: ResolvedAppearance, accentHex: string): ColorPalette {
  const base = getColors(appearance);
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

  let r: number;
  let g: number;
  let b: number;
  let accentColor: string;

  const parsed = hexToRgbComponents(accentHex);
  if (parsed) {
    r = parsed.r;
    g = parsed.g;
    b = parsed.b;
    accentColor = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  } else {
    // Fall back to the base palette's accent so all accent fields stay consistent.
    const baseParsed = hexToRgbComponents(base.accent);
    if (baseParsed) {
      r = baseParsed.r;
      g = baseParsed.g;
      b = baseParsed.b;
      accentColor = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    } else {
      r = 10;
      g = 132;
      b = 255;
      accentColor = "#0A84FF";
    }
  }

  return {
    ...base,
    accent: accentColor,
    accentLight: lightenHex(accentColor, 0.25),
    accentDim: `rgba(${r}, ${g}, ${b}, ${base.isDark ? 0.18 : 0.12})`,
    accentGlass: `rgba(${r}, ${g}, ${b}, ${base.isDark ? 0.25 : 0.18})`,
  };
}

export const Colors = DarkColors;

export default {
  light: {
    text: LightColors.text,
    background: LightColors.background,
    tint: LightColors.accent,
    tabIconDefault: LightColors.textTertiary,
    tabIconSelected: LightColors.accent,
  },
};
