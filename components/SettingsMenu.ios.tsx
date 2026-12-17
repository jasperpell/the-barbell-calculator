import React, { useCallback, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { Host } from "@expo/ui";
import {
  Button,
  Circle,
  Form,
  HStack,
  Image,
  Label,
  NavigationStack,
  Picker,
  Section,
  Spacer,
  Text,
  Toggle,
  Toolbar,
  ToolbarItem,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityHint,
  accessibilityLabel,
  accessibilityValue,
  background,
  buttonStyle,
  disabled,
  foregroundStyle,
  frame,
  monospacedDigit,
  navigationBarTitleDisplayMode,
  navigationTitle,
  padding,
  pickerStyle,
  tag,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import * as StoreReview from "expo-store-review";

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
  type PRAlgorithm,
} from "@/lib/calculator";
import { promptTextInput } from "@/lib/native-prompt";

const WHITE_PLATE = "#E5E5EA";
const VALID_DECIMAL_RE = /^\d+(\.\d*)?$/;
const SWATCH_COLUMNS = 5;

function isValidWeight(clean: string): boolean {
  return VALID_DECIMAL_RE.test(clean) && parseFloat(clean) > 0;
}

function chunkColors(colors: string[], size: number): string[][] {
  const rows: string[][] = [];
  for (let i = 0; i < colors.length; i += size) {
    rows.push(colors.slice(i, i + size));
  }
  return rows;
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

function PlateColorSwatch({
  hex,
  selected,
  onSelect,
}: {
  hex: string;
  selected: boolean;
  onSelect: (hex: string) => void;
}) {
  return (
    <Button
      modifiers={[
        buttonStyle("plain"),
        accessibilityLabel(`Select plate color ${hex}`),
      ]}
      onPress={() => {
        Haptics.selectionAsync();
        onSelect(hex);
      }}
    >
      <ZStack>
        {selected ? <Image systemName="circle" color={hex} size={34} /> : null}
        <Circle
          modifiers={[
            frame({
              width: selected ? 24 : 30,
              height: selected ? 24 : 30,
            }),
            background(hex),
          ]}
        />
      </ZStack>
    </Button>
  );
}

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
    targetInput,
    prReps,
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

  const colorRows = useMemo(
    () => chunkColors(availableColors, SWATCH_COLUMNS),
    [availableColors],
  );

  const showColorSwatches = plateColorMode === "gradient" || plateColorMode === "solid";

  const weightNum = parseFloat(targetInput || "0");
  const hasValidInput = !isNaN(weightNum) && weightNum > 0 && (prReps || 0) > 0;
  const prResult = useMemo(() => {
    if (!hasValidInput) return null;
    return calculatePR(weightNum, prReps, PR_ALGORITHMS);
  }, [weightNum, prReps, hasValidInput]);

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
            <Section title="Barbell">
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

            <Section title="Unit">
              <Picker
                selection={unit}
                onSelectionChange={(value) => {
                  if (value === "kg" || value === "lb") {
                    setUnit(value);
                  }
                }}
                modifiers={[pickerStyle("segmented"), tint(C.accent)]}
              >
                <Text modifiers={[tag("kg")]}>kg</Text>
                <Text modifiers={[tag("lb")]}>lb</Text>
              </Picker>
            </Section>

            <Section title="Plate Colors">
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
              {showColorSwatches
                ? colorRows.map((row) => (
                    <HStack
                      key={row.join("-")}
                      spacing={12}
                      modifiers={[padding({ vertical: 4 })]}
                    >
                      {row.map((hex) => (
                        <PlateColorSwatch
                          key={hex}
                          hex={hex}
                          selected={plateColorBase === hex}
                          onSelect={setPlateColorBase}
                        />
                      ))}
                      {row.length < SWATCH_COLUMNS
                        ? Array.from({ length: SWATCH_COLUMNS - row.length }).map((_, index) => (
                            <Spacer key={`pad-${index}`} />
                          ))
                        : null}
                    </HStack>
                  ))
                : null}
            </Section>

            <Section title="Appearance">
              <Picker
                selection={appearance}
                onSelectionChange={(value) => {
                  if (value === "light" || value === "dark") {
                    Haptics.selectionAsync();
                    setAppearance(value);
                  }
                }}
                modifiers={[pickerStyle("segmented"), tint(C.accent)]}
              >
                <Text modifiers={[tag("light")]}>Light</Text>
                <Text modifiers={[tag("dark")]}>Dark</Text>
              </Picker>
            </Section>

            <Section title="1RM Algorithms">
              {PR_ALGORITHMS.map((algo) => {
                const isSelected = prAlgorithms.includes(algo);
                const canDeselect = prAlgorithms.length > 1;
                const value = prResult ? getPRAlgorithmValue(prResult, algo) : null;
                return (
                  <Toggle
                    key={algo}
                    isOn={isSelected}
                    onIsOnChange={(isOn) => handleAlgorithmChange(algo, isOn)}
                    modifiers={[
                      tint(C.accent),
                      disabled(isSelected && !canDeselect),
                      accessibilityLabel(`${PR_ALGORITHM_LABELS[algo]} algorithm`),
                    ]}
                  >
                    <Text>{PR_ALGORITHM_LABELS[algo]}</Text>
                    {value !== null ? (
                      <Text
                        modifiers={[
                          foregroundStyle({ type: "hierarchical", style: "secondary" }),
                          monospacedDigit(),
                        ]}
                      >
                        {`${value} ${unit}`}
                      </Text>
                    ) : null}
                  </Toggle>
                );
              })}
            </Section>

            <Section>
              <Button
                modifiers={[
                  buttonStyle("plain"),
                  disabled(reviewing),
                  accessibilityLabel("Review Barbell"),
                  accessibilityHint("Rate Barbell on the App Store"),
                ]}
                onPress={handleReview}
              >
                <HStack>
                  <Spacer />
                  <Text modifiers={[foregroundStyle(C.accent)]}>Review Barbell</Text>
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
                  accessibilityLabel("Back"),
                  accessibilityHint("Return to the previous screen"),
                ]}
                onPress={handleBack}
              >
                <HStack spacing={3}>
                  <Image systemName="chevron.backward" color={C.accent} size={17} />
                  <Text modifiers={[foregroundStyle(C.accent)]}>Back</Text>
                </HStack>
              </Button>
            </ToolbarItem>
          </Toolbar.Content>
        </Toolbar>
      </NavigationStack>
    </Host>
  );
}
