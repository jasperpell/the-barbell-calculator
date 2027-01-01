import test from "node:test";
import assert from "node:assert";
import { resolveInitialUnit } from "./unit-preference";

test("resolveInitialUnit maps US measurement system to lb", () => {
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "us", regionCode: "US" }), "lb");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "us", regionCode: "CA" }), "lb");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "us", regionCode: null }), "lb");
});

test("resolveInitialUnit maps metric and UK measurement systems to kg", () => {
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "metric", regionCode: "DE" }), "kg");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "metric", regionCode: "CA" }), "kg");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "metric", regionCode: "US" }), "kg");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "uk", regionCode: "GB" }), "kg");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: "uk", regionCode: "US" }), "kg");
});

test("resolveInitialUnit falls back to regionCode when measurementSystem is missing", () => {
  assert.strictEqual(resolveInitialUnit({ measurementSystem: null, regionCode: "US" }), "lb");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: undefined, regionCode: "us" }), "lb");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: null, regionCode: " us " }), "lb");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: null, regionCode: "CA" }), "kg");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: null, regionCode: "GB" }), "kg");
  assert.strictEqual(resolveInitialUnit({ measurementSystem: null, regionCode: null }), "kg");
});

test("resolveInitialUnit defaults to kg when locale is absent", () => {
  assert.strictEqual(resolveInitialUnit(null), "kg");
  assert.strictEqual(resolveInitialUnit(undefined), "kg");
  assert.strictEqual(resolveInitialUnit({}), "kg");
});
