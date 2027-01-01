import test from "node:test";
import assert from "node:assert";
import { calculateWarmup } from "./warmup";
import type { PlateEntry } from "./calculator";

const KG_INVENTORY: PlateEntry[] = [
  { weight: 25, quantity: 6 },
  { weight: 20, quantity: 2 },
  { weight: 15, quantity: 2 },
  { weight: 10, quantity: 2 },
  { weight: 5, quantity: 2 },
  { weight: 2.5, quantity: 2 },
  { weight: 1.25, quantity: 2 },
];

const LB_INVENTORY: PlateEntry[] = [
  { weight: 45, quantity: 6 },
  { weight: 35, quantity: 2 },
  { weight: 25, quantity: 2 },
  { weight: 10, quantity: 4 },
  { weight: 5, quantity: 4 },
  { weight: 2.5, quantity: 2 },
];

test("100 kg working weight ramps bar, 40, 60, 80, 90, working", () => {
  const sets = calculateWarmup(100, 20, KG_INVENTORY, "kg");
  assert.deepStrictEqual(
    sets.map((s) => s.result.totalWeight),
    [20, 40, 60, 80, 90, 100],
  );
  assert.deepStrictEqual(
    sets.map((s) => s.reps),
    [5, 5, 3, 2, 1, null],
  );
  assert.strictEqual(sets[sets.length - 1].isWorkingSet, true);
  assert.ok(sets.every((s) => s.result.success));
});

test("225 lb working weight rounds steps down to loadable totals", () => {
  const sets = calculateWarmup(225, 45, LB_INVENTORY, "lb");
  // 40% = 90, 60% = 135, 80% = 180 exact; 90% = 202.5 rounds down to 200.
  assert.deepStrictEqual(
    sets.map((s) => s.result.totalWeight),
    [45, 90, 135, 180, 200, 225],
  );
});

test("unloadable percentage targets round down, never up", () => {
  const sets = calculateWarmup(102.5, 20, KG_INVENTORY, "kg");
  for (const set of sets) {
    assert.ok(set.result.totalWeight <= set.targetWeight, `${set.percent}% rounded up`);
  }
  const totals = sets.map((s) => s.result.totalWeight);
  assert.deepStrictEqual(totals, [...totals].sort((a, b) => a - b));
  assert.strictEqual(new Set(totals).size, totals.length);
});

test("light working weight gets a short ramp with no duplicate totals", () => {
  const sets = calculateWarmup(30, 20, KG_INVENTORY, "kg");
  assert.strictEqual(sets[0].result.totalWeight, 20);
  assert.strictEqual(sets[sets.length - 1].result.totalWeight, 30);
  const totals = sets.map((s) => s.result.totalWeight);
  assert.strictEqual(new Set(totals).size, totals.length);
  assert.ok(sets.slice(0, -1).every((s) => s.result.totalWeight < 30));
});

test("working weight at or below the bar returns only the working set", () => {
  assert.strictEqual(calculateWarmup(20, 20, KG_INVENTORY, "kg").length, 1);
  assert.strictEqual(calculateWarmup(15, 20, KG_INVENTORY, "kg").length, 1);
});

test("invalid working weights return no sets", () => {
  assert.deepStrictEqual(calculateWarmup(0, 20, KG_INVENTORY), []);
  assert.deepStrictEqual(calculateWarmup(NaN, 20, KG_INVENTORY), []);
  assert.deepStrictEqual(calculateWarmup(-100, 20, KG_INVENTORY), []);
});

test("warmup sets carry per-side plates from the inventory", () => {
  const sets = calculateWarmup(100, 20, KG_INVENTORY, "kg");
  const eighty = sets.find((s) => s.percent === 80);
  assert.ok(eighty);
  const perSide = eighty.result.plates.reduce((sum, p) => sum + p.weight * p.count, 0);
  assert.strictEqual(perSide, 30);
});
