import { useMemo } from "react";
import { useCalculator } from "@/context/calculator-context";
import { getColorsWithAccent, ColorPalette } from "@/constants/colors";
import { getAccentColor } from "@/lib/calculator";

export function useTheme(colorOverride?: string): ColorPalette {
  const { appearance, plateColorMode, plateColorBase } = useCalculator();
  const accentHex = getAccentColor(plateColorMode, colorOverride ?? plateColorBase);
  return useMemo(
    () => getColorsWithAccent(appearance, accentHex),
    [appearance, accentHex]
  );
}
