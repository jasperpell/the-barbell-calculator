import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import * as Haptics from "expo-haptics";
import * as StoreReview from "expo-store-review";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type EntryExitAnimationFunction,
} from "react-native-reanimated";

import { ColorPalette, getContrastTextColor } from "@/constants/colors";
import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import {
  calculatePR,
  DEFAULT_PLATE_COLOR_BASE,
  getPRAlgorithmValue,
  PLATE_COLOR_OPTIONS,
  PlateColorMode,
  PR_ALGORITHM_LABELS,
  PR_ALGORITHMS,
} from "@/lib/calculator";
import { promptTextInput, supportsNativeTextPrompt } from "@/lib/native-prompt";

const SWATCH_SIZE = 36;
const SWATCH_MIN_GAP = 10;
const SWATCH_ROW_GAP = 10;
const SWATCH_PADDING_V = 8;
const WHITE_PLATE = "#E5E5EA";

const VALID_DECIMAL_RE = /^\d+(\.\d*)?$/;

function isValidWeight(clean: string): boolean {
  return VALID_DECIMAL_RE.test(clean) && parseFloat(clean) > 0;
}

const APPEARANCE_OPTIONS: {
  value: "light" | "dark";
  icon: "sunny-outline" | "moon-outline";
  label: string;
}[] = [
  { value: "light", icon: "sunny-outline", label: "Light" },
  { value: "dark", icon: "moon-outline", label: "Dark" },
];

const PLATE_COLOR_MODES: {
  value: PlateColorMode;
  icon: "color-palette-outline" | "layers-outline" | "ellipse-outline";
  label: string;
}[] = [
  { value: "rainbow", icon: "color-palette-outline", label: "Rainbow" },
  { value: "gradient", icon: "layers-outline", label: "Gradient" },
  { value: "solid", icon: "ellipse-outline", label: "Solid" },
];

const swatchZoomIn: EntryExitAnimationFunction = () => {
  "worklet";
  return {
    initialValues: {
      opacity: 0,
      transform: [{ scale: 0 }],
    },
    animations: {
      opacity: withTiming(1, {
        duration: 280,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      }),
      transform: [
        {
          scale: withTiming(1, {
            duration: 280,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
          }),
        },
      ],
    },
  };
};

const swatchZoomOut: EntryExitAnimationFunction = () => {
  "worklet";
  return {
    initialValues: {
      opacity: 1,
      transform: [{ scale: 1 }],
    },
    animations: {
      opacity: withTiming(0, {
        duration: 280,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      }),
      transform: [
        {
          scale: withTiming(0, {
            duration: 280,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
          }),
        },
      ],
    },
  };
};

function BarWeightModal({
  unit,
  initialValue,
  onConfirm,
  onClose,
  C,
  styles,
}: {
  unit: string;
  initialValue: string;
  onConfirm: (value: string) => void;
  onClose: () => void;
  C: ColorPalette;
  styles: ReturnType<typeof makeStyles>;
}) {
  const [value, setValue] = useState(initialValue);

  const handleConfirm = () => {
    const clean = value.replace(/[^0-9.]/g, "");
    if (!isValidWeight(clean)) {
      Alert.alert("Invalid weight", "Please enter a valid weight greater than 0.");
      return;
    }
    onConfirm(clean);
    onClose();
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.promptOverlay} onPress={onClose}>
        <Pressable style={styles.promptDialog} onPress={() => {}}>
          <Text style={styles.promptTitle}>Bar weight</Text>
          <TextInput
            style={styles.promptInput}
            value={value}
            onChangeText={(t) => setValue(t.replace(/[^0-9.]/g, ""))}
            keyboardType="decimal-pad"
            placeholder={`Weight (${unit})`}
            placeholderTextColor={C.textTertiary}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleConfirm}
          />
          <View style={styles.promptActions}>
            <Pressable style={styles.promptCancel} onPress={onClose}>
              <Text style={styles.promptCancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.promptConfirm} onPress={handleConfirm}>
              <Text style={styles.promptConfirmText}>OK</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ColorSwatchItem({
  hex,
  isSelected,
  onSelect,
  isWhite,
  styles,
}: {
  hex: string;
  isSelected: boolean;
  onSelect: (hex: string) => void;
  isWhite: boolean;
  styles: ReturnType<typeof makeStyles>;
}) {
  const selectedProgress = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    selectedProgress.value = withTiming(isSelected ? 1 : 0, {
      duration: 220,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
  }, [isSelected, selectedProgress]);

  const ringAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: selectedProgress.value,
      transform: [{ scale: 0.88 + 0.12 * selectedProgress.value }],
    };
  });

  const innerAnimatedStyle = useAnimatedStyle(() => {
    const scale = 1 - selectedProgress.value * (1 - 24 / 36);
    return {
      transform: [{ scale }],
    };
  });

  return (
    <Animated.View
      entering={isWhite ? swatchZoomIn : undefined}
      exiting={isWhite ? swatchZoomOut : undefined}
    >
      <Pressable
        style={styles.colorSwatch}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        onPress={() => {
          Haptics.selectionAsync();
          onSelect(hex);
        }}
        accessibilityRole="radio"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={`Select plate color ${hex}`}
      >
        <Animated.View
          style={[styles.colorSwatchRing, { borderColor: hex }, ringAnimatedStyle]}
          pointerEvents="none"
        />
        <Animated.View
          style={[styles.colorSwatchInner, { backgroundColor: hex }, innerAnimatedStyle]}
        />
      </Pressable>
    </Animated.View>
  );
}

