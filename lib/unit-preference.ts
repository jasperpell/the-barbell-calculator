import type { Unit } from "./storage-state";

export interface LocaleUnitHint {
  measurementSystem?: string | null;
  regionCode?: string | null;
}

/**
 * Resolves the initial weight unit from device locale settings.
 * Explicit "us" measurement settings map to "lb"; "metric" and "uk" map to "kg".
 * When the platform does not report a measurement system (such as on Web),
 * fall back to the device/browser region code ("US" -> "lb", otherwise "kg").
 */
export function resolveInitialUnit(locale?: LocaleUnitHint | null): Unit {
  if (!locale) return "kg";

  if (locale.measurementSystem === "us") return "lb";
  if (locale.measurementSystem === "metric" || locale.measurementSystem === "uk") {
    return "kg";
  }

  return locale.regionCode?.trim().toUpperCase() === "US" ? "lb" : "kg";
}
