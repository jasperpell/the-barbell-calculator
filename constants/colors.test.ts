import test from "node:test";
import assert from "node:assert";
import { getContrastTextColor, getPlateOutlineColor } from "./colors";

test("getContrastTextColor returns #000000 for light colors", () => {
  assert.strictEqual(getContrastTextColor("#FFFFFF"), "#000000"); // White
  assert.strictEqual(getContrastTextColor("#FFFF00"), "#000000"); // Yellow
  assert.strictEqual(getContrastTextColor("#00FFFF"), "#000000"); // Cyan
  assert.strictEqual(getContrastTextColor("#FFC0CB"), "#000000"); // Pink
});

test("getContrastTextColor returns #FFFFFF for dark colors", () => {
  assert.strictEqual(getContrastTextColor("#000000"), "#FFFFFF"); // Black
  assert.strictEqual(getContrastTextColor("#0000FF"), "#FFFFFF"); // Blue
  assert.strictEqual(getContrastTextColor("#800000"), "#FFFFFF"); // Maroon
  assert.strictEqual(getContrastTextColor("#008000"), "#FFFFFF"); // Green (darker)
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
