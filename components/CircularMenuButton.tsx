import React, { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { GlassSurface } from "@/components/GlassSurface";
import { getContrastTextColor } from "@/constants/colors";
import { useTheme } from "@/hooks/useTheme";
import {
  NativeCircularMenuButtonView,
  type CircularMenuButtonIconWeight,
  type CircularMenuButtonVariant,
} from "@/modules/circular-menu-button";

const DISABLED_FADE_MS = 200;
const DISABLED_OPACITY = 0.5;

export type CircularMenuButtonProps = {
  systemImage: string;
  ioniconName: React.ComponentProps<typeof Ionicons>["name"];
  variant?: CircularMenuButtonVariant;
  size?: number;
  iconSize?: number;
  ioniconSize?: number;
  iconWeight?: CircularMenuButtonIconWeight;
  iconColor?: string;
  disabledIconColor?: string;
  disabled?: boolean;
  hitSlop?: number;
  onPress: () => void;
  onLongPress?: () => void;
  longPressDelayMs?: number;
  hapticOnPress?: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
};

export function CircularMenuButton({
  systemImage,
  ioniconName,
  variant = "glass",
  size = 44,
  iconSize = 17,
  ioniconSize = 20,
  iconWeight = "medium",
  iconColor,
  disabledIconColor,
  disabled = false,
  hitSlop = 0,
  onPress,
  onLongPress,
  longPressDelayMs = 600,
  hapticOnPress = false,
  accessibilityLabel,
  accessibilityHint,
}: CircularMenuButtonProps) {
  const C = useTheme();
  const resolvedIconColor =
    iconColor ?? (variant === "accent" ? getContrastTextColor(C.accent) : C.text);
  const resolvedDisabledIconColor = disabledIconColor ?? C.textTertiary;

  if (NativeCircularMenuButtonView) {
    return (
      <NativeCircularMenuButtonView
        systemImage={systemImage}
        variant={variant}
        buttonSize={size}
        iconSize={iconSize}
        iconWeight={iconWeight}
        iconColor={resolvedIconColor}
        disabledIconColor={resolvedDisabledIconColor}
        accentColor={C.accent}
        isDark={C.isDark}
        disabled={disabled}
        hitSlop={hitSlop}
        longPressEnabled={Boolean(onLongPress)}
        longPressDelayMs={longPressDelayMs}
        hapticOnPress={hapticOnPress}
        label={accessibilityLabel}
        hint={accessibilityHint}
        onButtonPress={onPress}
        onButtonLongPress={onLongPress}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <CircularMenuButtonFallback
      ioniconName={ioniconName}
      variant={variant}
      size={size}
      ioniconSize={ioniconSize}
      iconColor={resolvedIconColor}
      disabledIconColor={resolvedDisabledIconColor}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      onLongPress={onLongPress}
      longPressDelayMs={longPressDelayMs}
      hapticOnPress={hapticOnPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    />
  );
}

type FallbackProps = {
  ioniconName: React.ComponentProps<typeof Ionicons>["name"];
  variant: CircularMenuButtonVariant;
  size: number;
  ioniconSize: number;
  iconColor: string;
  disabledIconColor: string;
  disabled: boolean;
  hitSlop: number;
  onPress: () => void;
  onLongPress?: () => void;
  longPressDelayMs: number;
  hapticOnPress: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
};

function CircularMenuButtonFallback({
  ioniconName,
  variant,
  size,
  ioniconSize,
  iconColor,
  disabledIconColor,
  disabled,
  hitSlop,
  onPress,
  onLongPress,
  longPressDelayMs,
  hapticOnPress,
  accessibilityLabel,
  accessibilityHint,
}: FallbackProps) {
  const C = useTheme();
  const longPressRef = useRef(false);
  const reduceMotion = useReducedMotion();
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const disabledProgress = useSharedValue(disabled ? 1 : 0);
  const useLiquidGlass = isLiquidGlassAvailable();

  useEffect(() => {
    if (Platform.OS !== "ios" || useLiquidGlass) return;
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
  }, [useLiquidGlass]);

  useEffect(() => {
    const target = disabled ? 1 : 0;
    disabledProgress.value = reduceMotion
      ? target
      : withTiming(target, { duration: DISABLED_FADE_MS });
  }, [disabled, disabledProgress, reduceMotion]);

  const radius = size / 2;
  const useBlur = Platform.OS === "ios" && !reduceTransparency;

  const glassContainerStyle = useAnimatedStyle(() => ({
    opacity: variant === "glass" ? 1 - disabledProgress.value * (1 - DISABLED_OPACITY) : 1,
  }));

  const accentEnabledStyle = useAnimatedStyle(() => ({
    opacity: 1 - disabledProgress.value,
  }));

  const accentDisabledStyle = useAnimatedStyle(() => ({
    opacity: disabledProgress.value,
  }));

  const handlePressIn = useCallback(() => {
    longPressRef.current = false;
  }, []);

  const handleLongPress = useCallback(() => {
    if (!onLongPress || disabled) return;
    longPressRef.current = true;
    onLongPress();
  }, [disabled, onLongPress]);

  const handlePress = useCallback(() => {
    const wasLongPress = longPressRef.current;
    longPressRef.current = false;
    if (wasLongPress || disabled) return;
    if (hapticOnPress) {
      Haptics.selectionAsync();
    }
    onPress();
  }, [disabled, hapticOnPress, onPress]);

  if (useLiquidGlass) {
    const isEnabledAccent = variant === "accent" && !disabled;
    const resolvedTint = isEnabledAccent ? C.accent : undefined;
    const resolvedColor =
      disabled && variant === "accent" ? disabledIconColor : iconColor;

    return (
      <GlassSurface
        borderRadius={radius}
        isInteractive={!disabled}
        tintColor={resolvedTint}
        style={{ width: size, height: size }}
      >
        <Pressable
          onPressIn={onLongPress ? handlePressIn : undefined}
          onLongPress={onLongPress ? handleLongPress : undefined}
          delayLongPress={onLongPress ? longPressDelayMs : undefined}
          onPress={handlePress}
          disabled={disabled}
          hitSlop={hitSlop}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={accessibilityHint}
          accessibilityState={{ disabled }}
          style={{
            width: size,
            height: size,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons
            name={ioniconName}
            size={ioniconSize}
            color={resolvedColor}
            style={
              disabled && variant === "glass" ? { opacity: DISABLED_OPACITY } : undefined
            }
          />
        </Pressable>
      </GlassSurface>
    );
  }

  const buttonNode = (
    <Pressable
      onPressIn={onLongPress ? handlePressIn : undefined}
      onLongPress={onLongPress ? handleLongPress : undefined}
      delayLongPress={onLongPress ? longPressDelayMs : undefined}
      onPress={handlePress}
      disabled={disabled}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
        variant === "glass" && {
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: C.glassBorder,
          backgroundColor: useBlur ? "transparent" : reduceTransparency ? C.surface : C.glassBg,
        },
        pressed && !disabled && styles.pressed,
      ]}
    >
      {variant === "glass" ? (
        <>
          {useBlur && (
            <BlurView intensity={30} tint={C.blurTintUltraThin} style={StyleSheet.absoluteFill} />
          )}
          {!reduceTransparency && (
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: C.glassHighlight, borderRadius: radius },
              ]}
            />
          )}
          <Ionicons name={ioniconName} size={ioniconSize} color={iconColor} />
        </>
      ) : (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: C.accent, borderRadius: radius },
              accentEnabledStyle,
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: reduceTransparency ? C.surface : C.glassBg,
                borderRadius: radius,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: C.glassBorder,
              },
              accentDisabledStyle,
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.iconLayer, accentEnabledStyle]}
          >
            <Ionicons name={ioniconName} size={ioniconSize} color={iconColor} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.iconLayer, accentDisabledStyle]}
          >
            <Ionicons name={ioniconName} size={ioniconSize} color={disabledIconColor} />
          </Animated.View>
        </>
      )}
    </Pressable>
  );

  if (variant === "glass") {
    return <Animated.View style={glassContainerStyle}>{buttonNode}</Animated.View>;
  }
  return buttonNode;
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconLayer: {
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.7,
  },
});
