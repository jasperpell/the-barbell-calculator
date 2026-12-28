import { NativeModules, Platform } from "react-native";

import { resolveLanguage, setLanguage } from "./index";

/**
 * Read the device language in JavaScript only — no native localization
 * library (expo-localization would be a native change needing an App Store
 * release; this stays over-the-air). Imported once from app/_layout.tsx so
 * the language is set before any screen renders. Falls back to English when
 * the device language is not shipped.
 */
export function applyDeviceLanguage(): void {
  setLanguage(resolveLanguage(deviceLanguageTag()));
}

function deviceLanguageTag(): string | undefined {
  if (Platform.OS === "ios") {
    const settings = NativeModules.SettingsManager?.settings;
    const languages: unknown = settings?.AppleLanguages;
    if (Array.isArray(languages) && typeof languages[0] === "string") {
      return languages[0];
    }
    if (typeof settings?.AppleLocale === "string") return settings.AppleLocale;
  }
  if (Platform.OS === "android") {
    const locale: unknown = NativeModules.I18nManager?.localeIdentifier;
    if (typeof locale === "string") return locale;
  }
  const nav = (globalThis as { navigator?: { language?: string } }).navigator;
  if (nav?.language) return nav.language;
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

applyDeviceLanguage();
