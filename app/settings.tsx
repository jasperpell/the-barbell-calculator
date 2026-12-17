import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";

import { SettingsMenu } from "@/components/SettingsMenu";
import { useTheme } from "@/hooks/useTheme";

/**
 * Settings is a full-screen SwiftUI Form with its own navigation chrome.
 * The Expo Router header stays hidden so large-title collapse is owned by
 * SwiftUI and does not fight a React Native scroll view.
 */
export default function SettingsScreen() {
  const C = useTheme();

  return (
    <>
      <SettingsMenu />
      <StatusBar style={C.isDark ? "light" : "dark"} />
      <Stack.Screen
        options={{
          headerShown: false,
          // Keep the interactive edge-swipe pop from the root stack.
          gestureEnabled: true,
          contentStyle: {
            backgroundColor: C.isDark ? "#000000" : "#F2F2F7",
          },
        }}
      />
    </>
  );
}
