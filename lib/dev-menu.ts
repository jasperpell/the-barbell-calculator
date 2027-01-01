import { Alert, Platform } from "react-native";
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { getDevMenuMessage } from "./dev-menu-message";
import { t } from "./i18n";

export const DEV_MENU_LONG_PRESS_DELAY_MS = 600;

export function showDevMenuAlert() {
  const message = getDevMenuMessage(Constants.expoConfig?.version, Updates.createdAt ?? null);

  if (Platform.OS === "web" && typeof globalThis.alert === "function") {
    globalThis.alert(`${t("about")}\n\n${message}`);
    return;
  }

  Alert.alert(t("about"), message);
}
