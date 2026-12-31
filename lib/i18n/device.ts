import { getDeviceLocale } from "../device-locale";
import { FALLBACK_LANGUAGE, resolveLanguage, setLanguage } from "./index";

/**
 * Set the UI language from the device's preferred locale (using
 * expo-localization when the native module is linked, with a JS fallback for
 * older native binaries). Imported once from app/_layout.tsx so the language
 * is set before any screen renders. Falls back to English when the device
 * language is not shipped.
 */
export function applyDeviceLanguage(): void {
  try {
    const locale = getDeviceLocale();
    setLanguage(resolveLanguage(locale?.languageTag ?? locale?.languageCode));
  } catch {
    setLanguage(FALLBACK_LANGUAGE);
  }
}

applyDeviceLanguage();
