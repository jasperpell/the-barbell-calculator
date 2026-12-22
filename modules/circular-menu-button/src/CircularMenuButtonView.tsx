import { isRunningInExpoGo, requireNativeView, requireOptionalNativeModule } from "expo";
import type { ComponentType } from "react";
import { Platform, type StyleProp, type ViewStyle } from "react-native";

export type CircularMenuButtonVariant = "glass" | "accent";
export type CircularMenuButtonIconWeight = "regular" | "medium" | "semibold" | "bold";
export type AdjustButtonVariant = "accent" | "accentDim";

export type NativeCircularMenuButtonProps = {
  systemImage: string;
  variant: CircularMenuButtonVariant;
  buttonSize: number;
  iconSize: number;
  iconWeight: CircularMenuButtonIconWeight;
  iconColor?: string;
  disabledIconColor?: string;
  accentColor?: string;
  isDark: boolean;
  disabled: boolean;
  hitSlop: number;
  longPressEnabled: boolean;
  longPressDelayMs: number;
  hapticOnPress: boolean;
  label?: string;
  hint?: string;
  onButtonPress?: () => void;
  onButtonLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export type NativeAdjustButtonProps = {
  systemImage: string;
  title: string;
  variant: AdjustButtonVariant;
  buttonWidth: number;
  buttonHeight: number;
  cornerRadius: number;
  iconSize: number;
  iconWeight: CircularMenuButtonIconWeight;
  titleSize: number;
  contentGap: number;
  foregroundColor?: string;
  disabledForegroundColor?: string;
  accentColor?: string;
  isDark: boolean;
  disabled: boolean;
  hitSlop: number;
  hapticOnPress: boolean;
  label?: string;
  hint?: string;
  onButtonPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export const isNativeCircularMenuButtonAvailable =
  Platform.OS === "ios" &&
  !isRunningInExpoGo() &&
  requireOptionalNativeModule("CircularMenuButton") !== null;

export const NativeCircularMenuButtonView: ComponentType<NativeCircularMenuButtonProps> | null =
  isNativeCircularMenuButtonAvailable
    ? requireNativeView<NativeCircularMenuButtonProps>("CircularMenuButton")
    : null;

export const NativeAdjustButtonView: ComponentType<NativeAdjustButtonProps> | null =
  isNativeCircularMenuButtonAvailable
    ? requireNativeView<NativeAdjustButtonProps>("CircularMenuButton", "AdjustButton")
    : null;
