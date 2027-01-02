import test from "node:test";
import assert from "node:assert";
import {
  generateSpectrumColors,
  generateIpfColors,
  getColorMap,
  getAccentColor,
  isPlateColorMode,
  calculate,
  getMaxSupportedTotalWeight,
  getRemainingInventory,
  calculatePR,
  getPRGlowIntensity,
  IPF_KG_COLORS,
  IPF_LB_COLORS,
  IPF_NEUTRAL_GRAY,
} from "./calculator";

test("calculatePR with empty algorithms array defaults to all active", () => {
  const result = calculatePR(100, 5, []);
  assert.strictEqual(result.algorithms.length, 6);
  assert.ok(result.algorithms.includes("epley"));
  assert.ok(result.algorithms.includes("brzycki"));
  assert.ok(result.algorithms.includes("lombardi"));
  assert.ok(result.algorithms.includes("oconner"));
  assert.ok(result.algorithms.includes("lander"));
  assert.ok(result.algorithms.includes("mayhew"));

  assert.strictEqual(result.epley, 117);
  assert.strictEqual(result.brzycki, 113);
  assert.strictEqual(result.lombardi, 117);
  assert.strictEqual(result.oconner, 113);
  assert.strictEqual(result.lander, 114);
  assert.strictEqual(result.mayhew, 119);

  // Average of raw values = 115.31 -> 115
  assert.strictEqual(result.oneRepMax, 115);
});

test("calculatePR uses only selected algorithms for average", () => {
  const resultEpley = calculatePR(100, 5, ["epley"]);
  assert.deepStrictEqual(resultEpley.algorithms, ["epley"]);
  assert.strictEqual(resultEpley.oneRepMax, resultEpley.epley);

  const resultMulti = calculatePR(100, 5, ["epley", "brzycki"]);
  assert.deepStrictEqual(resultMulti.algorithms, ["epley", "brzycki"]);
  const epleyVal = 100 * (1 + 5 / 30);
  const brzyckiVal = 100 * (36 / (37 - 5));
  assert.strictEqual(resultMulti.oneRepMax, Math.round((epleyVal + brzyckiVal) / 2));
});

test("calculatePR handles brzycki edge case for reps >= 37", () => {
  const result = calculatePR(100, 37, ["brzycki", "epley"]);

  // brzycki should be null
  assert.strictEqual(result.brzycki, null);

  // since brzycki is null, it should not be included in the average
  assert.strictEqual(result.oneRepMax, result.epley);
});

test("calculatePR returns 0 when no valid algorithms are available", () => {
  const result = calculatePR(100, 37, ["brzycki"]);
  assert.strictEqual(result.oneRepMax, 0);
});

test("calculatePR handles lander edge case for reps >= 38", () => {
  const result = calculatePR(100, 38, ["lander", "epley"]);

  assert.strictEqual(result.lander, null);
  assert.strictEqual(result.oneRepMax, result.epley);
});

test("generateSpectrumColors deduplicates weights", () => {
  const weights = [45, 45, 35, 25, 25, 10];
  const colors = generateSpectrumColors(weights);
  const keys = Object.keys(colors).map(Number);
  // Should have 4 unique weights
  assert.strictEqual(keys.length, 4);
  assert.deepStrictEqual(keys.sort((a, b) => b - a), [45, 35, 25, 10]);
});

test("generateSpectrumColors assigns hues based on sorted weights", () => {
  // Input is documented as sorted heaviest → lightest
  const weights = [45, 35, 25, 10];
  const colors = generateSpectrumColors(weights);

  const keys = Object.keys(colors).map(Number).sort((a, b) => b - a);
  assert.deepStrictEqual(keys, [45, 35, 25, 10]);

  // Heaviest weight should map to hue 0 (red)
  assert.strictEqual(colors[45], "#ee2b2b");
  // Lightest weight should map to the highest hue (violet end of the spectrum)
  assert.strictEqual(colors[10], "#8c2bee");
});

test("generateSpectrumColors handles single weight", () => {
  const weights = [45];
  const colors = generateSpectrumColors(weights);
  assert.strictEqual(Object.keys(colors).length, 1);
  assert.strictEqual(colors[45], "#ee2b2b"); // hue 0
});

test("generateSpectrumColors handles empty input", () => {
  const weights: number[] = [];
  const colors = generateSpectrumColors(weights);
  assert.deepStrictEqual(colors, {});
});

