import React from "react";
import { Text, View } from "react-native";

import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";

/** Non-iOS fallback. Settings is an iOS SwiftUI Form on device builds. */
export function SettingsMenu() {
  const C = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Text style={{ color: C.textSecondary, fontSize: 17, textAlign: "center" }}>
        {t("settingsAvailableOnIOS")}
      </Text>
    </View>
  );
}