export function SettingsMenu() {
  const {
    unit,
    setUnit,
    barWeight,
    setBarWeight,
    appearance,
    setAppearance,
    plateColorMode,
    setPlateColorMode,
    plateColorBase,
    setPlateColorBase,
    prAlgorithms,
    setPRAlgorithms,
    targetInput,
    prReps,
  } = useCalculator();
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [showBarWeightModal, setShowBarWeightModal] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const reviewInFlight = useRef(false);
  const { width: windowWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(windowWidth - 64);

  const [lastPickerMode, setLastPickerMode] = useState<"gradient" | "solid">(
    plateColorMode === "solid" ? "solid" : "gradient",
  );

  const activePickerMode =
    plateColorMode === "gradient" || plateColorMode === "solid" ? plateColorMode : lastPickerMode;

  const availableColors = useMemo(() => {
    return PLATE_COLOR_OPTIONS.filter(
      (hex) => !(activePickerMode === "gradient" && hex === WHITE_PLATE),
    );
  }, [activePickerMode]);

  const swatchLayout = useMemo(() => {
    const total = availableColors.length;
    const w = Math.max(containerWidth, SWATCH_SIZE);
    const maxCols = Math.max(1, Math.floor((w + SWATCH_MIN_GAP) / (SWATCH_SIZE + SWATCH_MIN_GAP)));
    const cols = Math.min(total, maxCols);

    let gap = SWATCH_MIN_GAP;
    if (cols > 1) {
      const rawGap = (w - cols * SWATCH_SIZE - 0.1) / (cols - 1);
      gap = cols === total ? Math.min(24, Math.max(SWATCH_MIN_GAP, rawGap)) : Math.max(SWATCH_MIN_GAP, rawGap);
    }

    const numRows = Math.ceil(total / cols);
    const totalHeight = numRows * SWATCH_SIZE + (numRows - 1) * SWATCH_ROW_GAP + SWATCH_PADDING_V;

    return { cols, gap, numRows, totalHeight };
  }, [availableColors.length, containerWidth]);

  const isPickerVisible = plateColorMode === "gradient" || plateColorMode === "solid";
  const progress = useSharedValue(isPickerVisible ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(isPickerVisible ? 1 : 0, {
      duration: 280,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
  }, [isPickerVisible, progress]);

  const pickerWrapAnimatedStyle = useAnimatedStyle(() => {
    return {
      height: progress.value * swatchLayout.totalHeight,
      opacity: progress.value,
      overflow: "hidden",
    };
  });

  const swatchAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: progress.value }],
    };
  });

  const weightNum = parseFloat(targetInput || "0");
  const hasValidInput = !isNaN(weightNum) && weightNum > 0 && (prReps || 0) > 0;
  const prResult = useMemo(() => {
    if (!hasValidInput) return null;
    return calculatePR(weightNum, prReps, PR_ALGORITHMS);
  }, [weightNum, prReps, hasValidInput]);

  const handleBarWeightPress = () => {
    if (!supportsNativeTextPrompt) {
      setShowBarWeightModal(true);
      return;
    }

    promptTextInput({
      title: "Bar weight",
      defaultValue: String(barWeight),
      keyboardType: "decimal-pad",
      onSubmit: (text) => {
        const clean = text.replace(/[^0-9.]/g, "");
        if (isValidWeight(clean)) {
          setBarWeight(parseFloat(clean));
        } else {
          Alert.alert("Invalid weight", "Please enter a number greater than zero.");
        }
      },
    });
  };

  const handleReview = useCallback(async () => {
    if (reviewInFlight.current) return;
    reviewInFlight.current = true;
    setReviewing(true);
    Haptics.selectionAsync();
    try {
      const canReview = await StoreReview.hasAction();
      if (!canReview) {
        Alert.alert("Review unavailable", "App Store reviews are not available on this device.");
        return;
      }
      await StoreReview.requestReview();
    } catch {
      Alert.alert("Review unavailable", "App Store reviews are not available right now.");
    } finally {
      reviewInFlight.current = false;
      setReviewing(false);
    }
  }, []);

  return (
    <View style={styles.menu} testID="settings-menu">
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionHeader}>
          Barbell
        </Text>
        <View style={styles.group}>
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={handleBarWeightPress}
            accessibilityRole="button"
            accessibilityLabel="Bar weight"
            accessibilityHint="Tap to set bar weight"
            accessibilityValue={{ text: `${barWeight} ${unit}` }}
            testID="settings-bar-weight"
          >
            <Text style={styles.rowLabel}>Bar weight</Text>
            <Text selectable style={styles.rowValue}>
              {barWeight} {unit}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionHeader}>
          Unit
        </Text>
        <View style={styles.group}>
          <View style={styles.controlPad}>
            <SegmentedControl
              values={["kg", "lb"]}
              selectedIndex={unit === "kg" ? 0 : 1}
              onValueChange={(v) => setUnit(v as "kg" | "lb")}
              tintColor={C.accent}
              appearance={C.isDark ? "dark" : "light"}
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionHeader}>
          Plate Colors
        </Text>
        <View
          style={styles.group}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width - 32;
            if (w > 0 && Math.abs(w - containerWidth) > 1) {
              setContainerWidth(w);
            }
          }}
        >
          {PLATE_COLOR_MODES.map(({ value, icon, label }, index) => {
            const isSelected = plateColorMode === value;
            const isLast = index === PLATE_COLOR_MODES.length - 1;
            return (
              <React.Fragment key={value}>
                <Pressable
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    if (value === "gradient" && plateColorBase === WHITE_PLATE) {
                      setPlateColorBase(DEFAULT_PLATE_COLOR_BASE);
                    }
                    if (value === "gradient" || value === "solid") {
                      setLastPickerMode(value);
                    }
                    setPlateColorMode(value);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${label} plate color mode`}
                >
                  <Ionicons name={icon} size={22} color={isSelected ? C.accent : C.textSecondary} />
                  <Text style={styles.rowLabel}>{label}</Text>
                  {isSelected && <Ionicons name="checkmark" size={17} color={C.accent} />}
                </Pressable>
                {!isLast && <View style={styles.separatorAfterIcon} />}
              </React.Fragment>
            );
          })}
          <Animated.View
            style={pickerWrapAnimatedStyle}
            pointerEvents={isPickerVisible ? "auto" : "none"}
          >
            <View style={styles.separatorAfterIcon} />
            <View style={[styles.colorSwatchGrid, { columnGap: swatchLayout.gap, rowGap: SWATCH_ROW_GAP }]}>
              {availableColors.map((hex) => {
                const isSelected = plateColorBase === hex;
                const isWhite = hex === WHITE_PLATE;
                return (
                  <Animated.View key={hex} style={swatchAnimatedStyle}>
                    <ColorSwatchItem
                      hex={hex}
                      isSelected={isSelected}
                      isWhite={isWhite}
                      onSelect={setPlateColorBase}
                      styles={styles}
                    />
                  </Animated.View>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionHeader}>
          Appearance
        </Text>
        <View style={styles.group}>
          {APPEARANCE_OPTIONS.map(({ value, icon, label }, index) => {
            const isSelected = appearance === value;
            const isLast = index === APPEARANCE_OPTIONS.length - 1;
            return (
              <React.Fragment key={value}>
                <Pressable
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setAppearance(value);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${label} appearance`}
                >
                  <Ionicons name={icon} size={22} color={isSelected ? C.accent : C.textSecondary} />
                  <Text style={styles.rowLabel}>{label}</Text>
                  {isSelected && <Ionicons name="checkmark" size={17} color={C.accent} />}
                </Pressable>
                {!isLast && <View style={styles.separatorAfterIcon} />}
              </React.Fragment>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionHeader}>
          1RM Algorithms
        </Text>
        <View style={styles.group}>
          {PR_ALGORITHMS.map((algo, index, arr) => {
            const isSelected = prAlgorithms.includes(algo);
            const isLast = index === arr.length - 1;
            const canDeselect = prAlgorithms.length > 1;
            const value = prResult ? getPRAlgorithmValue(prResult, algo) : null;
            return (
              <React.Fragment key={algo}>
                <Pressable
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  onPress={() => {
                    if (!isSelected) {
                      Haptics.selectionAsync();
                      setPRAlgorithms([...prAlgorithms, algo]);
                    } else if (canDeselect) {
                      Haptics.selectionAsync();
                      setPRAlgorithms(prAlgorithms.filter((a) => a !== algo));
                    }
                  }}
                  disabled={isSelected && !canDeselect}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected, disabled: isSelected && !canDeselect }}
                  accessibilityLabel={`${PR_ALGORITHM_LABELS[algo]} algorithm`}
                >
                  <Text style={styles.rowLabel}>{PR_ALGORITHM_LABELS[algo]}</Text>
                  {value !== null && (
                    <Text selectable style={styles.algoValue}>
                      {value} {unit}
                    </Text>
                  )}
                  <View style={[styles.algoCheckbox, isSelected && styles.algoCheckboxSelected]}>
                    {isSelected && (
                      <Ionicons name="checkmark" size={14} color={getContrastTextColor(C.accent)} />
                    )}
                  </View>
                </Pressable>
                {!isLast && <View style={styles.separator} />}
              </React.Fragment>
            );
          })}
        </View>
      </View>

      <View style={styles.spacer} />

      <View style={styles.section}>
        <View style={styles.group}>
          <Pressable
            style={({ pressed }) => [
              styles.reviewRow,
              pressed && !reviewing && styles.rowPressed,
              reviewing && styles.reviewBusy,
            ]}
            onPress={handleReview}
            disabled={reviewing}
            accessibilityRole="button"
            accessibilityLabel="Review Barbell"
            accessibilityHint="Rate Barbell on the App Store"
            testID="settings-review"
          >
            <Text style={styles.reviewLabel}>Review Barbell</Text>
          </Pressable>
        </View>
      </View>

      {showBarWeightModal && (
        <BarWeightModal
          unit={unit}
          initialValue={String(barWeight)}
          onConfirm={(v) => setBarWeight(parseFloat(v))}
          onClose={() => setShowBarWeightModal(false)}
          C={C}
          styles={styles}
        />
      )}
    </View>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    menu: {
      flexGrow: 1,
      gap: 22,
      paddingTop: 8,
    },
    spacer: {
      flexGrow: 1,
      minHeight: 22,
    },
    section: {
      paddingHorizontal: 16,
      gap: 6,
    },
    sectionHeader: {
      marginLeft: 16,
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
    },
    group: {
      borderRadius: 10,
      borderCurve: "continuous",
      backgroundColor: C.card,
      overflow: "hidden",
    },
    row: {
      minHeight: 44,
      paddingHorizontal: 16,
      paddingVertical: 11,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    rowPressed: {
      backgroundColor: C.surfaceLight,
    },
    rowLabel: {
      flex: 1,
      fontSize: 17,
      fontFamily: "Inter_400Regular",
      color: C.text,
    },
    rowValue: {
      fontSize: 17,
      fontFamily: "Inter_400Regular",
      color: C.accent,
      fontVariant: ["tabular-nums"],
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.border,
      marginLeft: 16,
    },
    separatorAfterIcon: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.border,
      marginLeft: 50,
    },
    controlPad: {
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    algoValue: {
      fontSize: 17,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
      fontVariant: ["tabular-nums"],
    },
    algoCheckbox: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "transparent",
    },
    algoCheckboxSelected: {
      backgroundColor: C.accent,
      borderColor: C.accent,
    },
    reviewRow: {
      minHeight: 44,
      paddingHorizontal: 16,
      paddingVertical: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    reviewBusy: {
      opacity: 0.45,
    },
    reviewLabel: {
      fontSize: 17,
      fontFamily: "Inter_400Regular",
      color: C.accent,
    },
    colorSwatchGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      paddingHorizontal: 16,
      paddingVertical: 4,
    },
    colorSwatch: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
    },
    colorSwatchRing: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: 18,
      borderWidth: 3,
    },
    colorSwatchInner: {
      width: 36,
      height: 36,
      borderRadius: 18,
    },
    promptOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      alignItems: "center",
      justifyContent: "center",
    },
    promptDialog: {
      width: "80%",
      backgroundColor: C.card,
      borderRadius: 14,
      borderCurve: "continuous",
      padding: 20,
      gap: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.glassBorder,
    },
    promptTitle: {
      fontSize: 17,
      fontFamily: "Inter_700Bold",
      color: C.text,
    },
    promptInput: {
      backgroundColor: C.surface,
      borderRadius: 10,
      borderCurve: "continuous",
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 18,
      fontFamily: "Inter_600SemiBold",
      color: C.text,
    },
    promptActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 8,
    },
    promptCancel: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 10,
    },
    promptCancelText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: C.textSecondary,
    },
    promptConfirm: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 10,
      backgroundColor: C.accent,
    },
    promptConfirmText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: "#fff",
    },
  });
}
