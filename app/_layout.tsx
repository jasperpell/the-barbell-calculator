// Set the UI language from the device language before any screen renders.
import "@/lib/i18n/device";

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Ionicons } from "@expo/vector-icons";
import { isRunningInExpoGo } from "expo";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useCallback, useMemo } from "react";
import { enableFreeze } from "react-native-screens";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { CalculatorProvider, useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";

const isExpoGo = isRunningInExpoGo();

enableFreeze(true);
if (!isExpoGo) {
  SplashScreen.setOptions({ duration: 400, fade: true });
}
SplashScreen.preventAutoHideAsync();

function RootLayoutNav({ fontsReady }: { fontsReady: boolean }) {
  const { isLoaded } = useCalculator();
  const C = useTheme();
  const navigationTheme = useMemo(() => {
    const base = C.isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: C.isDark ? "#000000" : "#F2F2F7",
      },
    };
  }, [C.isDark]);
  const onLayout = useCallback(() => {
    // The restored screen has now completed its first native layout.
    void SplashScreen.hideAsync();
  }, []);

  if (!fontsReady || !isLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.background }} onLayout={onLayout}>
      <KeyboardProvider>
        <ThemeProvider value={navigationTheme}>
          <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="settings"
              options={{
                headerShown: false,
                gestureEnabled: true,
              }}
            />
          </Stack>
        </ThemeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    ...Ionicons.font,
  });

  return (
    <ErrorBoundary>
      <CalculatorProvider>
        <RootLayoutNav fontsReady={fontsLoaded || !!fontError} />
      </CalculatorProvider>
    </ErrorBoundary>
  );
}

function configureRootLayout() {
  // Expo Go does not ship the native module that expo-observe loads on import.
  if (isExpoGo) return RootLayout;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Observe, ObserveRoot } = require("expo-observe") as typeof import("expo-observe");
  Observe.configure({ integrations: { "expo-router": true } });
  return ObserveRoot.wrap(RootLayout);
}

export default configureRootLayout();
