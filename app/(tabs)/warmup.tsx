import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { ScreenFooter } from "@/components/ScreenFooter";
import { ScreenTopShadow } from "@/components/ScreenTopShadow";
import { SettingsButton } from "@/components/SettingsButton";
import type { ColorPalette } from "@/constants/colors";
import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import { promptTextInput } from "@/lib/native-prompt";
import { calculateWarmup, type WarmupSet } from "@/lib/warmup";

const MIN_WEIGHT = 0.5;

function formatWeight(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

function platesPerSide(set: WarmupSet): string {
  if (set.result.plates.length === 0) return "Empty bar";
  return set.result.plates
    .map((plate) => (plate.count > 1 ? `${formatWeight(plate.weight)} × ${plate.count}` : formatWeight(plate.weight)))
    .join("  ·  ");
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
    const num = parseFloat(clean);
    if (!clean || isNaN(num) || num < MIN_WEIGHT) {
      Alert.alert("Invalid weight", `Please enter a weight of at least ${MIN_WEIGHT}.`);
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
            placeholder={`Weight (${unit})`}
            placeholderTextColor={C.textTertiary}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleConfirm}
          />
          <View style={styles.androidDialogActions}>
            <Pressable style={styles.androidDialogCancel} onPress={onClose}>
              <Text style={styles.androidDialogCancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.androidDialogConfirm} onPress={handleConfirm}>
              <Text style={styles.androidDialogConfirmText}>OK</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function WarmupScreen() {
  const insets = useSafeAreaInsets();
  const { unit, targetInput, setTargetInput, barWeight, inventory, plateColorMode, plateColorBase } =
    useCalculator();
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [showWeightModal, setShowWeightModal] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const workingWeight = parseFloat(targetInput);
  const hasValidInput = !isNaN(workingWeight) && workingWeight >= MIN_WEIGHT;

  const sets = useMemo(() => {
    if (!hasValidInput) return [];
    return calculateWarmup(workingWeight, barWeight, inventory, unit, plateColorMode, plateColorBase);
  }, [hasValidInput, workingWeight, barWeight, inventory, unit, plateColorMode, plateColorBase]);

  const handleWeightPress = useCallback(() => {
    if (Platform.OS === "web") {
      setShowWeightModal(true);
      return;
    }
    promptTextInput({
      title: "",
      message: "Enter your working weight",
      keyboardType: "decimal-pad",
      onSubmit: (text) => {
        const clean = text.replace(/[^0-9.]/g, "");
        const num = parseFloat(clean);
        if (clean && !isNaN(num) && num >= MIN_WEIGHT) {
          setTargetInput(String(num));
        } else if (clean) {
          Alert.alert("Invalid weight", `Please enter a weight of at least ${MIN_WEIGHT}.`);
        }
      },
    });
  }, [setTargetInput]);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[C.gradientTop, C.gradientMid, C.gradientBottom]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.content, { paddingTop: topPad + 20 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.screenTitle}>Warmup</Text>
          <View style={styles.headerActions}>
            <SettingsButton />
          </View>
        </View>
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {sets.length === 0 ? (
            <Text style={styles.placeholder}>Enter a working weight to build your warmup ramp.</Text>
          ) : (
            sets.map((set) => (
              <View
                key={`${set.percent}-${set.result.totalWeight}`}
                style={[styles.setRow, set.isWorkingSet && styles.setRowWorking]}
              >
                <View style={styles.setMain}>
                  <Text style={[styles.setWeight, set.isWorkingSet && styles.setWeightWorking]}>
                    {formatWeight(set.result.totalWeight)} {unit}
                  </Text>
                  <Text style={styles.setPlates}>{platesPerSide(set)} per side</Text>
                </View>
                <View style={styles.setMeta}>
                  <Text style={[styles.setPercent, set.isWorkingSet && styles.setPercentWorking]}>
                    {set.isWorkingSet ? "Working" : set.percent === 0 ? "Bar" : `${set.percent}%`}
                  </Text>
                  {set.reps !== null && <Text style={styles.setReps}>× {set.reps}</Text>}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      <ScreenTopShadow topInset={topPad} />

      <ScreenFooter
        style={styles.inputFooter}
        background={
          <>
            {Platform.OS === "ios" && (
              <BlurView intensity={80} tint={C.blurTintUltraThin} style={StyleSheet.absoluteFill} />
            )}
            {C.isDark && <View style={[StyleSheet.absoluteFill, styles.footerOverlay]} />}
            <View style={styles.footerBorderTop} />
          </>
        }
      >
        <Text style={styles.footerLabel}>Working Weight</Text>
        <Pressable
          style={styles.bigInputWrap}
          onPress={handleWeightPress}
          accessibilityRole="button"
          accessibilityLabel="Working weight input"
          accessibilityHint="Tap to enter weight"
          accessibilityValue={{ text: targetInput ? `${targetInput} ${unit}` : "not set" }}
        >
          {Platform.OS === "ios" && (
            <BlurView intensity={40} tint={C.blurTintUltraThin} style={StyleSheet.absoluteFill} />
          )}
          <View style={[StyleSheet.absoluteFill, styles.glassCardOverlay]} />
          <AnimatedNumber value={targetInput || "0"} size={44} />
          <View style={styles.bigInputUnitWrap} pointerEvents="none">
            <Text style={styles.bigInputUnit}>{unit}</Text>
          </View>
        </Pressable>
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
    root: { flex: 1 },
    content: { flex: 1, paddingHorizontal: 20, gap: 16 },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
    screenTitle: {
      fontSize: 34,
      fontFamily: "Inter_700Bold",
      color: C.text,
      letterSpacing: 0.37,
    },
    list: { flex: 1 },
    listContent: { gap: 10, paddingBottom: 24 },
    placeholder: {
      fontSize: 15,
      fontFamily: "Inter_500Medium",
      color: C.textSecondary,
      textAlign: "center",
      marginTop: 48,
    },
    setRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: C.card,
      borderRadius: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.border,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    setRowWorking: { borderColor: C.accent },
    setMain: { gap: 2 },
    setWeight: {
      fontSize: 22,
      fontFamily: "Inter_700Bold",
      color: C.text,
    },
    setWeightWorking: { color: C.accent },
    setPlates: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: C.textSecondary,
    },
    setMeta: { alignItems: "flex-end", gap: 2 },
    setPercent: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: C.textSecondary,
    },
    setPercentWorking: { color: C.accent },
    setReps: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: C.text,
    },
    inputFooter: { paddingHorizontal: 20, paddingTop: 12, gap: 8 },
    footerOverlay: { backgroundColor: "rgba(0,0,0,0.35)" },
    footerBorderTop: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.border,
    },
    footerLabel: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: C.textSecondary,
    },
    bigInputWrap: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 16,
      overflow: "hidden",
      paddingVertical: 10,
    },
    glassCardOverlay: {
      backgroundColor: C.glassBg,
      borderRadius: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.glassBorder,
    },
    bigInputUnitWrap: {
      position: "absolute",
      right: 16,
      top: 0,
      bottom: 0,
      justifyContent: "center",
    },
    bigInputUnit: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
      color: C.textSecondary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    androidDialog: {
      width: "100%",
      maxWidth: 360,
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 16,
      gap: 16,
    },
    androidDialogInput: {
      fontSize: 28,
      fontFamily: "Inter_700Bold",
      color: C.text,
      textAlign: "center",
      paddingVertical: 8,
    },
    androidDialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: 12 },
    androidDialogCancel: { paddingHorizontal: 16, paddingVertical: 10 },
    androidDialogCancelText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: C.textSecondary,
    },
    androidDialogConfirm: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: C.accent,
    },
    androidDialogConfirmText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: "#FFFFFF",
    },
  });
}
