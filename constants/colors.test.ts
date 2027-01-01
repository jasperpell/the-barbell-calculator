import test from "node:test";
import assert from "node:assert";
import {
  getContrastTextColor,
  getPlateOutlineColor,
  hexToRgba,
  isAppearanceMode,
  parseSavedAppearance,
  resolveAppearance,
} from "./colors";

test("getContrastTextColor returns #000000 for light colors", () => {
  assert.strictEqual(getContrastTextColor("#FFFFFF"), "#000000"); // White
  assert.strictEqual(getContrastTextColor("#FFFF00"), "#000000"); // Yellow
  assert.strictEqual(getContrastTextColor("#00FFFF"), "#000000"); // Cyan
  assert.strictEqual(getContrastTextColor("#FFC0CB"), "#000000"); // Pink
  assert.strictEqual(getContrastTextColor("#32D74B"), "#000000"); // Bright green (1.92:1 with white)
  assert.strictEqual(getContrastTextColor("#FF9F0A"), "#000000"); // Orange
  assert.strictEqual(getContrastTextColor("#FFD60A"), "#000000"); // Plate yellow
  assert.strictEqual(getContrastTextColor("#64D2FF"), "#000000"); // Sky blue
  assert.strictEqual(getContrastTextColor("#E5E5EA"), "#000000"); // Plate white
});

test("getContrastTextColor returns #FFFFFF for dark colors", () => {
  assert.strictEqual(getContrastTextColor("#000000"), "#FFFFFF"); // Black
  assert.strictEqual(getContrastTextColor("#0000FF"), "#FFFFFF"); // Blue
  assert.strictEqual(getContrastTextColor("#800000"), "#FFFFFF"); // Maroon
  assert.strictEqual(getContrastTextColor("#008000"), "#FFFFFF"); // Green (darker)
  assert.strictEqual(getContrastTextColor("#0A84FF"), "#FFFFFF"); // Accent blue
  assert.strictEqual(getContrastTextColor("#FF453A"), "#FFFFFF"); // Plate red
});

test("getContrastTextColor handles colors without a # prefix", () => {
  assert.strictEqual(getContrastTextColor("FFFFFF"), "#000000");
  assert.strictEqual(getContrastTextColor("000000"), "#FFFFFF");
});

test("getContrastTextColor returns #FFFFFF for invalid inputs", () => {
  assert.strictEqual(getContrastTextColor("invalid"), "#FFFFFF");
  assert.strictEqual(getContrastTextColor("#FFF"), "#FFFFFF"); // 3-digit hex not supported
  assert.strictEqual(getContrastTextColor("#GGGGGG"), "#FFFFFF"); // Invalid characters
  assert.strictEqual(getContrastTextColor(""), "#FFFFFF");
});

test("hexToRgba formats valid 6-digit hex colors, clamps alpha, and handles invalid inputs", () => {
  assert.strictEqual(hexToRgba("#0A84FF", 0.5), "rgba(10, 132, 255, 0.5)");
  assert.strictEqual(hexToRgba("FF453A", 0), "rgba(255, 69, 58, 0)");
  assert.strictEqual(hexToRgba("#000000", 1.5), "rgba(0, 0, 0, 1)");
  assert.strictEqual(hexToRgba("#FFFFFF", -0.2), "rgba(255, 255, 255, 0)");
  assert.strictEqual(hexToRgba("invalid", 0.5), "rgba(0, 0, 0, 0)");
});

test("getPlateOutlineColor outlines hard-to-see colors without outlining gray plates", () => {
  assert.strictEqual(typeof getPlateOutlineColor("#E5E5EA", false), "string");
  assert.strictEqual(typeof getPlateOutlineColor("#3A3A3C", true), "string");

  assert.strictEqual(getPlateOutlineColor("#8E8E93", false), undefined);
  assert.strictEqual(getPlateOutlineColor("#8E8E93", true), undefined);
  assert.strictEqual(getPlateOutlineColor("#C7C7CC", false), undefined);
  assert.strictEqual(getPlateOutlineColor("#C7C7CC", true), undefined);
  assert.strictEqual(getPlateOutlineColor("#E5E5EA", true), undefined);
  assert.strictEqual(getPlateOutlineColor("#3A3A3C", false), undefined);
  assert.strictEqual(getPlateOutlineColor("#FF453A", false), undefined);
  assert.strictEqual(getPlateOutlineColor("#FF453A", true), undefined);
  assert.strictEqual(getPlateOutlineColor("#0A84FF", false), undefined);
  assert.strictEqual(getPlateOutlineColor("#0A84FF", true), undefined);
  assert.strictEqual(getPlateOutlineColor("invalid", false), undefined);
});

test("isAppearanceMode validates supported appearance modes", () => {
  assert.strictEqual(isAppearanceMode("system"), true);
  assert.strictEqual(isAppearanceMode("light"), true);
  assert.strictEqual(isAppearanceMode("dark"), true);
  assert.strictEqual(isAppearanceMode("auto"), false);
  assert.strictEqual(isAppearanceMode("invalid"), false);
  assert.strictEqual(isAppearanceMode(undefined), false);
});

test("parseSavedAppearance preserves valid modes and defaults missing, legacy auto, or invalid values to system", () => {
  assert.strictEqual(parseSavedAppearance("system"), "system");
  assert.strictEqual(parseSavedAppearance("light"), "light");
  assert.strictEqual(parseSavedAppearance("dark"), "dark");
  assert.strictEqual(parseSavedAppearance("auto"), "system");
  assert.strictEqual(parseSavedAppearance("invalid"), "system");
  assert.strictEqual(parseSavedAppearance(null), "system");
  assert.strictEqual(parseSavedAppearance(undefined), "system");
});

test("resolveAppearance resolves system against the device color scheme and keeps explicit overrides", () => {
  assert.strictEqual(resolveAppearance("system", "light"), "light");
  assert.strictEqual(resolveAppearance("system", "dark"), "dark");
  assert.strictEqual(resolveAppearance("system", "unspecified"), "dark");
  assert.strictEqual(resolveAppearance("system", null), "dark");
  assert.strictEqual(resolveAppearance("system", undefined), "dark");
  assert.strictEqual(resolveAppearance("light", "dark"), "light");
  assert.strictEqual(resolveAppearance("dark", "light"), "dark");
});
