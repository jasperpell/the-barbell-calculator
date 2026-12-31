import { requireOptionalNativeModule } from "expo";
import { NativeModules, Platform } from "react-native";

export interface DeviceLocale {
  languageTag?: string | null;
  languageCode?: string | null;
  measurementSystem?: string | null;
  regionCode?: string | null;
}

function readExpoLocale(): DeviceLocale | null {
  try {
    // expo-localization calls requireNativeModule("ExpoLocalization") on import,
    // which throws at module evaluation time in native builds created before
    // the module was linked (e.g. older dev clients or OTA updates).
    if (Platform.OS !== "web" && !requireOptionalNativeModule("ExpoLocalization")) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getLocales } = require("expo-localization") as typeof import("expo-localization");
    const locale = getLocales()[0];
    if (!locale) return null;
    return {
      languageTag: locale.languageTag,
      languageCode: locale.languageCode,
      measurementSystem: locale.measurementSystem,
      regionCode: locale.regionCode,
    };
  } catch {
    return null;
  }
}

function parseRegionCode(tag: string | undefined): string | null {
  if (!tag) return null;
  const base = tag.split("@")[0];
  const parts = base.replace(/_/g, "-").split("-");
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    // Stop before BCP-47 singleton extension subtags (e.g. "-u-", "-x-").
    if (part.length === 1) break;
    if (/^[A-Za-z]{2}$/.test(part)) {
      return part.toUpperCase();
    }
  }
  return null;
}

function readFallbackLanguageTag(): string | undefined {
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

function readFallbackRegionTag(): string | undefined {
  if (Platform.OS === "ios") {
    const appleLocale: unknown = NativeModules.SettingsManager?.settings?.AppleLocale;
    if (typeof appleLocale === "string") return appleLocale;
  }
  return readFallbackLanguageTag();
}

/**
 * Return the device's preferred locale via expo-localization when its native
 * module is available (and on web), falling back to React Native / JS locale
 * globals so older native builds without ExpoLocalization do not crash.
 */
export function getDeviceLocale(): DeviceLocale | null {
  const expoLocale = readExpoLocale();
  if (expoLocale) return expoLocale;

  const languageTag = readFallbackLanguageTag();
  const regionCode = parseRegionCode(readFallbackRegionTag());
  if (!languageTag && !regionCode) return null;

  return {
    languageTag: languageTag ?? null,
    regionCode,
  };
}
