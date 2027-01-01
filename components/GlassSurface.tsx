import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { BlurView } from "expo-blur";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";

import { useTheme } from "@/hooks/useTheme";

export function useReduceTransparency(enabled = true): boolean {
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    if (!enabled || Platform.OS !== "ios") return;
    let active = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((enabled) => {
        if (active) setReduceTransparency(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setReduceTransparency,
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, [enabled]);

  return enabled ? reduceTransparency : false;
}

type GlassSurfaceProps = {
  borderRadius: number;
  isInteractive?: boolean;
  tintColor?: ColorValue;
  blurIntensity?: number;
  fallbackBackgroundColor?: ColorValue;
  fallbackOverlayColor?: ColorValue;
  fallbackBorderColor?: ColorValue;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

/**
 * Renders native Liquid Glass (`GlassView`) on iOS 26+ when available, and
 * falls back to `BlurView` (or an opaque tonal surface when Reduce
 * Transparency is on / non-iOS) elsewhere.
 */
export function GlassSurface({
  borderRadius,
  isInteractive = false,
  tintColor,
  blurIntensity = 40,
  fallbackBackgroundColor,
  fallbackOverlayColor,
  fallbackBorderColor,
  style,
  children,
}: GlassSurfaceProps) {
  const C = useTheme();
  const useLiquidGlass = isLiquidGlassAvailable();
  const reduceTransparency = useReduceTransparency(!useLiquidGlass);

  if (useLiquidGlass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        isInteractive={isInteractive}
        tintColor={tintColor}
        colorScheme={C.isDark ? "dark" : "light"}
        style={[
          {
            borderRadius,
            borderCurve: "continuous",
          },
          style,
        ]}
      >
        {children}
      </GlassView>
    );
  }

  const useBlur = Platform.OS === "ios" && !reduceTransparency;
  const resolvedFallbackBg =
    fallbackBackgroundColor ??
    (useBlur ? "transparent" : reduceTransparency ? C.surface : C.glassBg);

  return (
    <View
      style={[
        {
          borderRadius,
          overflow: "hidden",
          backgroundColor: resolvedFallbackBg,
          ...(fallbackBorderColor
            ? {
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: fallbackBorderColor,
              }
            : null),
        },
        style,
      ]}
    >
      {useBlur && (
        <BlurView
          intensity={blurIntensity}
          tint={C.blurTintUltraThin}
          style={StyleSheet.absoluteFill}
        />
      )}
      {!reduceTransparency && fallbackOverlayColor ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: fallbackOverlayColor, borderRadius },
          ]}
        />
      ) : null}
      {children}
    </View>
  );
}
