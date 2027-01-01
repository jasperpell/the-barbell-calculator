import React, { useMemo, useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  Modal,
  Platform,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import MaskedView from "@expo/ui/community/masked-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  Layout,
  LayoutAnimationConfig,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { ColorPalette } from "@/constants/colors";
import { getTabBarFooterPadding } from "@/constants/layout";
import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import { CircularMenuButton } from "@/components/CircularMenuButton";
import { SettingsButton } from "@/components/SettingsButton";
import { getColorMap } from "@/lib/calculator";
import { promptTextInput, supportsNativeTextPrompt } from "@/lib/native-prompt";
import { InventoryPreset } from "@/lib/storage-state";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import {
  InventoryPresetMenuIOS,
  InventoryPresetTitleButton,
  createPresetMenuLabel,
} from "@/components/InventoryPresetMenu";
import { estimatePlateRowSeparatorMarginLeft, INVENTORY_ROW_INSET, PlateLabel } from "@/components/PlateLabel";
import {
  inventoryRowEntering,
  inventoryRowExiting,
} from "@/components/plateRowAnimation";
import { ScreenTopShadow } from "@/components/ScreenTopShadow";
import { useReduceTransparency } from "@/components/GlassSurface";
import { displayPresetName, t } from "@/lib/i18n";

function PlateRow({
  weight,
  quantity,
  unit,
  color,
  editable,
  onQuantityChange,
  onRemove,
  index,
  isLast,
  presetSwitching,
  C,
  styles,
}: {
  weight: number;
  quantity: number;
  unit: string;
  color: string;
  editable: boolean;
  onQuantityChange: (q: number) => void;
  onRemove: () => void;
  index: number;
  isLast: boolean;
  presetSwitching: SharedValue<boolean>;
  C: ColorPalette;
  styles: ReturnType<typeof makeStyles>;
}) {
  const entering = useMemo(
    () => inventoryRowEntering(presetSwitching, index * 40),
    [presetSwitching, index],
  );
  const exiting = useMemo(() => inventoryRowExiting(presetSwitching), [presetSwitching]);
  const shouldShowTrash = editable && quantity <= 2;
  const [separatorMarginLeft, setSeparatorMarginLeft] = useState(() =>
    estimatePlateRowSeparatorMarginLeft(quantity),
  );

  useEffect(() => {
    setSeparatorMarginLeft(estimatePlateRowSeparatorMarginLeft(quantity));
  }, [quantity]);

  const decrement = () => {
    if (!editable) return;
    Haptics.selectionAsync();
    if (quantity > 0) onQuantityChange(quantity - 2);
  };

  const increment = () => {
    if (!editable) return;
    Haptics.selectionAsync();
    onQuantityChange(quantity + 2);
  };

  return (
    <Animated.View entering={entering} layout={Layout.springify()} exiting={exiting}>
      <View style={styles.plateRow}>
        <PlateLabel
          color={color}
          quantity={quantity}
          rowInset={INVENTORY_ROW_INSET}
          onSeparatorMarginLeft={setSeparatorMarginLeft}
        >
          <Text style={styles.plateWeight}>{weight}</Text>
          <Text style={styles.plateUnit}>{unit}</Text>
        </PlateLabel>

        <View style={styles.quantityControl}>
          <CircularMenuButton
            systemImage={shouldShowTrash ? "trash" : "minus"}
            ioniconName={shouldShowTrash ? "trash-outline" : "remove"}
            variant="glass"
            size={28}
            iconSize={shouldShowTrash ? 10 : 11}
            ioniconSize={14}
            iconWeight={shouldShowTrash ? "medium" : "semibold"}
            iconColor={C.text}
            disabled={!editable}
            hitSlop={8}
            onPress={() => {
              if (shouldShowTrash) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onRemove();
              } else {
                decrement();
              }
            }}
            accessibilityLabel={
              shouldShowTrash
                ? t("removePlate", { weight, unit })
                : t("decreasePlateCount", { weight, unit })
            }
            accessibilityHint={
              !editable
                ? t("unavailableOnDefaultPreset")
                : shouldShowTrash
                  ? t("removesPlateDenomination")
                  : t("decreasesPlateCountBy2")
            }
          />

          {Platform.OS !== "web" ? (
            <View accessibilityLabel={quantity === 1 ? t("platesCountOne") : t("platesCount", { count: quantity })}>
              <AnimatedNumber value={quantity} size={17} />
            </View>
          ) : (
            <Text style={styles.qValue} accessibilityLabel={quantity === 1 ? t("platesCountOne") : t("platesCount", { count: quantity })}>{quantity}</Text>
          )}

          <CircularMenuButton
            systemImage="plus"
            ioniconName="add"
            variant="glass"
            size={28}
            iconSize={11}
            ioniconSize={14}
            iconWeight="semibold"
            iconColor={C.accent}
            disabled={!editable}
            hitSlop={8}
            onPress={increment}
            accessibilityLabel={t("increasePlateCount", { weight, unit })}
            accessibilityHint={
              editable ? t("increasesPlateCountBy2") : t("unavailableOnDefaultPreset")
            }
          />
        </View>
      </View>
      {!isLast && <View style={[styles.separator, { marginLeft: separatorMarginLeft }]} />}
    </Animated.View>
  );
}

