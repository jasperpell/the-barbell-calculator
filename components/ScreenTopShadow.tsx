import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { HEADER_TOP_GAP } from "@/constants/layout";
import { useTheme } from "@/hooks/useTheme";

interface ScreenTopShadowProps {
  topInset: number;
}

/** Fixed top scrim that fades out just above the screen title. */
export function ScreenTopShadow({ topInset }: ScreenTopShadowProps) {
  const C = useTheme();
  const height = topInset + HEADER_TOP_GAP;

  const colors = C.isDark
    ? (["rgba(0, 0, 0, 0.92)", "rgba(0, 0, 0, 0.55)", "transparent"] as const)
    : (["rgba(0, 0, 0, 0.62)", "rgba(0, 0, 0, 0.28)", "transparent"] as const);

  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <LinearGradient
        colors={[...colors]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
});
