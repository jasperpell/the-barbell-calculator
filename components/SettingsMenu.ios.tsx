import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Platform } from "react-native";
import { Host } from "@expo/ui";
import {
  Button,
  Form,
  HStack,
  Image,
  Label,
  NavigationDestination,
  NavigationLink,
  NavigationStack,
  Picker,
  Section,
  Spacer,
  Text,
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
  font,
  foregroundStyle,
  frame,
  labelStyle,
  lineSpacing,
  listRowBackground,
  listRowInsets,
  listRowSeparator,
  listSectionMargins,
  listSectionSpacing,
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

import { isAppearanceMode } from "@/constants/colors";
import { useCalculator } from "@/context/calculator-context";
import { useTheme } from "@/hooks/useTheme";
import {
  DEFAULT_PLATE_COLOR_BASE,
  isPlateColorMode,
  PLATE_COLOR_MODES,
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

const SEGMENT_ROW_MODIFIERS = [
  pickerStyle("segmented"),
  listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
  listRowBackground("clear"),
  listRowSeparator("hidden"),
] as const;

// A 32-point control centered in a transparent 52-point row already
// contributes 10 points on each side. Only solid rows need the bottom margin.
const SEGMENT_INSET = (52 - 32) / 2;
const solidBottom = listSectionMargins({ edges: "bottom", length: SEGMENT_INSET });
const noTopMargin = listSectionMargins({ edges: "top", length: 0 });
const segmentMargins = listSectionMargins({ edges: "vertical", length: 0 });

// Align section headers with the 16-point outer edge of the cards and segmented controls.
const HEADER_OUTSET = 16;

function sectionHeader(title: string, compactBottom = false) {
  return (
    <Text
      modifiers={[
        frame({ maxWidth: Infinity, alignment: "leading" }),
        padding({
          horizontal: -HEADER_OUTSET,
          ...(compactBottom ? { bottom: -SEGMENT_INSET } : {}),
        }),
      ]}
    >
      {title}
    </Text>
  );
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

// Darker text variants keep bright plate colors readable on white rows.
const LIGHT_MODE_INKS: Record<string, string> = {
  "#FF453A": "#C52C24",
  "#FF9F0A": "#A35100",
  "#FFD60A": "#856900",
  "#32D74B": "#147A30",
  "#64D2FF": "#006D94",
  "#0A84FF": "#0064CE",
  "#BF5AF2": "#9135BD",
  "#FF375F": "#C72049",
  "#8E8E93": "#606065",
  [WHITE_PLATE]: "#73737A",
};

function isValidWeight(clean: string): boolean {
  return VALID_DECIMAL_RE.test(clean) && parseFloat(clean) > 0;
}

const PLATE_COLOR_MODE_META = {
  rainbow: { label: "Rainbow", icon: "circle.hexagonpath.fill" },
  gradient: { label: "Gradient", icon: "circle.lefthalf.filled" },
  solid: { label: "Solid", icon: "circle.fill" },
  ipf: { label: "IPF", icon: "flag.fill" },
} as const satisfies Record<PlateColorMode, { label: string; icon: string }>;

function PlateColorMenu({ value, onSelect, availableColors }: {
  value: string;
  onSelect: (hex: string) => void;
  availableColors: readonly string[];
}) {
  const C = useTheme();
  const colorInk = (hex: string) => C.isDark ? hex : LIGHT_MODE_INKS[hex] ?? hex;

  return (
    <Picker
      label="Color"
      selection={value}
      onSelectionChange={(selection) => {
        const color = availableColors.find((hex) => hex === selection);
        if (color && color !== value) onSelect(color);
      }}
      modifiers={[pickerStyle("menu"), tint(colorInk(value))]}
    >
      {availableColors.map((hex) => (
        <Text key={hex} modifiers={[tag(hex), foregroundStyle(colorInk(hex))]}>
          {PLATE_COLOR_LABELS[hex] ?? hex}
        </Text>
      ))}
    </Picker>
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
    plateColorBase: savedColor,
    setPlateColorBase,
    prAlgorithms,
    setPRAlgorithms,
  } = useCalculator();
  // Update the entire visible form together, without waiting for the covered tabs.
  const [plateColorBase, previewColor] = React.useOptimistic(savedColor);
  const C = useTheme(plateColorBase);
  function selectColor(hex: string) {
    Haptics.selectionAsync();
    React.startTransition(() => {
      previewColor(hex);
      setPlateColorBase(hex);
    });
  }
  const [reviewing, setReviewing] = useState(false);
  const reviewInFlight = useRef(false);

  const availableColors = useMemo(() => {
    if (plateColorMode === "gradient") {
      return PLATE_COLOR_OPTIONS.filter((hex) => hex !== WHITE_PLATE);
    }
    return PLATE_COLOR_OPTIONS;
  }, [plateColorMode]);

  const showColorMenu = plateColorMode === "gradient" || plateColorMode === "solid";

  const handleBarWeightPress = useCallback(() => {
    promptTextInput({
      title: "Bar weight",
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
  }, [setBarWeight]);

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
      colorScheme={C.isDark ? "dark" : "light"}
      seedColor={C.accent}
    >
      <NavigationStack>
        <Toolbar>
          <Form
            modifiers={[
              navigationTitle("Settings"),
              navigationBarTitleDisplayMode("large"),
              listSectionSpacing(10),
            ]}
          >
            <Section modifiers={[listSectionMargins({ edges: "top", length: 10 }), solidBottom]}>
              <Button
                modifiers={[
                  accessibilityLabel("Bar weight"),
                  accessibilityHint("Tap to set bar weight"),
                  accessibilityValue(`${barWeight} ${unit}`),
                ]}
                onPress={handleBarWeightPress}
              >
                <HStack modifiers={[contentShape(shapes.rectangle())]}>
                  <Text modifiers={[foregroundStyle(C.text)]}>Bar weight</Text>
                  <Spacer />
                  <Text modifiers={[foregroundStyle(C.accent), monospacedDigit()]}>
                    {`${barWeight} ${unit}`}
                  </Text>
                </HStack>
              </Button>
            </Section>

            <Section header={sectionHeader("Unit", true)} modifiers={[segmentMargins]}>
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

            <Section header={sectionHeader("Appearance", true)} modifiers={[segmentMargins]}>
              <Picker
                selection={appearance}
                onSelectionChange={(value) => {
                  if (isAppearanceMode(value) && value !== appearance) {
                    Haptics.selectionAsync();
                    setAppearance(value);
                  }
                }}
                modifiers={[...SEGMENT_ROW_MODIFIERS, tint(C.accent)]}
                label="Appearance"
              >
                <Text modifiers={[tag("system")]}>System</Text>
                <Text modifiers={[tag("dark")]}>Dark</Text>
                <Text modifiers={[tag("light")]}>Light</Text>
              </Picker>
            </Section>

            <Section header={sectionHeader("Plate colors")} modifiers={[noTopMargin, solidBottom]}>
              <Picker
                label="Style"
                selection={plateColorMode}
                onSelectionChange={(value) => {
                  if (isPlateColorMode(value)) handlePlateColorMode(value);
                }}
                modifiers={[pickerStyle("menu"), tint(C.accent), labelStyle("titleOnly")]}
              >
                {PLATE_COLOR_MODES.map((value) => {
                  const { label, icon } = PLATE_COLOR_MODE_META[value];
                  return <Label key={value} title={label} systemImage={icon} modifiers={[tag(value)]} />;
                })}
              </Picker>
              {showColorMenu ? (
                <PlateColorMenu
                  value={plateColorBase}
                  onSelect={selectColor}
                  availableColors={availableColors}
                />
              ) : null}
            </Section>

            <Section modifiers={[listSectionMargins({ edges: "top", length: 14 }), solidBottom]}>
              <NavigationLink value="1rm-algorithms">
                <HStack>
                  <Text>1RM Algorithms</Text>
                  <Spacer />
                  <Text modifiers={[foregroundStyle(C.textSecondary)]}>
                    {`${prAlgorithms.length} selected`}
                  </Text>
                </HStack>
              </NavigationLink>
            </Section>

            <Section key="rating" modifiers={[listSectionMargins({ edges: "top", length: 14 })]}>
              <Button
                modifiers={[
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

        <NavigationDestination value="1rm-algorithms">
          <Form
            modifiers={[
              navigationTitle("1RM Algorithms"),
              navigationBarTitleDisplayMode("inline"),
            ]}
          >
            <Section
              modifiers={[noTopMargin, solidBottom]}
              footer={
                <Text
                  modifiers={[
                    font({ size: 13 }),
                    foregroundStyle(C.textSecondary),
                    lineSpacing(2),
                    padding({ horizontal: -12 }),
                  ]}
                >
                  Select which formulas to include when calculating your one-rep max. The selected algorithms get averaged to produce the estimation.
                </Text>
              }
            >
              {PR_ALGORITHMS.map((algo) => {
                const isSelected = prAlgorithms.includes(algo);
                const canDeselect = prAlgorithms.length > 1;
                return (
                  <Button
                    key={algo}
                    onPress={() => handleAlgorithmChange(algo, !isSelected)}
                    modifiers={[
                      disabled(isSelected && !canDeselect),
                      accessibilityLabel(`${PR_ALGORITHM_LABELS[algo]} algorithm`),
                      accessibilityValue(isSelected ? "Selected" : "Not selected"),
                    ]}
                  >
                    <HStack modifiers={[contentShape(shapes.rectangle())]}>
                      <Text modifiers={[foregroundStyle(isSelected && !canDeselect ? C.textSecondary : C.text)]}>
                        {PR_ALGORITHM_LABELS[algo]}
                      </Text>
                      <Spacer />
                      <AlgorithmCheckmark selected={isSelected} color={C.accent} />
                    </HStack>
                  </Button>
                );
              })}
            </Section>
          </Form>
        </NavigationDestination>
      </NavigationStack>
    </Host>
  );
}