test("isPlateColorMode accepts the four saved styles", () => {
  assert.strictEqual(isPlateColorMode("rainbow"), true);
  assert.strictEqual(isPlateColorMode("gradient"), true);
  assert.strictEqual(isPlateColorMode("solid"), true);
  assert.strictEqual(isPlateColorMode("ipf"), true);
  assert.strictEqual(isPlateColorMode("IPF"), false);
  assert.strictEqual(isPlateColorMode("auto"), false);
  assert.strictEqual(isPlateColorMode(undefined), false);
});

test("getAccentColor uses red for rainbow and IPF", () => {
  assert.strictEqual(getAccentColor("rainbow", "#32D74B"), "#FF453A");
  assert.strictEqual(getAccentColor("ipf", "#32D74B"), "#FF453A");
  assert.strictEqual(getAccentColor("gradient", "#32D74B"), "#32D74B");
  assert.strictEqual(getAccentColor("solid", "#0A84FF"), "#0A84FF");
});

test("generateIpfColors maps kilogram competition plates", () => {
  const weights = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5, 0.25];
  const colors = generateIpfColors(weights, "kg");

  assert.strictEqual(colors[25], IPF_KG_COLORS[25]);
  assert.strictEqual(colors[20], IPF_KG_COLORS[20]);
  assert.strictEqual(colors[15], IPF_KG_COLORS[15]);
  assert.strictEqual(colors[10], IPF_KG_COLORS[10]);
  assert.strictEqual(colors[5], IPF_KG_COLORS[5]);
  assert.strictEqual(colors[2.5], IPF_KG_COLORS[2.5]);
  assert.strictEqual(colors[1.25], IPF_KG_COLORS[1.25]);
  assert.strictEqual(colors[0.5], IPF_KG_COLORS[0.5]);
  assert.strictEqual(colors[0.25], IPF_KG_COLORS[0.25]);
  assert.strictEqual(colors[0.5], colors[0.25]);
});

test("generateIpfColors maps pound competition plates and uses black for 10 lb", () => {
  const weights = [55, 45, 35, 25, 10];
  const colors = generateIpfColors(weights, "lb");

  assert.strictEqual(colors[55], IPF_LB_COLORS[55]);
  assert.strictEqual(colors[45], IPF_LB_COLORS[45]);
  assert.strictEqual(colors[35], IPF_LB_COLORS[35]);
  assert.strictEqual(colors[25], IPF_LB_COLORS[25]);
  assert.strictEqual(colors[10], IPF_LB_COLORS[10]);
  assert.strictEqual(colors[10], IPF_KG_COLORS[2.5]);
});

test("generateIpfColors uses neutral gray for non-competition weights", () => {
  const kgColors = generateIpfColors([25, 7.5, 20], "kg");
  assert.strictEqual(kgColors[25], IPF_KG_COLORS[25]);
  assert.strictEqual(kgColors[7.5], IPF_NEUTRAL_GRAY);

  const lbColors = generateIpfColors([45, 5, 2.5, 15], "lb");
  assert.strictEqual(lbColors[45], IPF_LB_COLORS[45]);
  assert.strictEqual(lbColors[5], IPF_NEUTRAL_GRAY);
  assert.strictEqual(lbColors[2.5], IPF_NEUTRAL_GRAY);
  assert.strictEqual(lbColors[15], IPF_NEUTRAL_GRAY);
});

test("generateIpfColors does not reuse kilogram colors for the same pound weight", () => {
  const kgColors = generateIpfColors([25, 20, 10], "kg");
  const lbColors = generateIpfColors([25, 20, 10], "lb");

  assert.strictEqual(kgColors[25], IPF_KG_COLORS[25]);
  assert.strictEqual(lbColors[25], IPF_LB_COLORS[25]);
  assert.notStrictEqual(kgColors[25], lbColors[25]);
  assert.strictEqual(kgColors[20], IPF_KG_COLORS[20]);
  assert.strictEqual(lbColors[20], IPF_NEUTRAL_GRAY);
  assert.strictEqual(kgColors[10], IPF_KG_COLORS[10]);
  assert.strictEqual(lbColors[10], IPF_LB_COLORS[10]);
});

test("generateIpfColors colors every plate gray when the unit is missing", () => {
  const colors = generateIpfColors([25, 20], undefined);
  assert.strictEqual(colors[25], IPF_NEUTRAL_GRAY);
  assert.strictEqual(colors[20], IPF_NEUTRAL_GRAY);
});

test("getColorMap uses IPF colors when the style is ipf", () => {
  const colors = getColorMap([25, 20, 5, 2.5], "ipf", "#32D74B", "kg");
  assert.strictEqual(colors[25], IPF_KG_COLORS[25]);
  assert.strictEqual(colors[20], IPF_KG_COLORS[20]);
  assert.strictEqual(colors[5], IPF_KG_COLORS[5]);
  assert.strictEqual(colors[2.5], IPF_KG_COLORS[2.5]);
});

