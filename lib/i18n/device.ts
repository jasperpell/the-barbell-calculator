import { getLocales } from "expo-localization";

import { FALLBACK_LANGUAGE, resolveLanguage, setLanguage } from "./index";

/**
 * Set the UI language from the device's preferred locale via expo-localization
 * (shared with context/calculator-context.tsx for initial unit detection).
 * Imported once from app/_layout.tsx so the language is set before any screen
 * renders. Falls back to English when the device language is not shipped.
 */
export function applyDeviceLanguage(): void {
  try {
    const locale = getLocales()[0];
    setLanguage(resolveLanguage(locale?.languageTag ?? locale?.languageCode));
  } catch {
    setLanguage(FALLBACK_LANGUAGE);
  }
}

applyDeviceLanguage();