// Resolved at render/prompt time so titles follow the device language.
const addPlateTitle = () => t("addAPlate");
const createPresetTitle = () => t("newPresetName");

function validatePlateWeight(value: string): number | null {
  const n = parseFloat(value);
  return !isNaN(n) && n > 0 ? n : null;
}

function validatePresetName(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function DeletePresetModal({
  presetName,
  onConfirm,
  onClose,
  styles,
}: {
  presetName: string;
  onConfirm: () => void;
  onClose: () => void;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.androidDialog} onPress={() => {}} accessible={false} accessibilityViewIsModal>
          <Text style={styles.androidDialogTitle}>{t("deletePresetTitle")}</Text>
          <Text style={styles.resetConfirmText}>
            {t("deletePresetMessage", { name: presetName })}
          </Text>
          <View style={styles.androidDialogActions}>
            <Pressable style={styles.androidDialogCancel} onPress={onClose} accessibilityRole="button">
              <Text style={styles.androidDialogCancelText}>{t("cancel")}</Text>
            </Pressable>
            <Pressable
              style={[styles.androidDialogConfirm, styles.androidDialogConfirmDestructive]}
              accessibilityRole="button"
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                onConfirm();
                onClose();
              }}
            >
              <Text style={styles.androidDialogConfirmText}>{t("delete")}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function PresetPickerModal({
  presets,
  activePresetId,
  onSelect,
  onCreateNew,
  onClose,
  C,
  styles,
}: {
  presets: InventoryPreset[];
  activePresetId: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onClose: () => void;
  C: ColorPalette;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.androidDialog} onPress={() => {}} accessible={false} accessibilityViewIsModal>
          <Text style={styles.androidDialogTitle}>{t("inventoryPresets")}</Text>
          <View style={styles.presetList}>
            {presets.map((preset) => {
              const selected = preset.id === activePresetId;
              return (
                <Pressable
                  key={preset.id}
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    onSelect(preset.id);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={preset.name}
                >
                  <Text style={[styles.presetRowText, selected && styles.presetRowTextSelected]}>
                    {preset.name}
                  </Text>
                  {selected && <Ionicons name="checkmark" size={18} color={C.accent} />}
                </Pressable>
              );
            })}
          </View>
          <Pressable
            style={({ pressed }) => [styles.createPresetRow, pressed && { opacity: 0.7 }]}
            onPress={() => {
              Haptics.selectionAsync();
              onClose();
              onCreateNew();
            }}
            accessibilityRole="button"
            accessibilityLabel={createPresetMenuLabel()}
          >
            <Ionicons name="add" size={18} color={C.accent} />
            <Text style={styles.createPresetText}>{createPresetMenuLabel()}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function NamePresetModal({
  onSubmit,
  onClose,
  C,
  styles,
}: {
  onSubmit: (name: string) => void;
  onClose: () => void;
  C: ColorPalette;
  styles: ReturnType<typeof makeStyles>;
}) {
  const [value, setValue] = useState("");

  const handleSubmit = () => {
    const name = validatePresetName(value);
    if (name === null) {
      Alert.alert(t("invalidName"), t("enterPresetName"));
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSubmit(name);
    onClose();
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.androidDialog} onPress={() => {}} accessible={false} accessibilityViewIsModal>
          <Text style={styles.androidDialogTitle}>{createPresetTitle()}</Text>
          <TextInput
            style={styles.androidDialogInput}
            value={value}
            onChangeText={setValue}
            placeholder={t("name")}
            placeholderTextColor={C.textTertiary}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />
          <View style={styles.androidDialogActions}>
            <Pressable style={styles.androidDialogCancel} onPress={onClose} accessibilityRole="button">
              <Text style={styles.androidDialogCancelText}>{t("cancel")}</Text>
            </Pressable>
            <Pressable style={styles.androidDialogConfirm} onPress={handleSubmit} accessibilityRole="button">
              <Text style={styles.androidDialogConfirmText}>{t("create")}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function AddPlateModal({
  unit,
  onAdd,
  onClose,
  C,
  styles,
}: {
  unit: string;
  onAdd: (weight: number) => void;
  onClose: () => void;
  C: ColorPalette;
  styles: ReturnType<typeof makeStyles>;
}) {
  const [value, setValue] = useState("");

  const handleAdd = () => {
    const n = validatePlateWeight(value);
    if (n === null) {
      Alert.alert(t("invalidWeight"), t("enterValidWeightGreaterThanZero"));
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onAdd(n);
    onClose();
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.androidDialog} onPress={() => {}} accessible={false} accessibilityViewIsModal>
          <Text style={styles.androidDialogTitle}>{addPlateTitle()}</Text>
          <TextInput
            style={styles.androidDialogInput}
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            placeholder={t("weightPlaceholder", { unit })}
            placeholderTextColor={C.textTertiary}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleAdd}
          />
          <View style={styles.androidDialogActions}>
            <Pressable style={styles.androidDialogCancel} onPress={onClose} accessibilityRole="button">
              <Text style={styles.androidDialogCancelText}>{t("cancel")}</Text>
            </Pressable>
            <Pressable style={styles.androidDialogConfirm} onPress={handleAdd} accessibilityRole="button">
              <Text style={styles.androidDialogConfirmText}>{t("add")}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Clips its content and tweens its own height to follow the content height.
 * Exiting rows are removed from layout immediately, so a plain layout
 * transition on the card snaps when it shrinks; measuring the content and
 * animating an explicit height keeps the card (and the fading rows inside it)
 * shrinking smoothly.
 */
function AnimatedHeightCard({
  style,
  background,
  children,
}: {
  style: StyleProp<ViewStyle>;
  background: React.ReactNode;
  children: React.ReactNode;
}) {
  const height = useSharedValue(-1);
  const onContentLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const next = e.nativeEvent.layout.height + StyleSheet.hairlineWidth * 2;
      height.value = height.value < 0 ? next : withTiming(next, { duration: 220 });
    },
    [height],
  );
  const animatedStyle = useAnimatedStyle(() =>
    height.value < 0 ? {} : { height: height.value },
  );
  return (
    <Animated.View style={[style, animatedStyle]}>
      {background}
      <View onLayout={onContentLayout}>{children}</View>
    </Animated.View>
  );
}

/** Long enough to cover the exit/enter/layout animations triggered by a preset change. */
const PRESET_SWITCH_WINDOW_MS = 600;

export default function InventoryScreen() {
  return (
    <LayoutAnimationConfig skipEntering>
      <InventoryContent />
    </LayoutAnimationConfig>
  );
}

function InventoryContent() {
  const insets = useSafeAreaInsets();
  const {
    unit,
    inventory,
    presets,
    activePreset,
    isDefaultPreset,
    selectPreset,
    createPreset,
    deleteActivePreset,
    updatePlateQuantity,
    addPlate,
    removePlate,
    plateColorMode,
    plateColorBase,
  } = useCalculator();
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  // Built-in preset names ("Default"/"Custom") translate for display only.
  const displayPresets = useMemo(
    () => presets.map((preset) => ({ ...preset, name: displayPresetName(preset) })),
    [presets],
  );
  const activePresetDisplayName = displayPresetName(activePreset);
  const [showAddPlateModal, setShowAddPlateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPresetPicker, setShowPresetPicker] = useState(false);
  const [showCreatePresetModal, setShowCreatePresetModal] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const [headerHeight, setHeaderHeight] = useState(topPad + 20 + 66);
  const reduceTransparency = useReduceTransparency();

  // True briefly after the active preset changes so rows use the short uniform fade
  // instead of the per-row edit animations (read from the animation worklets).
  const presetSwitching = useSharedValue(false);
  const presetSwitchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(
    () => () => {
      if (presetSwitchTimer.current) clearTimeout(presetSwitchTimer.current);
    },
    [],
  );

  const markPresetSwitch = useCallback(() => {
    presetSwitching.value = true;
    if (presetSwitchTimer.current) clearTimeout(presetSwitchTimer.current);
    presetSwitchTimer.current = setTimeout(() => {
      presetSwitching.value = false;
      presetSwitchTimer.current = null;
    }, PRESET_SWITCH_WINDOW_MS);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [presetSwitching]);

  const handleSelectPreset = useCallback(
    (id: string) => {
      if (id === activePreset.id) return;
      Haptics.selectionAsync();
      markPresetSwitch();
      selectPreset(id);
    },
    [activePreset.id, markPresetSwitch, selectPreset],
  );

  const handleCreatePreset = useCallback(
    (name: string) => {
      markPresetSwitch();
      createPreset(name);
    },
    [markPresetSwitch, createPreset],
  );

  const handleDeleteActivePreset = useCallback(() => {
    markPresetSwitch();
    deleteActivePreset();
  }, [markPresetSwitch, deleteActivePreset]);

  const colorMap = useMemo(() => {
    const uniqueWeightsSet = inventory.reduce((acc, p) => {
      if (p.weight > 0) acc.add(p.weight);
      return acc;
    }, new Set<number>());

    const uniqueWeights = [...uniqueWeightsSet].sort((a, b) => b - a);

    return getColorMap(uniqueWeights, plateColorMode, plateColorBase, unit);
  }, [inventory, plateColorMode, plateColorBase, unit]);

  const promptCreatePreset = useCallback(() => {
    if (!supportsNativeTextPrompt) {
      setShowCreatePresetModal(true);
      return;
    }

    promptTextInput({
      title: createPresetTitle(),
      placeholder: t("name"),
      confirmText: t("create"),
      keyboardType: "default",
      onSubmit: (value) => {
        const name = validatePresetName(value);
        if (name === null) {
          Alert.alert(t("invalidName"), t("enterPresetName"));
          return;
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        handleCreatePreset(name);
      },
    });
  }, [handleCreatePreset]);

  const handleCreateNewFromMenu = useCallback(() => {
    // Defer so the native menu can dismiss before the prompt appears.
    setTimeout(() => {
      promptCreatePreset();
    }, 100);
  }, [promptCreatePreset]);

  const handleDeletePress = () => {
    if (isDefaultPreset) return;
    if (Platform.OS === "web") {
      setShowDeleteModal(true);
      return;
    }

    Alert.alert(
      t("deletePresetTitle"),
      t("deletePresetMessage", { name: activePresetDisplayName }),
      [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("delete"),
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            handleDeleteActivePreset();
          },
        },
      ]
    );
  };

  const handleAddPlatePress = () => {
    if (isDefaultPreset) return;
    if (!supportsNativeTextPrompt) {
      setShowAddPlateModal(true);
      return;
    }

    promptTextInput({
      title: addPlateTitle(),
      confirmText: t("add"),
      keyboardType: "decimal-pad",
      onSubmit: (value) => {
        const n = validatePlateWeight(value);
        if (n === null) {
          Alert.alert(t("invalidWeight"), t("enterValidWeightGreaterThanZero"));
          return;
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        addPlate(n);
      },
    });
  };

  const bottomPad =
    Platform.OS === "web" ? 84 + 34 : Platform.OS === "android" ? getTabBarFooterPadding(insets.bottom) : 90;

  const totalPlates = inventory.reduce((acc, p) => acc + p.quantity, 0);
  const edgeFadeHeight = headerHeight + 28;
  const useProgressiveBlur = Platform.OS === "ios" && !reduceTransparency;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[C.gradientTop, C.gradientMid, C.gradientBottom]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: headerHeight + 20, paddingBottom: bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {inventory.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, reduceTransparency && styles.opaqueSurface]}>
              {Platform.OS === "ios" && !reduceTransparency && (
                <BlurView intensity={40} tint={C.blurTintUltraThin} style={StyleSheet.absoluteFill} />
              )}
              {!reduceTransparency && (
                <View style={[StyleSheet.absoluteFill, styles.emptyIconOverlay]} />
              )}
              <Ionicons name="layers-outline" size={32} color={C.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>{t("noPlates")}</Text>
            <Text style={styles.emptyText}>
              {isDefaultPreset
                ? t("createPresetToCustomize")
                : t("tapPlusToAddPlates")}
            </Text>
          </View>
        ) : (
          <AnimatedHeightCard
            style={[styles.listCard, reduceTransparency && styles.opaqueSurface]}
            background={
              reduceTransparency ? null : (
                <>
                  {Platform.OS === "ios" && (
                    <BlurView
                      intensity={50}
                      tint={C.blurTintUltraThin}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                  <View style={[StyleSheet.absoluteFill, styles.listCardOverlay]} />
                </>
              )
            }
          >
            {inventory.map((plate, i) => (
              <PlateRow
                key={plate.weight}
                weight={plate.weight}
                quantity={plate.quantity}
                unit={unit}
                color={colorMap[plate.weight] ?? "#64748B"}
                index={i}
                isLast={i === inventory.length - 1}
                editable={!isDefaultPreset}
                onQuantityChange={(q) => updatePlateQuantity(plate.weight, q)}
                onRemove={() => removePlate(plate.weight)}
                presetSwitching={presetSwitching}
                C={C}
                styles={styles}
              />
            ))}
          </AnimatedHeightCard>
        )}

        <Text style={styles.footnote}>
          {isDefaultPreset
            ? t("footnoteDefaultPreset")
            : t("footnoteCustomPreset")}
        </Text>
      </ScrollView>

      <View
        style={[styles.headerEdgeEffect, { height: edgeFadeHeight }]}
        pointerEvents="none"
      >
        {useProgressiveBlur ? (
          <>
            <MaskedView
              style={StyleSheet.absoluteFill}
              maskElement={
                <LinearGradient
                  colors={["#000000", "#000000", "rgba(0, 0, 0, 0)"]}
                  locations={[0, 0.58, 1]}
                  style={StyleSheet.absoluteFill}
                />
              }
            >
              <BlurView
                intensity={36}
                tint={C.blurTintUltraThin}
                style={StyleSheet.absoluteFill}
              />
            </MaskedView>
            <LinearGradient
              colors={[`${C.gradientTop}D9`, `${C.gradientTop}80`, `${C.gradientTop}00`]}
              locations={[0, 0.62, 1]}
              style={StyleSheet.absoluteFill}
            />
          </>
        ) : (
          <LinearGradient
            colors={[C.gradientTop, `${C.gradientTop}E6`, `${C.gradientTop}00`]}
            locations={[0, 0.72, 1]}
            style={StyleSheet.absoluteFill}
          />
        )}
      </View>

      <View
        style={[styles.header, { paddingTop: topPad + 20 }]}
        onLayout={(e) => {
          const next = Math.ceil(e.nativeEvent.layout.height);
          setHeaderHeight((prev) => (Math.abs(prev - next) <= 1 ? prev : next));
        }}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleSlot}>
            {Platform.OS === "ios" ? (
              <InventoryPresetMenuIOS
                presets={displayPresets}
                activePresetId={activePreset.id}
                activePresetName={activePresetDisplayName}
                onSelect={handleSelectPreset}
                onCreateNew={handleCreateNewFromMenu}
                C={C}
                headingStyle={styles.heading}
              />
            ) : (
              <InventoryPresetTitleButton
                activePresetName={activePresetDisplayName}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShowPresetPicker(true);
                }}
                C={C}
                headingStyle={styles.heading}
              />
            )}
          </View>
          <View style={styles.headerActions}>
            <SettingsButton />
            <CircularMenuButton
              systemImage="trash"
              ioniconName="trash-outline"
              variant="glass"
              size={44}
              iconSize={17}
              ioniconSize={20}
              hitSlop={0}
              hapticOnPress
              onPress={handleDeletePress}
              disabled={isDefaultPreset}
              accessibilityLabel={t("deletePreset")}
              accessibilityHint={
                isDefaultPreset
                  ? t("unavailableOnDefaultPreset")
                  : t("deletesCurrentPreset")
              }
            />
            <CircularMenuButton
              systemImage="plus"
              ioniconName="add"
              variant="accent"
              size={44}
              iconSize={17}
              ioniconSize={24}
              iconWeight="semibold"
              hitSlop={0}
              hapticOnPress
              onPress={handleAddPlatePress}
              disabled={isDefaultPreset}
              accessibilityLabel={t("addPlate")}
              accessibilityHint={
                isDefaultPreset
                  ? t("unavailableOnDefaultPresetCreate")
                  : t("addNewPlateDenomination")
              }
            />
          </View>
        </View>
        {Platform.OS !== "web" ? (
          <View style={styles.subheadingRow}>
            <AnimatedNumber
              value={totalPlates}
              size={13}
              color={C.textSecondary}
              frameAlignment="leading"
              inline
            />
            <Text style={styles.subheading}>
              {totalPlates === 1 ? t("plateWord") : t("platesWord")}
            </Text>
          </View>
        ) : (
          <Text style={styles.subheading}>
            {totalPlates === 1 ? t("platesCountOne") : t("platesCount", { count: totalPlates })}
          </Text>
        )}
      </View>

      {C.isDark && <ScreenTopShadow topInset={topPad} />}

      {showAddPlateModal && (
        <AddPlateModal
          unit={unit}
          onAdd={addPlate}
          onClose={() => setShowAddPlateModal(false)}
          C={C}
          styles={styles}
        />
      )}

      {showDeleteModal && (
        <DeletePresetModal
          presetName={activePresetDisplayName}
          onConfirm={handleDeleteActivePreset}
          onClose={() => setShowDeleteModal(false)}
          styles={styles}
        />
      )}

      {showPresetPicker && (
        <PresetPickerModal
          presets={displayPresets}
          activePresetId={activePreset.id}
          onSelect={handleSelectPreset}
          onCreateNew={promptCreatePreset}
          onClose={() => setShowPresetPicker(false)}
          C={C}
          styles={styles}
        />
      )}

      {showCreatePresetModal && (
        <NamePresetModal
          onSubmit={handleCreatePreset}
          onClose={() => setShowCreatePresetModal(false)}
          C={C}
          styles={styles}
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
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 20,
      gap: 16,
    },
    headerEdgeEffect: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 1,
    },
    header: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      paddingHorizontal: 20,
      gap: 2,
      zIndex: 2,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    titleSlot: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
      justifyContent: "center",
    },
    heading: {
      fontSize: 34,
      fontFamily: "Inter_700Bold",
      color: C.text,
      letterSpacing: 0.37,
    },
    subheadingRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    subheading: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
    },
    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      flexShrink: 0,
    },
    listCard: {
      borderRadius: 16,
      overflow: "hidden",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.glassBorder,
      backgroundColor: Platform.OS !== "ios" ? C.glassBg : "transparent",
    },
    listCardOverlay: {
      backgroundColor: C.glassBg,
      borderRadius: 16,
    },
    opaqueSurface: {
      backgroundColor: C.surface,
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.border,
    },
    plateRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 13,
      gap: 12,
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
    quantityControl: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    qValue: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
      color: C.text,
      minWidth: 28,
      textAlign: "center",
    },
    emptyState: {
      alignItems: "center",
      paddingVertical: 60,
      gap: 10,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      marginBottom: 4,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.glassBorder,
      backgroundColor: Platform.OS !== "ios" ? C.glassBg : "transparent",
    },
    emptyIconOverlay: {
      backgroundColor: C.glassBg,
      borderRadius: 32,
    },
    emptyTitle: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
      color: C.text,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
      textAlign: "center",
      paddingHorizontal: 24,
    },
    footnote: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
      paddingHorizontal: 4,
      lineHeight: 18,
    },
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
    androidDialogTitle: {
      fontSize: 17,
      fontFamily: "Inter_700Bold",
      fontWeight: "700",
      color: C.text,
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
      minHeight: 44,
      justifyContent: "center",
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
      minHeight: 44,
      justifyContent: "center",
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 10,
      backgroundColor: C.accent,
    },
    androidDialogConfirmDestructive: {
      backgroundColor: C.error,
    },
    androidDialogConfirmText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: "#fff",
    },
    resetConfirmText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: C.textSecondary,
      lineHeight: 20,
    },
    presetList: {
      gap: 4,
    },
    presetRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 12,
      paddingHorizontal: 4,
    },
    presetRowText: {
      fontSize: 16,
      fontFamily: "Inter_500Medium",
      color: C.text,
      flexShrink: 1,
    },
    presetRowTextSelected: {
      fontFamily: "Inter_600SemiBold",
      color: C.accent,
    },
    createPresetRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 44,
    },
    createPresetText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: C.accent,
    },
  });
}
