import React, { useState, useMemo, useCallback } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { AnimatedNumber } from "@/components/AnimatedNumber";

import { ColorPalette, getContrastTextColor } from "@/constants/colors";
import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import { SettingsButton } from "@/components/SettingsButton";
import { calculatePR, getPRAlgorithmValue, PR_ALGORITHM_LABELS, PR_ALGORITHMS } from "@/lib/calculator";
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

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[C.gradientTop, C.gradientMid, C.gradientBottom]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.content, { paddingTop: topPad + 20 }]}>
        <View>
          <View style={styles.headerRow}>
            <Text style={styles.screenTitle}>{t("tabPR")}</Text>
            <View style={styles.headerActions}>
              <SettingsButton />
            </View>
          </View>
        </View>

        <View style={styles.centerContainer}>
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
    },
    screenTitle: {
      fontSize: 34,
      fontFamily: "Inter_700Bold",
      color: C.text,
      letterSpacing: 0.37,
    },
    content: {
      flex: 1,
      paddingHorizontal: 20,
      gap: 16,
      paddingBottom: 20,
    },
    centerContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      position: "relative",
    },
    resultContent: {
      alignItems: "center",
      width: "100%",
      gap: 4,
    },
    resultLabel: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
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
      fontFamily: "Inter_700Bold",
      color: C.text,
      letterSpacing: -2,
      lineHeight: 96,
    },
    resultUnit: {
      fontSize: 22,
      fontFamily: "Inter_600SemiBold",
      color: C.textSecondary,
    },
    resultPlaceholder: {
      fontSize: 96,
      fontFamily: "Inter_700Bold",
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
      fontFamily: "Inter_500Medium",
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
      fontFamily: "Inter_700Bold",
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
      fontFamily: "Inter_600SemiBold",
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
      fontFamily: "Inter_600SemiBold",
      color: getContrastTextColor(C.accent),
    },
    adjBtnLabelMinus: {
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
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
      fontFamily: "Inter_600SemiBold",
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
      fontFamily: "Inter_600SemiBold",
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
      fontFamily: "Inter_600SemiBold",
      color: getContrastTextColor(C.accent),
    },
  });
}
