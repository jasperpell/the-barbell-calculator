import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  Dimensions,
} from "react-native";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import * as Haptics from "expo-haptics";

import { ColorPalette } from "@/constants/colors";
import { useTheme } from "@/hooks/useTheme";
import BottomSheet, { BottomSheetView } from '@expo/ui/community/bottom-sheet';
import {
  estimatePlateRowSeparatorMarginLeft,
  PLATE_ROW_HORIZONTAL_PADDING,
  PLATE_SELECTOR_ROW_INSET,
  PlateLabel,
} from "@/components/PlateLabel";
import { PlateEntry } from "@/lib/calculator";
import { t } from "@/lib/i18n";

const SCREEN_HEIGHT = Dimensions.get("window").height;
const GLASS_ROW_HORIZONTAL_PADDING = 20;
const QUANTITY_MIN_WIDTH = 28;
const ROW_GAP = 12;

function PlateSelectorRow({
  plate,
  unit,
  color,
  selectable,
  isLast,
  useSheetGlass,
  onSelect,
  styles,
}: {
  plate: PlateEntry;
  unit: string;
  color: string;
  selectable: boolean;
  isLast: boolean;
  useSheetGlass: boolean;
  onSelect: (weight: number) => void;
  styles: ReturnType<typeof makeStyles>;
}) {
  const rowPadding = useSheetGlass ? GLASS_ROW_HORIZONTAL_PADDING : PLATE_ROW_HORIZONTAL_PADDING;
  const rowInset = useSheetGlass
    ? GLASS_ROW_HORIZONTAL_PADDING * 2 + ROW_GAP + QUANTITY_MIN_WIDTH
    : PLATE_SELECTOR_ROW_INSET;
  const [separatorMarginLeft, setSeparatorMarginLeft] = useState(() =>
    estimatePlateRowSeparatorMarginLeft(plate.quantity, rowPadding),
  );

  useEffect(() => {
    setSeparatorMarginLeft(estimatePlateRowSeparatorMarginLeft(plate.quantity, rowPadding));
  }, [plate.quantity, rowPadding]);

  return (
    <>
      <Pressable
        style={({ pressed }) => [
          styles.plateRow,
          pressed && selectable && styles.plateRowPressed,
          !selectable && styles.plateRowDisabled,
        ]}
        onPress={() => onSelect(plate.weight)}
        disabled={!selectable}
        accessibilityRole="button"
        accessibilityLabel={t("addPlateWeight", { weight: plate.weight, unit })}
        accessibilityHint={t("addsOnePlatePerSide", { weight: plate.weight, unit })}
        accessibilityValue={{ text: t("remaining", { quantity: plate.quantity }) }}
        accessibilityState={{ disabled: !selectable }}
      >
        <PlateLabel
          color={color}
          quantity={plate.quantity}
          rowInset={rowInset}
          rowPadding={rowPadding}
          onSeparatorMarginLeft={setSeparatorMarginLeft}
        >
          <Text style={styles.plateWeight}>{plate.weight}</Text>
          <Text style={styles.plateUnit}>{unit}</Text>
        </PlateLabel>
        <Text style={styles.quantity}>{plate.quantity}</Text>
      </Pressable>
      {!isLast && (
        <View
          style={[
            styles.separator,
            {
              marginLeft: separatorMarginLeft,
              marginRight: useSheetGlass ? GLASS_ROW_HORIZONTAL_PADDING : 0,
            },
          ]}
        />
      )}
    </>
  );
}

interface Props {
  visible: boolean;
  onClose: () => void;
  plates: PlateEntry[];
  unit: string;
  colorMap: Record<number, string>;
  onSelect: (weight: number) => void;
  canSelectWeight?: (weight: number) => boolean;
}

export function PlateSelectorModal({
  visible,
  onClose,
  plates,
  unit,
  colorMap,
  onSelect,
  canSelectWeight,
}: Props) {
  const C = useTheme();
  const useSheetGlass = isLiquidGlassAvailable();
  const styles = useMemo(() => makeStyles(C, useSheetGlass), [C, useSheetGlass]);
  const [displayPlates, setDisplayPlates] = useState<PlateEntry[]>([]);
  const [selectableWeights, setSelectableWeights] = useState<Set<number>>(() => new Set());
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (visible && !wasOpenRef.current) {
      setDisplayPlates(plates.map((p) => ({ ...p })));
      setSelectableWeights(
        new Set(
          plates
            .filter((p) => !canSelectWeight || canSelectWeight(p.weight))
            .map((p) => p.weight),
        ),
      );
    }
    wasOpenRef.current = visible;
  }, [visible, plates, canSelectWeight]);

  const handleSelect = (weight: number) => {
    if (!selectableWeights.has(weight)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(weight);
    onClose();
  };

  return (
    <BottomSheet
      index={visible ? 0 : -1}
      enableDynamicSizing={true}
      enablePanDownToClose={true}
      onChange={(i) => {
        if (i === -1) {
          onClose();
        }
      }}
      backgroundStyle={
        useSheetGlass
          ? undefined
          : {
              backgroundColor: C.isDark
                ? "rgba(28, 28, 30, 0.92)"
                : "rgba(255, 255, 255, 0.92)",
            }
      }
    >
      <BottomSheetView style={styles.sheet}>
        <View style={styles.section}>
          {displayPlates.length === 0 ? (
            <Text style={styles.emptyText}>{t("noPlatesLeft")}</Text>
          ) : (
            <View style={styles.listCard}>
              <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
                {displayPlates.map((plate, i) => (
                  <PlateSelectorRow
                    key={plate.weight}
                    plate={plate}
                    unit={unit}
                    color={colorMap[plate.weight] ?? "#64748B"}
                    selectable={selectableWeights.has(plate.weight)}
                    isLast={i === displayPlates.length - 1}
                    useSheetGlass={useSheetGlass}
                    onSelect={handleSelect}
                    styles={styles}
                  />
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
}

function makeStyles(C: ColorPalette, useSheetGlass: boolean) {
  return StyleSheet.create({
    sheet: {
      // BottomSheet.ios.tsx already adds 16pt below the native grabber.
      paddingTop: Platform.OS === "ios" ? 0 : 8,
      backgroundColor: "transparent",
    },
    section: {
      paddingHorizontal: useSheetGlass ? 0 : 20,
      paddingBottom: Platform.OS === "ios" ? 0 : 8,
    },
    emptyText: {
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
      lineHeight: 20,
      textAlign: "center",
      paddingVertical: 16,
      paddingHorizontal: 20,
    },
    listCard: {
      overflow: "hidden",
      ...(useSheetGlass
        ? { backgroundColor: "transparent" }
        : {
            borderRadius: 16,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: C.glassBorder,
            backgroundColor: C.glassBg,
          }),
      maxHeight: SCREEN_HEIGHT * 0.45,
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.border,
    },
    plateRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 44,
      paddingHorizontal: useSheetGlass
        ? GLASS_ROW_HORIZONTAL_PADDING
        : PLATE_ROW_HORIZONTAL_PADDING,
      paddingVertical: 11,
      gap: ROW_GAP,
    },
    plateRowPressed: {
      backgroundColor: C.isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
    },
    plateRowDisabled: {
      opacity: 0.45,
    },
    plateWeight: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
      color: C.text,
    },
    plateUnit: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
    },
    quantity: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
      fontVariant: ["tabular-nums"],
      color: C.text,
      minWidth: QUANTITY_MIN_WIDTH,
      textAlign: "right",
    },
  });
}
