import { useMemo } from "react";
import { useColorScheme } from "react-native";
import { useCalculator } from "@/context/calculator-context";
import {
  getColorsWithAccent,
  resolveAppearance,
  ColorPalette,
} from "@/constants/colors";
import { getAccentColor } from "@/lib/calculator";

export function useTheme(colorOverride?: string): ColorPalette {
  const { appearance, plateColorMode, plateColorBase } = useCalculator();
  const systemColorScheme = useColorScheme();
  const resolvedAppearance = resolveAppearance(appearance, systemColorScheme);
  const accentHex = getAccentColor(plateColorMode, colorOverride ?? plateColorBase);
  return useMemo(
    () => getColorsWithAccent(resolvedAppearance, accentHex),
    [resolvedAppearance, accentHex]
  );
}