test("calculate assigns IPF colors from the active unit", () => {
  const inventory = [
    { weight: 25, quantity: 2 },
    { weight: 5, quantity: 2 },
    { weight: 2.5, quantity: 2 },
  ];
  const result = calculate(85, 20, inventory, 85, "kg", "ipf");

  assert.strictEqual(result.success, true);
  assert.deepStrictEqual(
    result.plates.map(({ weight, color }) => ({ weight, color })),
    [
      { weight: 25, color: IPF_KG_COLORS[25] },
      { weight: 5, color: IPF_KG_COLORS[5] },
      { weight: 2.5, color: IPF_KG_COLORS[2.5] },
    ],
  );
});

test("calculate assigns IPF pound colors and gray for non-competition weights", () => {
  const inventory = [
    { weight: 45, quantity: 2 },
    { weight: 35, quantity: 2 },
    { weight: 25, quantity: 2 },
    { weight: 10, quantity: 2 },
    { weight: 5, quantity: 2 },
    { weight: 2.5, quantity: 2 },
  ];
  const result = calculate(290, 45, inventory, 290, "lb", "ipf");

  assert.strictEqual(result.success, true);
  assert.deepStrictEqual(
    result.plates.map(({ weight, color }) => ({ weight, color })),
    [
      { weight: 45, color: IPF_LB_COLORS[45] },
      { weight: 35, color: IPF_LB_COLORS[35] },
      { weight: 25, color: IPF_LB_COLORS[25] },
      { weight: 10, color: IPF_LB_COLORS[10] },
      { weight: 5, color: IPF_NEUTRAL_GRAY },
      { weight: 2.5, color: IPF_NEUTRAL_GRAY },
    ],
  );
});

