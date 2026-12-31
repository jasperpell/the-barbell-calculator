import React from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";

import { DEV_MENU_LONG_PRESS_DELAY_MS, useDevMenuLongPress } from "@/hooks/useDevMenuLongPress";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";

type SettingsButtonProps = {
  beforeOpen?: () => void;
  hitSlop?: number;
};

export function SettingsButton({ beforeOpen, hitSlop = 4 }: SettingsButtonProps) {
  const C = useTheme();
  const router = useRouter();
  const handlers = useDevMenuLongPress(() => {
    beforeOpen?.();
    Haptics.selectionAsync();
    router.push("/settings");
  }, beforeOpen);

  return (
    <Pressable
      {...handlers}
      delayLongPress={DEV_MENU_LONG_PRESS_DELAY_MS}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={t("settings")}
      style={({ pressed }) => [
        styles.button,
        {
          borderColor: C.glassBorder,
          backgroundColor: Platform.OS === "ios" ? "transparent" : C.glassBg,
        },
        pressed && { opacity: 0.7 },
      ]}
    >
      {Platform.OS === "ios" && (
        <BlurView intensity={30} tint={C.blurTintUltraThin} style={StyleSheet.absoluteFill} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: C.glassHighlight, borderRadius: 18 }]} />
      <Ionicons name="settings-outline" size={20} color={C.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
