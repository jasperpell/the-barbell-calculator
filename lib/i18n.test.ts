import test, { afterEach, beforeEach } from "node:test";
import assert from "node:assert";

import {
  catalogs,
  displayPresetName,
  formatCalculationError,
  getLanguage,
  resolveLanguage,
  setLanguage,
  translate,
  type Language,
} from "./i18n";
import { en } from "./i18n/en";

let previousLanguage: Language;

beforeEach(() => {
  previousLanguage = getLanguage();
});

afterEach(() => {
  setLanguage(previousLanguage);
});

test("every language has exactly the same keys as English", () => {
  const englishKeys = Object.keys(en).sort();
  for (const [language, catalog] of Object.entries(catalogs)) {
    assert.deepStrictEqual(
      Object.keys(catalog).sort(),
      englishKeys,
      `${language} catalog keys must match English`,
    );
    for (const [key, value] of Object.entries(catalog)) {
      assert.ok(value.trim().length > 0, `${language}.${key} must not be blank`);
    }
  }
});

test("every language keeps the same placeholders as English", () => {
  const placeholders = (value: string) =>
    [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const [language, catalog] of Object.entries(catalogs)) {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      assert.deepStrictEqual(
        placeholders(catalog[key]),
        placeholders(en[key]),
        `${language}.${key} placeholders must match English`,
      );
    }
  }
});

test("resolveLanguage follows the device language and falls back to English", () => {
  assert.strictEqual(resolveLanguage("es"), "es");
  assert.strictEqual(resolveLanguage("es-MX"), "es");
  assert.strictEqual(resolveLanguage("es_MX"), "es");
  assert.strictEqual(resolveLanguage("en-US"), "en");
  assert.strictEqual(resolveLanguage("fr-FR"), "en");
  assert.strictEqual(resolveLanguage(""), "en");
  assert.strictEqual(resolveLanguage(null), "en");
  assert.strictEqual(resolveLanguage(undefined), "en");
});

test("translate interpolates params and leaves number formatting alone", () => {
  assert.strictEqual(
    translate("en", "errorCannotReach", { target: "150 lb", shortBy: "5 lb", closest: "145 lb" }),
    "Cannot reach 150 lb — 5 lb short. Closest: 145 lb",
  );
  assert.strictEqual(translate("es", "weightPlaceholder", { unit: "kg" }), "Peso (kg)");
  assert.strictEqual(translate("es", "tabInventory"), "Inventario");
});

test("calculator errors are worded from the catalog", () => {
  setLanguage("en");
  assert.strictEqual(
    formatCalculationError({ kind: "exceedsMax", maxTotalWeight: 1000 }),
    "Target exceeds the maximum supported weight of 1000",
  );
  assert.strictEqual(
    formatCalculationError({ kind: "exceedsMax", maxTotalWeight: 1000, unit: "lb" }),
    "Target exceeds the maximum supported weight of 1000 lb",
  );
  assert.strictEqual(
    formatCalculationError({ kind: "belowBarWeight", barWeight: 45, unit: "lb" }),
    "Target must be at least the bar weight (45 lb)",
  );
  setLanguage("es");
  assert.strictEqual(
    formatCalculationError({
      kind: "cannotReach",
      targetTotal: 150,
      shortBy: 5,
      closest: 145,
      unit: "lb",
    }),
    "No se puede alcanzar 150 lb — faltan 5 lb. Lo más cercano: 145 lb",
  );
});

test("singular/plural count messages agree in Spanish and English", () => {
  assert.strictEqual(translate("es", "selectedCountOne"), "1 seleccionado");
  assert.strictEqual(translate("es", "selectedCount", { count: 2 }), "2 seleccionados");
  assert.strictEqual(translate("es", "platesCountOne"), "1 disco");
  assert.strictEqual(translate("es", "platesCount", { count: 2 }), "2 discos");
  assert.strictEqual(translate("es", "plateWord"), "disco");
  assert.strictEqual(translate("en", "selectedCountOne"), "1 selected");
  assert.strictEqual(translate("en", "platesCountOne"), "1 plate");
});

test("built-in preset names translate only for display", () => {
  setLanguage("es");
  assert.strictEqual(displayPresetName({ name: "Default", isDefault: true }), "Predeterminado");
  assert.strictEqual(
    displayPresetName({ name: "Custom", isDefault: false, isMigratedCustom: true }),
    "Personalizado",
  );
  assert.strictEqual(
    displayPresetName({ name: "Custom", isDefault: false }),
    "Personalizado",
  );
  assert.strictEqual(
    displayPresetName({ name: "Custom", isDefault: false, isMigratedCustom: false }),
    "Custom",
  );
  assert.strictEqual(displayPresetName({ name: "Garage", isDefault: false }), "Garage");
  setLanguage("en");
  assert.strictEqual(displayPresetName({ name: "Default", isDefault: true }), "Default");
  assert.strictEqual(
    displayPresetName({ name: "Custom", isDefault: false, isMigratedCustom: true }),
    "Custom",
  );
});
