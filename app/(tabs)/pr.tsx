import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Alert,
  Modal,
  TextInput,
  LayoutAnimation,
  UIManager,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { GlassContainer, isLiquidGlassAvailable } from "expo-glass-effect";
import { Host } from "@expo/ui";
import { RoundedRectangle } from "@expo/ui/swift-ui";
import {
  Animation,
  animation,
  blur,
  foregroundStyle,
  frame,
} from "@expo/ui/swift-ui/modifiers";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { AnimatedNumber } from "@/components/AnimatedNumber";

import { ColorPalette, getContrastTextColor, hexToRgba } from "@/constants/colors";
import { HEADER_TOP_GAP } from "@/constants/layout";
import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import { SettingsButton } from "@/components/SettingsButton";
import {
  calculatePR,
  getPRAlgorithmValue,
  getPRGlowIntensity,
  PR_ALGORITHM_LABELS,
  PR_ALGORITHMS,
} from "@/lib/calculator";
import { promptTextInput } from "@/lib/native-prompt";
import { ScreenTopShadow } from "@/components/ScreenTopShadow";
import { ScreenFooter } from "@/components/ScreenFooter";
import { GlassSurface, useReduceTransparency } from "@/components/GlassSurface";
import { t } from "@/lib/i18n";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const MIN_REPS = 1;
const MAX_REPS = 36;
const MIN_WEIGHT = 0.5;
const GLOW_MIN_SCALE = 0.65;
const GLOW_SCALE_RANGE = 0.6;
const GLOW_MIN_OPACITY = 0.5;
const GLOW_OPACITY_RANGE = 0.5;
const GLOW_BASE_HEIGHT = 76;
const GLOW_CORNER_RADIUS = 32;
const GLOW_BLUR_RADIUS = 64;
const GLOW_SPRING = { damping: 20, stiffness: 120, mass: 1 };
const SUPPORTS_FILTER_BLUR =
  Platform.OS === "web" ||
  (Platform.OS === "android" && typeof Platform.Version === "number" && Platform.Version >= 31);

/** Estimates a stretched glow width matching the 96pt rounded bold 1RM digits. */
function getPRGlowWidth(formattedValue: string): number {
  let width = 0;
  for (const ch of formattedValue) {
    width += ch === "," || ch === "." ? 26 : 58;
  }
  return Math.max(160, width + 72);
}

