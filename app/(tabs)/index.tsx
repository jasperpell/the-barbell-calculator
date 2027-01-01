import React, { useRef, useCallback, useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  Keyboard,
  Alert,
  AppState,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { GlassContainer, isLiquidGlassAvailable } from "expo-glass-effect";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import Constants from "expo-constants";
import * as StoreReview from "expo-store-review";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { AnimatedNumber } from "@/components/AnimatedNumber";

import { ColorPalette, getContrastTextColor } from "@/constants/colors";
import { HEADER_TOP_GAP } from "@/constants/layout";
import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import { SettingsButton } from "@/components/SettingsButton";
import {
  calculate,
  getColorMap,
  getRemainingInventory,
  MAX_PLATES_PER_SIDE,
} from "@/lib/calculator";
import { BarbellVisual } from "@/components/BarbellVisual";
import { PlateSelectorModal } from "@/components/PlateSelectorModal";
import { ScreenFooter } from "@/components/ScreenFooter";
import { GlassSurface, useReduceTransparency } from "@/components/GlassSurface";
import { promptTextInput } from "@/lib/native-prompt";
import { shouldRequestReview } from "@/lib/review-prompt";
import { formatCalculationError, t } from "@/lib/i18n";

function cleanWeightInput(text: string): string {
  return text.split('.')[0].replace(/[^0-9]/g, "");
}

export default function CalculatorScreen() {
  const insets = useSafeAreaInsets();
  const {
    unit,
    targetInput,
    setTargetInput,
    barWeight,
    inventory,
    maxSupportedWeight,
    result,
    plateColorMode,
    plateColorBase,
    reviewPromptState,
    recordSuccessfulCalculation,
    markReviewPromptRequested,
  } = useCalculator();
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const reduceTransparency = useReduceTransparency(!isLiquidGlassAvailable());
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [webInputWidth, setWebInputWidth] = useState(0);
  // Budget 0.7em per digit in Inter Bold and leave room for the caret.
  const webFontSize = webInputWidth
    ? Math.min(44, Math.max(1, Math.floor((webInputWidth - 2) / (0.7 * Math.max(1, targetInput.length)))))
    : 44;
  const [showPlateSelector, setShowPlateSelector] = useState(false);
  const [showTargetPrompt, setShowTargetPrompt] = useState(false);
  const [showWeightErrorAlert, setShowWeightErrorAlert] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [reviewCheckPending, setReviewCheckPending] = useState(false);
  const cancelScheduledReview = useRef<(() => void) | null>(null);
  const reviewRequestInFlight = useRef(false);

  const cancelPendingReview = useCallback(() => {
    cancelScheduledReview.current?.();
    setReviewCheckPending(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      const appStateSubscription = Platform.OS === "ios"
        ? AppState.addEventListener("change", (state) => {
          if (state !== "active") cancelPendingReview();
        })
        : undefined;
      return () => {
        appStateSubscription?.remove();
        cancelPendingReview();
        setIsFocused(false);
      };
    }, [cancelPendingReview])
  );

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const completeTargetCalculation = useCallback(
    (target: string | number) => {
      cancelPendingReview();
      const targetWeight = typeof target === "number" ? target : parseFloat(target);
      if (!Number.isFinite(targetWeight) || targetWeight <= 0) return;
      const completed = calculate(
        targetWeight,
        barWeight,
        inventory,
        maxSupportedWeight,
        unit,
        plateColorMode,
        plateColorBase,
      );
      if (!completed.success || completed.plates.length === 0) return;
      recordSuccessfulCalculation();
      if (Platform.OS === "ios") setReviewCheckPending(true);
    },
    [
      barWeight,
      inventory,
      maxSupportedWeight,
      unit,
      plateColorMode,
      plateColorBase,
      cancelPendingReview,
      recordSuccessfulCalculation,
    ],
  );

  useEffect(() => {
    if (!reviewCheckPending || !isFocused) return;
    if (showPlateSelector || showTargetPrompt || showWeightErrorAlert) return;

    let active = true;
    const timeout = setTimeout(async () => {
      if (
        AppState.currentState !== "active" ||
        !result?.success ||
        result.plates.length === 0 ||
        !shouldRequestReview(reviewPromptState)
      ) {
        setReviewCheckPending(false);
        return;
      }

      const isAvailable = await StoreReview.isAvailableAsync().catch(() => false);
      if (!active) return;
      setReviewCheckPending(false);
      if (!isAvailable || AppState.currentState !== "active" || reviewRequestInFlight.current) return;

      reviewRequestInFlight.current = true;
      try {
        await StoreReview.requestReview();
        markReviewPromptRequested(Constants.expoConfig?.version ?? "unknown");
        cancelPendingReview();
      } catch {
        // A rejected native request should not start the cooldown.
      } finally {
        reviewRequestInFlight.current = false;
      }
    }, 750);

    const cancel = () => {
      active = false;
      clearTimeout(timeout);
    };
    cancelScheduledReview.current = cancel;
    return () => {
      cancel();
      cancelScheduledReview.current = null;
    };
  }, [
    cancelPendingReview,
    isFocused,
    markReviewPromptRequested,
    result,
    reviewCheckPending,
    reviewPromptState,
    showTargetPrompt,
    showWeightErrorAlert,
    showPlateSelector,
  ]);

  const selectedIncrement = useMemo(() => {
    return (
      inventory
        .filter((p) => p.weight > 0)
        .sort((a, b) => b.weight - a.weight)[0]?.weight ?? null
    );
  }, [inventory]);

  const maxTargetInput = useMemo(() => maxSupportedWeight, [maxSupportedWeight]);

  const effectiveTarget = useMemo(() => {
    const num = parseFloat(targetInput);
    if (isNaN(num) || num <= 0) return 0;
    return num;
  }, [targetInput]);

  const remainingInventory = useMemo(
    () => getRemainingInventory(inventory, result?.plates ?? []),
    [inventory, result?.plates],
  );

  const plateColorMap = useMemo(() => {
    const uniqueWeights = inventory
      .filter((p) => p.weight > 0)
      .map((p) => p.weight)
      .sort((a, b) => b - a);
    return getColorMap(uniqueWeights, plateColorMode, plateColorBase, unit);
  }, [inventory, plateColorMode, plateColorBase, unit]);

  const displayedPlates = useMemo(
    () => (result?.plates ?? []).map((plate) => ({
      ...plate,
      color: plateColorMap[plate.weight] ?? plate.color,
    })),
    [result?.plates, plateColorMap],
  );

  const platesPerSide = useMemo(
    () => (result?.plates ?? []).reduce((sum, p) => sum + p.count, 0),
    [result?.plates],
  );

  const canSelectPlateWeight = useCallback(
    (weight: number) => {
      if (platesPerSide >= MAX_PLATES_PER_SIDE) return false;
      const remaining = remainingInventory.find((p) => p.weight === weight);
      if (!remaining || remaining.quantity < 2) return false;
      const next = effectiveTarget + weight * 2;
      if (next > maxTargetInput) return false;
      const trial = calculate(
        next,
        barWeight,
        inventory,
        maxSupportedWeight,
        unit,
      );
      return trial.success;
    },
    [
      platesPerSide,
      remainingInventory,
      effectiveTarget,
      maxTargetInput,
      barWeight,
      inventory,
      maxSupportedWeight,
      unit,
    ],
  );

  const canAddPlate = useMemo(
    () => remainingInventory.some((p) => canSelectPlateWeight(p.weight)),
    [remainingInventory, canSelectPlateWeight],
  );

  const handleAddPlatePress = useCallback(() => {
    cancelScheduledReview.current?.();
    setShowPlateSelector(true);
  }, []);

  const handleClearPlatePress = useCallback(() => {
    cancelPendingReview();
    setTargetInput(String(barWeight));
  }, [cancelPendingReview, setTargetInput, barWeight]);

  const handleSelectPlate = useCallback(
    (weight: number) => {
      if (!canSelectPlateWeight(weight)) return;
      const next = Math.min(maxTargetInput, effectiveTarget + weight * 2);
      setTargetInput(String(next));
      completeTargetCalculation(next);
    },
    [canSelectPlateWeight, maxTargetInput, effectiveTarget, setTargetInput, completeTargetCalculation],
  );

  const adjust = useCallback(
    (dir: 1 | -1) => {
      if (selectedIncrement == null) return;
      const current = parseFloat(targetInput) || 0;
      const delta = selectedIncrement * 2 * dir;
      const next = Math.max(barWeight, Math.min(maxTargetInput, Math.round((current + delta) * 1000) / 1000));
      if (next === current) return;
      if (dir === 1) {
        const trial = calculate(next, barWeight, inventory, maxSupportedWeight, unit);
        if (!trial.success) return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTargetInput(next.toString());
      completeTargetCalculation(next);
    },
    [selectedIncrement, targetInput, barWeight, setTargetInput, unit, inventory, maxSupportedWeight, maxTargetInput, completeTargetCalculation]
  );

  const handleInputChange = useCallback(
    (text: string) => {
      const clean = cleanWeightInput(text);
      if (!clean) {
        setTargetInput("");
        return;
      }

      const numericValue = parseFloat(clean);
      if (Number.isNaN(numericValue)) return;

      const clampedValue = Math.min(numericValue, maxTargetInput);
      setTargetInput(String(clampedValue));
    },
    [setTargetInput, maxTargetInput]
  );

  const handleTargetWeightPress = useCallback(() => {
    if (Platform.OS === "web") {
      inputRef.current?.focus();
      return;
    }

    cancelScheduledReview.current?.();
    setShowTargetPrompt(true);
    promptTextInput({
      title: t("targetWeight"),
      keyboardType: "decimal-pad",
      onCancel: () => setShowTargetPrompt(false),
      onSubmit: (text) => {
        setShowTargetPrompt(false);
        const clean = cleanWeightInput(text);
        const numericValue = parseFloat(clean);
        if (clean && !Number.isNaN(numericValue) && numericValue > 0 && numericValue <= maxTargetInput) {
          setTargetInput(clean);
          completeTargetCalculation(clean);
        } else {
          cancelPendingReview();
          setShowWeightErrorAlert(true);
          Alert.alert(
            t("invalidWeight"),
            maxTargetInput > 0
              ? t("enterNumberUpToMax", { max: maxTargetInput })
              : t("enterNumberGreaterThanZero"),
            [{ text: t("ok"), onPress: () => setShowWeightErrorAlert(false) }],
            { onDismiss: () => setShowWeightErrorAlert(false) },
          );
        }
      },
    });
  }, [setTargetInput, maxTargetInput, completeTargetCalculation, cancelPendingReview]);

  const handleTargetInputSubmit = useCallback(() => {
    completeTargetCalculation(targetInput);
    Keyboard.dismiss();
  }, [completeTargetCalculation, targetInput]);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[C.gradientTop, C.gradientMid, C.gradientBottom]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.content, { paddingTop: topPad + HEADER_TOP_GAP }]}>
        <View style={styles.headerRow}>
          <Text style={styles.heading}>{t("tabBarbell")}</Text>
          <SettingsButton beforeOpen={cancelPendingReview} />
        </View>

        <View style={styles.barbellContainer}>
          <BarbellVisual
            plates={displayedPlates}
            unit={unit}
            perSideWeight={result?.perSideWeight}
            totalWeight={result?.totalWeight}
            barWeight={barWeight}
            isFocused={isFocused}
            onAddPlatePress={handleAddPlatePress}
            canAddPlate={canAddPlate}
            onClearPlatePress={handleClearPlatePress}
            infoMessage={
              result && result.success && result.plates.length === 0
                ? t("noPlatesNeeded")
                : undefined
            }
            errorMessage={
              result && !result.success && result.error ? formatCalculationError(result.error) : undefined
            }
          />
        </View>

      </View>

      <ScreenFooter
        style={[
          styles.targetFooter,
          isLiquidGlassAvailable() && styles.targetFooterFloating,
        ]}
        background={
          isLiquidGlassAvailable() ? undefined : (
            <>
              {Platform.OS === "ios" && (
                <BlurView
                  intensity={80}
                  tint={C.blurTintUltraThin}
                  style={StyleSheet.absoluteFill}
                />
              )}
              {C.isDark && <View style={[StyleSheet.absoluteFill, styles.footerOverlay]} />}
              <View style={styles.footerBorderTop} />
            </>
          )
        }
      >
        <Text style={styles.targetFooterLabel}>{t("weight")}</Text>
        {(() => {
          const useGlass = isLiquidGlassAvailable();
          const rowControls = (
            <>
              {selectedIncrement !== null && (
                <GlassSurface
                  borderRadius={16}
                  isInteractive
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
                    onPress={() => adjust(-1)}
                    accessibilityRole="button"
                    accessibilityLabel={t("decreaseWeightBy", { amount: selectedIncrement * 2, unit })}
                    accessibilityHint={t("reducesTargetWeight")}
                  >
                    <Ionicons
                      name="remove"
                      size={22}
                      color={useGlass ? C.text : C.accent}
                    />
                    <Text style={[styles.adjBtnLabelMinus, useGlass && styles.adjBtnLabelNeutral]}>
                      {selectedIncrement * 2}
                    </Text>
                  </Pressable>
                </GlassSurface>
              )}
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
                  onPress={handleTargetWeightPress}
                  accessibilityRole="button"
                  accessibilityLabel={t("weight")}
                  accessibilityHint={t("tapToEnterTargetWeight")}
                  accessibilityValue={{ text: targetInput ? `${targetInput} ${unit}` : t("notSet") }}
                >
                  {/* Mirror the unit's actual width so the number stays centered in the field. */}
                  <Text
                    aria-hidden
                    style={[styles.bigInputUnit, { opacity: 0 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {unit}
                  </Text>
                  {Platform.OS === "web" ? (
                    <TextInput
                      ref={inputRef}
                      onLayout={({ nativeEvent }) => setWebInputWidth(nativeEvent.layout.width)}
                      style={[styles.bigInput, { fontSize: webFontSize, paddingHorizontal: 0 }]}
                      value={targetInput}
                      onChangeText={handleInputChange}
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor={C.textTertiary}
                      returnKeyType="done"
                      onSubmitEditing={handleTargetInputSubmit}
                      selectTextOnFocus
                    />
                  ) : (
                    targetInput ? (
                      <AnimatedNumber
                        value={targetInput}
                        size={44}
                        style={styles.targetNumber}
                        adjustsFontSizeToFit
                      />
                    ) : (
                      <Text style={[styles.bigInput, styles.bigInputPlaceholder]} numberOfLines={1} adjustsFontSizeToFit>
                        0
                      </Text>
                    )
                  )}
                  <Text style={styles.bigInputUnit} numberOfLines={1} adjustsFontSizeToFit>
                    {unit}
                  </Text>
                </Pressable>
              </GlassSurface>
              {selectedIncrement !== null && (
                <GlassSurface
                  borderRadius={16}
                  isInteractive
                  tintColor={C.accent}
                  fallbackBackgroundColor={C.accent}
                  style={styles.adjBtnSurface}
                >
                  <Pressable
                    style={({ pressed }) => [
                      styles.adjBtn,
                      !useGlass && pressed && styles.adjBtnPressed,
                    ]}
                    onPress={() => adjust(1)}
                    accessibilityRole="button"
                    accessibilityLabel={t("increaseWeightBy", { amount: selectedIncrement * 2, unit })}
                    accessibilityHint={t("increasesTargetWeight")}
                  >
                    <Ionicons name="add" size={22} color={getContrastTextColor(C.accent)} />
                    <Text style={styles.adjBtnLabel}>{selectedIncrement * 2}</Text>
                  </Pressable>
                </GlassSurface>
              )}
            </>
          );

          if (useGlass) {
            return (
              <GlassContainer spacing={6} style={styles.targetInputRow}>
                {rowControls}
              </GlassContainer>
            );
          }
          return <View style={styles.targetInputRow}>{rowControls}</View>;
        })()}
      </ScreenFooter>

      <PlateSelectorModal
        visible={showPlateSelector}
        onClose={() => setShowPlateSelector(false)}
        plates={remainingInventory}
        unit={unit}
        colorMap={plateColorMap}
        onSelect={handleSelectPlate}
        canSelectWeight={canSelectPlateWeight}
      />

    </View>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    content: {
      flex: 1,
      zIndex: 1,
      paddingHorizontal: 20,
      gap: 16,
    },
    heading: {
      fontSize: 34,
      fontFamily: "Inter_700Bold",
      color: C.text,
      letterSpacing: 0.37,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      zIndex: 1,
    },
    barbellContainer: {
      flex: 1,
      overflow: "visible",
    },
    targetFooter: {
      zIndex: 2,
      elevation: 4,
      paddingHorizontal: 20,
      paddingTop: 12,
      gap: 10,
      overflow: "hidden",
      backgroundColor: Platform.OS === "ios" || C.isDark ? "transparent" : C.background,
    },
    targetFooterFloating: {
      elevation: 0,
      paddingTop: 4,
      overflow: "visible",
      backgroundColor: "transparent",
    },
    footerOverlay: {
      backgroundColor: C.isDark ? "rgba(0, 0, 0, 0.4)" : "rgba(255, 255, 255, 0.4)",
    },
    footerBorderTop: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.glassBorder,
    },
    targetFooterLabel: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: C.textSecondary,
      textAlign: "center",
    },
    targetInputRow: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 10,
    },
    bigInputSurface: {
      flex: 1,
      height: 72,
    },
    bigInputWrap: {
      flex: 1,
      height: 72,
      paddingHorizontal: 18,
      flexDirection: "row",
      gap: 4,
      alignItems: "center",
    },
    targetNumber: {
      flex: 1,
    },
    bigInput: {
      flex: 1,
      minWidth: 0,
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
      ...(Platform.OS === "ios" ? { transform: [{ translateY: 5 }] } : {}),
    },
    bigInputUnit: {
      // Leave room for the value even at large accessibility text sizes.
      maxWidth: "30%",
      fontSize: 22,
      fontFamily: "Inter_600SemiBold",
      color: C.textSecondary,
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
  });
}
