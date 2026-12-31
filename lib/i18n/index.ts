import type { CalculationError } from "../calculator";
import { MIGRATED_CUSTOM_PRESET_NAME } from "../storage-state";
import { en, type MessageKey } from "./en";
import { es } from "./es";

export type { MessageKey };

/**
 * Message catalogs, one file per language. Adding a language means adding
 * its file here; the key-parity test fails until it covers every English key.
 */
export const catalogs = { en, es } as const;

export type Language = keyof typeof catalogs;

export const FALLBACK_LANGUAGE: Language = "en";

/** Map a BCP-47 / locale tag ("es-MX", "es_MX", "fr") to a shipped language. */
export function resolveLanguage(tag: string | null | undefined): Language {
  if (!tag) return FALLBACK_LANGUAGE;
  const primary = tag.toLowerCase().split(/[-_]/)[0];
  return primary in catalogs ? (primary as Language) : FALLBACK_LANGUAGE;
}

function initialLanguage(): Language {
  // Web exposes navigator.language; lib/i18n/device.ts refines this on
  // iOS/Android from the OS language before any screen renders.
  const nav = (globalThis as { navigator?: { language?: string } }).navigator;
  if (nav?.language) return resolveLanguage(nav.language);
  try {
    return resolveLanguage(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return FALLBACK_LANGUAGE;
  }
}

let currentLanguage: Language = initialLanguage();

export function getLanguage(): Language {
  return currentLanguage;
}

export function setLanguage(language: Language): void {
  currentLanguage = language;
}

export type MessageParams = Record<string, string | number>;

export function translate(
  language: Language,
  key: MessageKey,
  params?: MessageParams,
): string {
  const template = catalogs[language][key] ?? en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Translate in the current (device) language. No in-app picker. */
export function t(key: MessageKey, params?: MessageParams): string {
  return translate(currentLanguage, key, params);
}

function withUnit(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : `${value}`;
}

/** Calculator errors are structured in lib/calculator.ts; wording lives here. */
export function formatCalculationError(error: CalculationError): string {
  switch (error.kind) {
    case "exceedsMax":
      return t("errorExceedsMax", { max: withUnit(error.maxTotalWeight, error.unit) });
    case "belowBarWeight":
      return t("errorBelowBarWeight", { barWeight: withUnit(error.barWeight, error.unit) });
    case "cannotReach":
      return t("errorCannotReach", {
        target: withUnit(error.targetTotal, error.unit),
        shortBy: withUnit(error.shortBy, error.unit),
        closest: withUnit(error.closest, error.unit),
      });
  }
}

/**
 * Display name for an inventory preset. The built-in "Default" and migrated
 * "Custom" presets are translated only when shown; saved values are never
 * rewritten. User-created presets with `isMigratedCustom: false` keep their
 * exact typed name even if it equals "Custom"; legacy saved presets without
 * the flag fall back to matching MIGRATED_CUSTOM_PRESET_NAME.
 */
export function displayPresetName(preset: {
  name: string;
  isDefault: boolean;
  isMigratedCustom?: boolean;
}): string {
  if (preset.isDefault) return t("presetDefault");
  if (preset.isMigratedCustom === true) return t("presetCustom");
  if (preset.isMigratedCustom === false) return preset.name;
  if (preset.name === MIGRATED_CUSTOM_PRESET_NAME) return t("presetCustom");
  return preset.name;
}
