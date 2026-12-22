import React, { useCallback, useEffect, useState } from "react";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { getContrastTextColor } from "@/constants/colors";
import { useTheme } from "@/hooks/useTheme";
import {
  NativeAdjustButtonView,
  type AdjustButtonVariant,
  type CircularMenuButtonIconWeight,
} from "@/modules/circular-menu-button";

const DISABLED_FADE_MS = 200;

export type AdjustButtonProps = {
  systemImage: string;
  ioniconName: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  variant: AdjustButtonVariant;
  width?: number;
  height?: number;
  cornerRadius?: number;
  iconSize?: number;
  ioniconSize?: number;
  iconWeight?: CircularMenuButtonIconWeight;
  titleSize?: number;
  contentGap?: number;
  foregroundColor?: string;
  disabledForegroundColor?: string;
  disabled?: boolean;
  hitSlop?: number;
  hapticOnPress?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
};

export function AdjustButton({
  systemImage,
  ioniconName,
  title,
  variant,
  width = 72,
  height = 72,
  cornerRadius = 14,
  iconSize = 20,
  ioniconSize = 22,
  iconWeight = "semibold",
  titleSize = 12,
  contentGap = 3,
  foregroundColor,
  disabledForegroundColor,
  disabled = false,
  hitSlop = 0,
  hapticOnPress = false,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: AdjustButtonProps) {
  const C = useTheme();
  const resolvedForeground =
    foregroundColor ?? (variant === "accent" ? getContrastTextColor(C.accent) : C.accent);
  const resolvedDisabledForeground = disabledForegroundColor ?? C.textTertiary;

  if (NativeAdjustButtonView) {
    return (
      <NativeAdjustButtonView
        systemImage={systemImage}
        title={title}
        variant={variant}
        buttonWidth={width}
        buttonHeight={height}
        cornerRadius={cornerRadius}
        iconSize={iconSize}
        iconWeight={iconWeight}
        titleSize={titleSize}
        contentGap={contentGap}
        foregroundColor={resolvedForeground}
        disabledForegroundColor={resolvedDisabledForeground}
        accentColor={C.accent}
        isDark={C.isDark}
        disabled={disabled}
        hitSlop={hitSlop}
        hapticOnPress={hapticOnPress}
        label={accessibilityLabel}
        hint={accessibilityHint}
        onButtonPress={onPress}
        style={{ width, height }}
      />
    );
  }

  return (
    <AdjustButtonFallback
      ioniconName={ioniconName}
      title={title}
      variant={variant}
      width={width}
      height={height}
      cornerRadius={cornerRadius}
      ioniconSize={ioniconSize}
      titleSize={titleSize}
      contentGap={contentGap}
      foregroundColor={resolvedForeground}
      disabledForegroundColor={resolvedDisabledForeground}
      disabled={disabled}
      hitSlop={hitSlop}
      hapticOnPress={hapticOnPress}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    />
  );
}

type FallbackProps = {
  ioniconName: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  variant: AdjustButtonVariant;
  width: number;
  height: number;
  cornerRadius: number;
  ioniconSize: number;
  titleSize: number;
  contentGap: number;
  foregroundColor: string;
  disabledForegroundColor: string;
  disabled: boolean;
  hitSlop: number;
  hapticOnPress: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
};

function AdjustButtonFallback({
  ioniconName,
  title,
  variant,
  width,
  height,
  cornerRadius,
  ioniconSize,
  titleSize,
  contentGap,
  foregroundColor,
  disabledForegroundColor,
  disabled,
  hitSlop,
  hapticOnPress,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: FallbackProps) {
  const C = useTheme();
  const reduceMotion = useReducedMotion();
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const disabledProgress = useSharedValue(disabled ? 1 : 0);

  useEffect(() => {
    if (Platform.OS !== "ios") return;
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
  }, []);

  useEffect(() => {
    const target = disabled ? 1 : 0;
    disabledProgress.value = reduceMotion
      ? target
      : withTiming(target, { duration: DISABLED_FADE_MS });
  }, [disabled, disabledProgress, reduceMotion]);

  const useBlur = Platform.OS === "ios" && !reduceTransparency && variant === "accentDim";

  const enabledLayerStyle = useAnimatedStyle(() => ({
    opacity: 1 - disabledProgress.value,
  }));

  const disabledLayerStyle = useAnimatedStyle(() => ({
    opacity: disabledProgress.value,
  }));

  const handlePress = useCallback(() => {
    if (disabled) return;
    if (hapticOnPress) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  }, [disabled, hapticOnPress, onPress]);

  return (
    <Pressable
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
          width,
          height,
          borderRadius: cornerRadius,
        },
        pressed && !disabled && styles.pressed,
      ]}
    >
      {useBlur && (
        <BlurView intensity={40} tint={C.blurTintUltraThin} style={StyleSheet.absoluteFill} />
      )}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: variant === "accent" ? C.accent : C.accentDim,
            borderRadius: cornerRadius,
          },
          enabledLayerStyle,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: reduceTransparency ? C.surface : C.glassBg,
            borderRadius: cornerRadius,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: C.glassBorder,
          },
          disabledLayerStyle,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.contentLayer,
          { gap: contentGap },
          enabledLayerStyle,
        ]}
      >
        <Ionicons name={ioniconName} size={ioniconSize} color={foregroundColor} />
        <Text
          style={[styles.label, { fontSize: titleSize, color: foregroundColor }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {title}
        </Text>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.contentLayer,
          { gap: contentGap },
          disabledLayerStyle,
        ]}
      >
        <Ionicons name={ioniconName} size={ioniconSize} color={disabledForegroundColor} />
        <Text
          style={[styles.label, { fontSize: titleSize, color: disabledForegroundColor }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {title}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  contentLayer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontVariant: ["tabular-nums"],
  },
  pressed: {
    opacity: 0.6,
  },
});