function WeightInputModalWeb({
  unit,
  initialValue,
  onConfirm,
  onClose,
  C,
}: {
  unit: string;
  initialValue: string;
  onConfirm: (value: string) => void;
  onClose: () => void;
  C: ColorPalette;
}) {
  const [value, setValue] = useState(initialValue);
  const styles = useMemo(() => makeStyles(C), [C]);

  const handleConfirm = () => {
    const clean = value.replace(/[^0-9.]/g, "");
    const isValidFormat = clean === "" || /^\d*\.?\d*$/.test(clean);
    if (!isValidFormat) {
      Alert.alert(t("invalidWeight"), t("enterValidNumber"));
      return;
    }
    const num = parseFloat(clean);
    if (!clean || isNaN(num) || num < MIN_WEIGHT) {
      Alert.alert(t("invalidWeight"), t("enterWeightAtLeast", { min: MIN_WEIGHT }));
      return;
    }
    onConfirm(String(num));
    onClose();
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.androidDialog} onPress={() => {}}>
          <TextInput
            style={styles.androidDialogInput}
            value={value}
            onChangeText={(t) => setValue(t.replace(/[^0-9.]/g, ""))}
            keyboardType="decimal-pad"
            placeholder={t("weightPlaceholder", { unit })}
            placeholderTextColor={C.textTertiary}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleConfirm}
          />
          <View style={styles.androidDialogActions}>
            <Pressable style={styles.androidDialogCancel} onPress={onClose}>
              <Text style={styles.androidDialogCancelText}>{t("cancel")}</Text>
            </Pressable>
            <Pressable style={styles.androidDialogConfirm} onPress={handleConfirm}>
              <Text style={styles.androidDialogConfirmText}>{t("ok")}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function PRScreen() {
  const insets = useSafeAreaInsets();
  const { unit, targetInput, setTargetInput, prAlgorithms, prReps, setPRReps } = useCalculator();
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const reduceTransparency = useReduceTransparency(!isLiquidGlassAvailable());
  const reduceMotion = useReducedMotion();
  const [showWeightModal, setShowWeightModal] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const weightNum = parseFloat(targetInput);
  const hasValidInput = !isNaN(weightNum) && weightNum >= MIN_WEIGHT && prReps >= MIN_REPS;

  const prResult = useMemo(() => {
    if (!hasValidInput) return null;
    return calculatePR(weightNum, prReps, prAlgorithms);
  }, [weightNum, prReps, prAlgorithms, hasValidInput]);

  const handleWeightPress = useCallback(() => {
    if (Platform.OS === "web") {
      setShowWeightModal(true);
      return;
    }

    promptTextInput({
      title: "",
      message: t("enterWeightYouLifted"),
      keyboardType: "decimal-pad",
      onSubmit: (text) => {
        const clean = text.replace(/[^0-9.]/g, "");
        const isValidFormat = clean === "" || /^\d*\.?\d*$/.test(clean);
        if (!isValidFormat) {
          Alert.alert(t("invalidWeight"), t("enterValidNumber"));
          return;
        }
        const num = parseFloat(clean);
        if (clean && !isNaN(num) && num >= MIN_WEIGHT) {
          setTargetInput(String(num));
        } else if (clean) {
          Alert.alert(t("invalidWeight"), t("enterWeightAtLeast", { min: MIN_WEIGHT }));
        }
      },
    });
  }, [setTargetInput]);

  const adjustReps = useCallback((delta: 1 | -1) => {
    setPRReps((prev) => {
      const next = prev + delta;
      if (next < MIN_REPS || next > MAX_REPS) return prev;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return next;
    });
  }, [setPRReps]);

  const activeAlgos = useMemo(() => {
    return PR_ALGORITHMS.filter((a) => prAlgorithms.includes(a));
  }, [prAlgorithms]);

  const glowColor = useMemo(() => {
    const base = C.isDark ? C.accentLight : C.accent;
    return hexToRgba(base, C.isDark ? 0.58 : 0.34);
  }, [C.accent, C.accentLight, C.isDark]);

  const glowFallbackGradient = useMemo(() => {
    const coreColor = C.isDark ? C.accentLight : C.accent;
    const core = hexToRgba(coreColor, C.isDark ? 0.34 : 0.2);
    const mid = hexToRgba(C.accent, C.isDark ? 0.18 : 0.11);
    const outer = hexToRgba(C.accent, C.isDark ? 0.05 : 0.03);
    const edge = hexToRgba(C.accent, 0);
    return `radial-gradient(ellipse closest-side at 50% 50%, ${core} 0%, ${mid} 38%, ${outer} 68%, ${edge} 100%)`;
  }, [C.accent, C.accentLight, C.isDark]);

  const formattedPR = prResult ? prResult.oneRepMax.toLocaleString("en-US") : "";
  const glowWidth = formattedPR ? getPRGlowWidth(formattedPR) : 140;

  const targetIntensity = prResult ? getPRGlowIntensity(prReps) : 0;
  const targetOpacity = prResult ? GLOW_MIN_OPACITY + GLOW_OPACITY_RANGE * targetIntensity : 0;

  const glowIntensity = useSharedValue(targetIntensity);
  const glowOpacity = useSharedValue(targetOpacity);

  useEffect(() => {
    glowIntensity.value = reduceMotion
      ? targetIntensity
      : withSpring(targetIntensity, GLOW_SPRING);
    glowOpacity.value = reduceMotion
      ? targetOpacity
      : withSpring(targetOpacity, GLOW_SPRING);
  }, [glowIntensity, glowOpacity, reduceMotion, targetIntensity, targetOpacity]);

  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [
      { translateY: 10 },
      { scale: GLOW_MIN_SCALE + GLOW_SCALE_RANGE * glowIntensity.value },
    ],
  }));

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[C.gradientTop, C.gradientMid, C.gradientBottom]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.content, { paddingTop: topPad + HEADER_TOP_GAP }]}>
        <View>
          <View style={styles.headerRow}>
            <Text style={styles.screenTitle}>{t("tabPR")}</Text>
            <View style={styles.headerActions}>
              <SettingsButton />
            </View>
          </View>
        </View>

        <View style={styles.centerContainer}>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.resultGlowWrap, glowAnimatedStyle]}
          >
            {Platform.OS === "ios" ? (
              <Host style={StyleSheet.absoluteFill} ignoreSafeArea="all" pointerEvents="none">
                <RoundedRectangle
                  cornerRadius={GLOW_CORNER_RADIUS}
                  modifiers={[
                    foregroundStyle(glowColor),
                    frame({ width: glowWidth, height: GLOW_BASE_HEIGHT }),
                    ...(reduceMotion ? [] : [animation(Animation.spring(), glowWidth)]),
                    blur(GLOW_BLUR_RADIUS),
                    frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: "center" }),
                  ]}
                />
              </Host>
            ) : SUPPORTS_FILTER_BLUR ? (
              <View style={[StyleSheet.absoluteFill, styles.resultGlowBlurWrap]}>
                <View
                  style={{
                    width: glowWidth,
                    height: GLOW_BASE_HEIGHT,
                    borderRadius: GLOW_CORNER_RADIUS,
                    backgroundColor: glowColor,
                  }}
                />
              </View>
            ) : (
              <View
                style={{
                  width: glowWidth + 120,
                  height: GLOW_BASE_HEIGHT + 96,
                  backgroundImage: glowFallbackGradient,
                }}
              />
            )}
          </Animated.View>
          <View style={styles.resultContent}>
            <Text style={styles.resultLabel}>{t("estimated1RM")}</Text>
            {prResult ? (
              <View style={styles.resultValueContainer}>
                <View style={styles.resultValueSpacer} />
                <View style={styles.resultValueRow}>
                  <AnimatedNumber value={prResult.oneRepMax} size={96} />
                </View>
                <View style={styles.resultUnitContainer}>
                  <Text style={styles.resultUnit}>{unit}</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.resultPlaceholder}>—</Text>
            )}
          </View>
        </View>
      </View>

      <ScreenTopShadow topInset={topPad} />

      {/* Bottom input footer — mirrors the barbell screen's targetFooter */}
      <ScreenFooter
        style={[
          styles.inputFooter,
          isLiquidGlassAvailable() && styles.inputFooterFloating,
        ]}
        background={
          isLiquidGlassAvailable() ? undefined : (
            <>
              {Platform.OS === "ios" && (
                <BlurView intensity={80} tint={C.blurTintUltraThin} style={StyleSheet.absoluteFill} />
              )}
              {C.isDark && <View style={[StyleSheet.absoluteFill, styles.footerOverlay]} />}
              <View style={styles.footerBorderTop} />
            </>
          )
        }
      >

        {/* Weight Lifted row */}
        <Text style={styles.footerLabel}>{t("weightLifted")}</Text>
        <GlassSurface
          borderRadius={16}
          isInteractive
          blurIntensity={40}
          fallbackOverlayColor={C.glassBg}
          fallbackBorderColor={C.glassBorder}
          style={styles.bigInputSurface}
        >
          <Pressable
            style={styles.bigInputWrap}
            onPress={handleWeightPress}
            accessibilityRole="button"
            accessibilityLabel={t("liftWeightInput")}
            accessibilityHint={t("tapToEnterWeight")}
            accessibilityValue={{ text: targetInput ? `${targetInput} ${unit}` : t("notSet") }}
          >
            <AnimatedNumber
              value={targetInput || "0"}
              size={44}
            />
            <View style={styles.bigInputUnitWrap} pointerEvents="none">
              <Text style={styles.bigInputUnit}>{unit}</Text>
            </View>
          </Pressable>
        </GlassSurface>

        {/* Reps row */}
        <Text style={styles.footerLabel}>{t("repsPerformed")}</Text>
        {(() => {
          const useGlass = isLiquidGlassAvailable();
          const minusDisabled = prReps <= MIN_REPS;
          const plusDisabled = prReps >= MAX_REPS;
          const repsControls = (
            <>
              <GlassSurface
                borderRadius={16}
                isInteractive={!minusDisabled}
                blurIntensity={40}
                fallbackBackgroundColor={reduceTransparency ? C.surface : C.accentDim}
                fallbackOverlayColor={C.glassBg}
                fallbackBorderColor={reduceTransparency ? C.glassBorder : undefined}
                style={styles.adjBtnSurface}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.adjBtn,
                    !useGlass && pressed && styles.adjBtnPressed,
                  ]}
                  onPress={() => adjustReps(-1)}
                  disabled={minusDisabled}
                  accessibilityRole="button"
                  accessibilityLabel={t("decreaseReps")}
                >
                  <Ionicons
                    name="remove"
                    size={22}
                    color={minusDisabled ? C.textTertiary : useGlass ? C.text : C.accent}
                  />
                  <Text
                    style={[
                      styles.adjBtnLabelMinus,
                      useGlass && styles.adjBtnLabelNeutral,
                      minusDisabled && { color: C.textTertiary },
                    ]}
                  >
                    1
                  </Text>
                </Pressable>
              </GlassSurface>

              <GlassSurface
                borderRadius={16}
                isInteractive={false}
                blurIntensity={40}
                fallbackOverlayColor={C.glassBg}
                fallbackBorderColor={C.glassBorder}
                style={styles.repsDisplaySurface}
              >
                <View style={styles.repsDisplay}>
                  <AnimatedNumber value={prReps} size={44} />
                </View>
              </GlassSurface>

              <GlassSurface
                borderRadius={16}
                isInteractive={!plusDisabled}
                tintColor={plusDisabled ? undefined : C.accent}
                fallbackBackgroundColor={plusDisabled ? undefined : C.accent}
                fallbackBorderColor={plusDisabled && reduceTransparency ? C.glassBorder : undefined}
                style={styles.adjBtnSurface}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.adjBtn,
                    !useGlass && pressed && styles.adjBtnPressed,
                  ]}
                  onPress={() => adjustReps(1)}
                  disabled={plusDisabled}
                  accessibilityRole="button"
                  accessibilityLabel={t("increaseReps")}
                >
                  <Ionicons
                    name="add"
                    size={22}
                    color={plusDisabled ? C.textTertiary : getContrastTextColor(C.accent)}
                  />
                  <Text
                    style={[
                      styles.adjBtnLabel,
                      plusDisabled && { color: C.textTertiary },
                    ]}
                  >
                    1
                  </Text>
                </Pressable>
              </GlassSurface>
            </>
          );

          if (useGlass) {
            return (
              <GlassContainer spacing={6} style={styles.repsRow}>
                {repsControls}
              </GlassContainer>
            );
          }
          return <View style={styles.repsRow}>{repsControls}</View>;
        })()}
      </ScreenFooter>

      {showWeightModal && (
        <WeightInputModalWeb
          unit={unit}
          initialValue={targetInput}
          onConfirm={(v) => setTargetInput(v)}
          onClose={() => setShowWeightModal(false)}
          C={C}
        />
      )}
    </View>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
    },
    screenTitle: {
      fontSize: 34,
      fontWeight: "700",
      color: C.text,
      letterSpacing: 0.37,
    },
    content: {
      flex: 1,
      gap: 16,
      paddingBottom: 20,
    },
    centerContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      position: "relative",
      overflow: "visible",
    },
    resultGlowWrap: {
      alignItems: "center",
      justifyContent: "center",
    },
    resultGlowBlurWrap: {
      alignItems: "center",
      justifyContent: "center",
      filter: [{ blur: GLOW_BLUR_RADIUS }],
    },
    resultContent: {
      alignItems: "center",
      width: "100%",
      paddingHorizontal: 20,
      gap: 4,
    },
    resultLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: C.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    resultValueContainer: {
      flexDirection: "row",
      width: "100%",
    },
    resultValueSpacer: {
      flex: 1,
    },
    resultValueRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "center",
    },
    resultUnitContainer: {
      flex: 1,
      justifyContent: "flex-end",
      paddingBottom: 18,
      paddingLeft: 6,
    },
    resultValue: {
      fontSize: 96,
      fontWeight: "700",
      color: C.text,
      letterSpacing: -2,
      lineHeight: 96,
    },
    resultUnit: {
      fontSize: 22,
      fontWeight: "600",
      color: C.textSecondary,
    },
    resultPlaceholder: {
      fontSize: 96,
      fontWeight: "700",
      color: C.textTertiary,
      letterSpacing: -2,
      lineHeight: 96,
    },
    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    // Bottom footer — mirrors barbell targetFooter
    inputFooter: {
      paddingHorizontal: 20,
      paddingTop: 12,
      gap: 10,
      overflow: "hidden",
      backgroundColor: Platform.OS === "ios" || C.isDark ? "transparent" : C.background,
    },
    inputFooterFloating: {
      elevation: 0,
      paddingTop: 4,
      overflow: "visible",
      backgroundColor: "transparent",
    },
    footerOverlay: {
      backgroundColor: "rgba(0, 0, 0, 0.4)",
    },
    footerBorderTop: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.glassBorder,
    },
    footerLabel: {
      fontSize: 13,
      fontWeight: "500",
      color: C.textSecondary,
      textAlign: "center",
    },
    // Weight input (same as barbell bigInputWrap)
    bigInputSurface: {
      height: 72,
    },
    bigInputWrap: {
      height: 72,
      paddingHorizontal: 18,
      justifyContent: "center",
      alignItems: "center",
    },
    bigInput: {
      fontSize: 44,
      fontWeight: "700",
      color: C.text,
      letterSpacing: -1,
      textAlign: "center",
      paddingVertical: 0,
      lineHeight: 44,
    },
    bigInputPlaceholder: {
      color: C.textTertiary,
    },
    bigInputUnitWrap: {
      position: "absolute",
      right: 18,
      top: 0,
      bottom: 0,
      justifyContent: "center",
    },
    bigInputUnit: {
      fontSize: 22,
      fontWeight: "600",
      color: C.textSecondary,
    },
    // Reps row (same pattern as barbell targetInputRow)
    repsRow: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 10,
    },
    adjBtnSurface: {
      width: 72,
      height: 72,
    },
    adjBtn: {
      width: 72,
      height: 72,
      alignItems: "center",
      justifyContent: "center",
      gap: 3,
    },
    adjBtnPressed: {
      opacity: 0.6,
    },
    adjBtnLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: getContrastTextColor(C.accent),
    },
    adjBtnLabelMinus: {
      fontSize: 12,
      fontWeight: "600",
      color: C.accent,
    },
    adjBtnLabelNeutral: {
      color: C.text,
    },
    repsDisplaySurface: {
      flex: 1,
      height: 72,
    },
    repsDisplay: {
      flex: 1,
      height: 72,
      paddingHorizontal: 18,
      justifyContent: "center",
      alignItems: "center",
    },
    // Web modal
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      alignItems: "center",
      justifyContent: "center",
    },
    androidDialog: {
      width: "80%",
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 20,
      gap: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.glassBorder,
    },
    androidDialogInput: {
      backgroundColor: C.surface,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 18,
      fontWeight: "600",
      color: C.text,
    },
    androidDialogActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 8,
    },
    androidDialogCancel: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 10,
    },
    androidDialogCancelText: {
      fontSize: 16,
      fontWeight: "600",
      color: C.textSecondary,
    },
    androidDialogConfirm: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 10,
      backgroundColor: C.accent,
    },
    androidDialogConfirmText: {
      fontSize: 16,
      fontWeight: "600",
      color: getContrastTextColor(C.accent),
    },
  });
}
