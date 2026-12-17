import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { ScrollView } from "react-native";

import { SettingsMenu } from "@/components/SettingsMenu";
import { useTheme } from "@/hooks/useTheme";

export default function SettingsScreen() {
  const C = useTheme();
  // In-app appearance is independent of the system style, so the bar uses an
  // explicit grouped background that updates with Light and Dark.
  const groupedBackground = C.isDark ? "#000000" : "#F2F2F7";

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: groupedBackground }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        testID="settings-screen"
      >
        <SettingsMenu />
      </ScrollView>
      <StatusBar style={C.isDark ? "light" : "dark"} />
      <Stack.Screen
        options={{
          contentStyle: { backgroundColor: groupedBackground },
          headerUserInterfaceStyle: C.isDark ? "dark" : "light",
          headerShadowVisible: false,
          headerLargeTitleShadowVisible: false,
        }}
      />
      <Stack.Header
        transparent={false}
        style={{
          color: C.accent,
          backgroundColor: groupedBackground,
          shadowColor: "transparent",
        }}
        largeStyle={{
          backgroundColor: groupedBackground,
          shadowColor: "transparent",
        }}
      />
      <Stack.Title large style={{ color: C.text }} largeStyle={{ color: C.text }}>
        Settings
      </Stack.Title>
      <Stack.Screen.BackButton displayMode="default">Back</Stack.Screen.BackButton>
    </>
  );
}