test("generateSpectrumColors generates spectrum from heaviest to lightest", () => {
  // Typical usage: sorted weights
  const weights = [45, 35, 25, 10];
  const colors = generateSpectrumColors(weights);

  // Heaviest (45) should be Red (hue 0) -> #ee2b2b
  // Lightest (10) should be Violet (hue 270) -> #8c2bee

  assert.strictEqual(colors[45], "#ee2b2b");
  assert.strictEqual(colors[10], "#8c2bee");

  // Intermediate colors should be different
  assert.notStrictEqual(colors[45], colors[35]);
  assert.notStrictEqual(colors[35], colors[25]);
  assert.notStrictEqual(colors[25], colors[10]);

  // Check format
  for (const weight in colors) {
    assert.match(colors[weight], /^#[0-9a-f]{6}$/);
  }
});

test("calculate respects maxTotalWeight limit", () => {
  const inventory = [
    { weight: 45, quantity: 10 },
    { weight: 25, quantity: 10 }
  ];
  const barWeight = 45;

  // Without unit
  const result1 = calculate(1200, barWeight, inventory, 1000);
  assert.strictEqual(result1.success, false);
  assert.strictEqual(result1.perSideWeight, (1200 - barWeight) / 2);
  assert.strictEqual(result1.totalWeight, 1200);
  assert.deepStrictEqual(result1.plates, []);
  assert.strictEqual(result1.leftover, 0);
  assert.deepStrictEqual(result1.error, { kind: "exceedsMax", maxTotalWeight: 1000, unit: undefined });

  // With unit
  const result2 = calculate(1200, barWeight, inventory, 1000, "lb");
  assert.strictEqual(result2.success, false);
  assert.strictEqual(result2.perSideWeight, (1200 - barWeight) / 2);
  assert.strictEqual(result2.totalWeight, 1200);
  assert.deepStrictEqual(result2.plates, []);
  assert.strictEqual(result2.leftover, 0);
  assert.deepStrictEqual(result2.error, { kind: "exceedsMax", maxTotalWeight: 1000, unit: "lb" });

  // Edge case where targetTotal is less than barWeight but still exceeds maxTotalWeight
  const result3 = calculate(35, barWeight, inventory, 30, "lb");
  assert.strictEqual(result3.success, false);
  assert.strictEqual(result3.perSideWeight, 0); // Math.max(0, (35 - 45) / 2) is 0
  assert.strictEqual(result3.totalWeight, 35);
  assert.deepStrictEqual(result3.plates, []);
  assert.strictEqual(result3.leftover, 0);
  assert.deepStrictEqual(result3.error, { kind: "exceedsMax", maxTotalWeight: 30, unit: "lb" });
});

test("getRemainingInventory subtracts plates loaded on the bar", () => {
  const inventory = [
    { weight: 45, quantity: 6 },
    { weight: 25, quantity: 4 },
    { weight: 10, quantity: 2 },
  ];
  const usedPlates = [
    { weight: 45, count: 2, color: "#ee2b2b" },
    { weight: 25, count: 1, color: "#c02bee" },
  ];

  const remaining = getRemainingInventory(inventory, usedPlates);

  assert.deepStrictEqual(remaining, [
    { weight: 45, quantity: 2 },
    { weight: 25, quantity: 2 },
    { weight: 10, quantity: 2 },
  ]);
});

test("getRemainingInventory omits fully used denominations", () => {
  const inventory = [{ weight: 45, quantity: 4 }];
  const usedPlates = [{ weight: 45, count: 2, color: "#ee2b2b" }];

  assert.deepStrictEqual(getRemainingInventory(inventory, usedPlates), []);
});

test("getMaxSupportedTotalWeight uses the heaviest ten available plates", () => {
  const inventory = [
    { weight: 45, quantity: 8 },
    { weight: 35, quantity: 8 },
    { weight: 25, quantity: 8 },
    { weight: 10, quantity: 8 },
    { weight: 5, quantity: 8 },
  ];

  const maxTotalWeight = getMaxSupportedTotalWeight(inventory, 45);

  // Top 10 plates per side: 45x4 + 35x4 + 25x2 = 370
  assert.strictEqual(maxTotalWeight, 785);
});

test("inventory changes reduce the supported cap", () => {
  const fullInventory = [
    { weight: 45, quantity: 4 },
    { weight: 35, quantity: 4 },
    { weight: 25, quantity: 4 },
    { weight: 10, quantity: 4 },
  ];
  const reducedInventory = [
    { weight: 45, quantity: 3 },
    { weight: 35, quantity: 4 },
    { weight: 25, quantity: 4 },
    { weight: 10, quantity: 4 },
  ];

  const fullCap = getMaxSupportedTotalWeight(fullInventory, 45);
  const reducedCap = getMaxSupportedTotalWeight(reducedInventory, 45);

  assert.ok(reducedCap < fullCap);
  assert.strictEqual(calculate(fullCap + 1, 45, fullInventory, fullCap, "lb").success, false);
});

test("two physical plates supply one per side", () => {
  const inventory = [{ weight: 45, quantity: 2 }];
  const maxTotal = getMaxSupportedTotalWeight(inventory, 45);

  assert.strictEqual(maxTotal, 135);

  const exact = calculate(135, 45, inventory, maxTotal, "lb");
  assert.strictEqual(exact.success, true);
  assert.deepStrictEqual(exact.plates.map(({ weight, count }) => ({ weight, count })), [
    { weight: 45, count: 1 },
  ]);
  assert.deepStrictEqual(getRemainingInventory(inventory, exact.plates), []);

  assert.strictEqual(calculate(225, 45, inventory, maxTotal, "lb").success, false);
  const uncapped = calculate(225, 45, inventory);
  assert.strictEqual(uncapped.success, false);
  assert.strictEqual(uncapped.totalWeight, 135);
});

test("unpaired plates cannot be loaded symmetrically", () => {
  const inventory = [{ weight: 45, quantity: 3 }, { weight: 25, quantity: 1 }];
  const maxTotal = getMaxSupportedTotalWeight(inventory, 45);

  assert.strictEqual(maxTotal, 135);

  const exact = calculate(135, 45, inventory, maxTotal);
  assert.strictEqual(exact.success, true);
  assert.deepStrictEqual(getRemainingInventory(inventory, exact.plates), [
    { weight: 45, quantity: 1 },
    { weight: 25, quantity: 1 },
  ]);
});

test("getPRGlowIntensity returns 0 for <= 1 rep or non-finite values", () => {
  assert.strictEqual(getPRGlowIntensity(1), 0);
  assert.strictEqual(getPRGlowIntensity(0), 0);
  assert.strictEqual(getPRGlowIntensity(-5), 0);
  assert.strictEqual(getPRGlowIntensity(Number.NaN), 0);
  assert.strictEqual(getPRGlowIntensity(Number.POSITIVE_INFINITY), 0);
});

test("getPRGlowIntensity scales monotonically with reps performed", () => {
  const repCounts = [1, 3, 5, 8, 10, 12, 15, 20, 30, 36];
  const intensities = repCounts.map((reps) => getPRGlowIntensity(reps));
  for (let i = 1; i < intensities.length; i++) {
    assert.ok(intensities[i] > intensities[i - 1]);
  }
  assert.strictEqual(intensities[0], 0);
  assert.ok(intensities[4] > 0.5 && intensities[4] < 0.7); // 10 reps
  assert.ok(intensities[intensities.length - 1] > 0.95 && intensities[intensities.length - 1] < 1);
});
