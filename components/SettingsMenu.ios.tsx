import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Platform } from "react-native";
import { Host } from "@expo/ui";
import {
  Button,
  Form,
  HStack,
  Image,
  Label,
  Menu,
  NavigationStack,
  Picker,
  Section,
  Spacer,
  Text,
  Toggle,
  Toolbar,
  ToolbarItem,
  useNativeState,
} from "@expo/ui/swift-ui";
import {
  accessibilityHint,
  accessibilityLabel,
  accessibilityValue,
  buttonStyle,
  contentShape,
  disabled,
  fixedSize,
  foregroundStyle,
  listRowBackground,
  listRowInsets,
  listRowSeparator,
  listSectionMargins,
  monospacedDigit,
  navigationBarTitleDisplayMode,
  navigationTitle,
  padding,
  pickerStyle,
  shapes,
  symbolEffect,
  tag,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import * as StoreReview from "expo-store-review";

import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import {
  DEFAULT_PLATE_COLOR_BASE,
  PLATE_COLOR_OPTIONS,
  PlateColorMode,
  PR_ALGORITHM_LABELS,
  PR_ALGORITHMS,
  type PRAlgorithm,
} from "@/lib/calculator";
import { promptTextInput } from "@/lib/native-prompt";

const iosVersion = parseInt(String(Platform.Version), 10);

function AlgorithmCheckmark({ selected, color }: { selected: boolean; color: string }) {
  // Keep the symbol mounted so SwiftUI can reverse the effect on selection.
  const hidden = useNativeState(!selected);
  useEffect(() => {
    hidden.value = !selected;
  }, [hidden, selected]);

  if (iosVersion < 17 && !selected) return null;
  return (
    <Image
      systemName="checkmark"
      color={color}
      size={17}
      modifiers={[
        symbolEffect(iosVersion >= 26 ? { effect: "drawOff" } : { effect: "disappear" }, {
          isActive: hidden,
        }),
      ]}
    />
  );
}

const WHITE_PLATE = "#E5E5EA";
const VALID_DECIMAL_RE = /^\d+(\.\d*)?$/;

/** Segmented pickers sit under a section header without the inset grouped pill. */
const SEGMENT_ROW_MODIFIERS = [
  pickerStyle("segmented"),
  listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
  listRowBackground("clear"),
  listRowSeparator("hidden"),
] as const;

// A 32-point segmented control is centered in a transparent 52-point form row.
// Compensate in the header so the row's rounded mask doesn't clip the control.
function segmentedHeader(title: string) {
  return <Text modifiers={[padding({ bottom: -10 })]}>{title}</Text>;
}

const PLATE_COLOR_LABELS: Record<string, string> = {
  "#FF453A": "Red",
  "#FF9F0A": "Orange",
  "#FFD60A": "Yellow",
  "#32D74B": "Green",
  "#64D2FF": "Sky Blue",
  "#0A84FF": "Blue",
  "#BF5AF2": "Purple",
  "#FF375F": "Pink",
  "#8E8E93": "Gray",
  "#E5E5EA": "White",
};

function isValidWeight(clean: string): boolean {
  return VALID_DECIMAL_RE.test(clean) && parseFloat(clean) > 0;
}

const PLATE_COLOR_MODES: {
  value: PlateColorMode;
  label: string;
  systemImage: "paintpalette" | "square.stack.3d.up" | "circle.fill";
}[] = [
  { value: "rainbow", label: "Rainbow", systemImage: "paintpalette" },
  { value: "gradient", label: "Gradient", systemImage: "square.stack.3d.up" },
  { value: "solid", label: "Solid", systemImage: "circle.fill" },
];

export function SettingsMenu() {
  const router = useRouter();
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
  } = useCalculator();
  const C = useTheme();
  const [reviewing, setReviewing] = useState(false);
  const reviewInFlight = useRef(false);

  const availableColors = useMemo(() => {
    if (plateColorMode === "gradient") {
      return PLATE_COLOR_OPTIONS.filter((hex) => hex !== WHITE_PLATE);
    }
    return PLATE_COLOR_OPTIONS;
  }, [plateColorMode]);

  const showColorMenu = plateColorMode === "gradient" || plateColorMode === "solid";
  const selectedColorLabel = PLATE_COLOR_LABELS[plateColorBase] ?? plateColorBase;

  const handleBarWeightPress = useCallback(() => {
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
  }, [barWeight, setBarWeight]);

  const handlePlateColorMode = useCallback(
    (value: PlateColorMode) => {
      Haptics.selectionAsync();
      if (value === "gradient" && plateColorBase === WHITE_PLATE) {
        setPlateColorBase(DEFAULT_PLATE_COLOR_BASE);
      }
      setPlateColorMode(value);
    },
    [plateColorBase, setPlateColorBase, setPlateColorMode],
  );

  const handlePlateColorSelect = useCallback(
    (hex: string) => {
      if (hex === plateColorBase) return;
      Haptics.selectionAsync();
      setPlateColorBase(hex);
    },
    [plateColorBase, setPlateColorBase],
  );

  const handleAlgorithmChange = useCallback(
    (algo: PRAlgorithm, isOn: boolean) => {
      if (isOn) {
        if (prAlgorithms.includes(algo)) return;
        Haptics.selectionAsync();
        setPRAlgorithms([...prAlgorithms, algo]);
        return;
      }
      if (prAlgorithms.length <= 1) return;
      Haptics.selectionAsync();
      setPRAlgorithms(prAlgorithms.filter((a) => a !== algo));
    },
    [prAlgorithms, setPRAlgorithms],
  );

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

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <Host
      style={{ flex: 1 }}
      useViewportSizeMeasurement
      colorScheme={appearance}
      seedColor={C.accent}
    >
      <NavigationStack>
        <Toolbar>
          <Form
            modifiers={[
              navigationTitle("Settings"),
              navigationBarTitleDisplayMode("large"),
            ]}
          >
            <Section modifiers={[listSectionMargins({ edges: "top", length: 10 })]}>
              <Button
                modifiers={[
                  buttonStyle("plain"),
                  accessibilityLabel("Bar weight"),
                  accessibilityHint("Tap to set bar weight"),
                  accessibilityValue(`${barWeight} ${unit}`),
                ]}
                onPress={handleBarWeightPress}
              >
                <HStack>
                  <Text>Bar weight</Text>
                  <Spacer />
                  <Text modifiers={[foregroundStyle(C.accent), monospacedDigit()]}>
                    {`${barWeight} ${unit}`}
                  </Text>
                </HStack>
              </Button>
            </Section>

            <Section header={segmentedHeader("Unit")}>
              <Picker
                selection={unit}
                onSelectionChange={(value) => {
                  if (value === "kg" || value === "lb") {
                    setUnit(value);
                  }
                }}
                modifiers={[...SEGMENT_ROW_MODIFIERS, tint(C.accent)]}
              >
                <Text modifiers={[tag("kg")]}>kg</Text>
                <Text modifiers={[tag("lb")]}>lb</Text>
              </Picker>
            </Section>

            <Section header={segmentedHeader("Appearance")}>
              <Picker
                selection={appearance}
                onSelectionChange={(value) => {
                  if (value === "light" || value === "dark") {
                    Haptics.selectionAsync();
                    setAppearance(value);
                  }
                }}
                modifiers={[...SEGMENT_ROW_MODIFIERS, tint(C.accent)]}
                label="Appearance"
              >
                <Text modifiers={[tag("light")]}>Light</Text>
                <Text modifiers={[tag("dark")]}>Dark</Text>
              </Picker>
            </Section>

            <Section title="Plate colors">
              {PLATE_COLOR_MODES.map(({ value, label, systemImage }) => {
                const isSelected = plateColorMode === value;
                return (
                  <Button
                    key={value}
                    modifiers={[
                      buttonStyle("plain"),
                      accessibilityLabel(`${label} plate color mode`),
                    ]}
                    onPress={() => handlePlateColorMode(value)}
                  >
                    <HStack spacing={12}>
                      <Label title={label} systemImage={systemImage} />
                      <Spacer />
                      {isSelected ? (
                        <Image systemName="checkmark" color={C.accent} size={17} />
                      ) : null}
                    </HStack>
                  </Button>
                );
              })}
              {showColorMenu ? (
                <Menu
                  modifiers={[
                    buttonStyle("plain"),
                    accessibilityLabel("Plate color"),
                    accessibilityHint("Choose a plate color"),
                    accessibilityValue(selectedColorLabel),
                  ]}
                  label={
                    <HStack>
                      <Text>Color</Text>
                      <Spacer />
                      <Image systemName="circle.fill" color={plateColorBase} size={18} />
                    </HStack>
                  }
                >
                  {availableColors.map((hex) => {
                    const label = PLATE_COLOR_LABELS[hex] ?? hex;
                    const isSelected = plateColorBase === hex;
                    return (
                      <Toggle
                        key={hex}
                        label={label}
                        systemImage="circle.fill"
                        isOn={isSelected}
                        onIsOnChange={(isOn) => {
                          if (isOn) handlePlateColorSelect(hex);
                        }}
                        modifiers={[foregroundStyle(hex)]}
                      />
                    );
                  })}
                </Menu>
              ) : null}
            </Section>

            <Section title="1RM Algorithms">
              {PR_ALGORITHMS.map((algo) => {
                const isSelected = prAlgorithms.includes(algo);
                const canDeselect = prAlgorithms.length > 1;
                return (
                  <Button
                    key={algo}
                    onPress={() => handleAlgorithmChange(algo, !isSelected)}
                    modifiers={[
                      buttonStyle("plain"),
                      disabled(isSelected && !canDeselect),
                      accessibilityLabel(`${PR_ALGORITHM_LABELS[algo]} algorithm`),
                      accessibilityValue(isSelected ? "Selected" : "Not selected"),
                    ]}
                  >
                    <HStack modifiers={[contentShape(shapes.rectangle())]}>
                      <Text>{PR_ALGORITHM_LABELS[algo]}</Text>
                      <Spacer />
                      <AlgorithmCheckmark selected={isSelected} color={C.accent} />
                    </HStack>
                  </Button>
                );
              })}
            </Section>

            <Section>
              <Button
                modifiers={[
                  buttonStyle("plain"),
                  disabled(reviewing),
                  accessibilityLabel("Rate “The Barbell Calculator”"),
                  accessibilityHint("Opens the App Store rating prompt"),
                ]}
                onPress={handleReview}
              >
                <HStack modifiers={[contentShape(shapes.rectangle())]}>
                  <Label
                    title="Rate “The Barbell Calculator”"
                    systemImage="star"
                    modifiers={[foregroundStyle(C.accent)]}
                  />
                  <Spacer />
                </HStack>
              </Button>
            </Section>
          </Form>

          <Toolbar.Content>
            <ToolbarItem placement="topBarLeading">
              <Button
                modifiers={[
                  buttonStyle("plain"),
                  fixedSize({ horizontal: true }),
                  accessibilityLabel("Back"),
                  accessibilityHint("Return to the previous screen"),
                ]}
                onPress={handleBack}
              >
                <Image systemName="chevron.backward" color={C.accent} size={17} />
              </Button>
            </ToolbarItem>
          </Toolbar.Content>
        </Toolbar>
      </NavigationStack>
    </Host>
  );
}
