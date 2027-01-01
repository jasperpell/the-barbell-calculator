import React, { useCallback } from "react";
import { useRouter } from "expo-router";

import { CircularMenuButton } from "@/components/CircularMenuButton";
import { DEV_MENU_LONG_PRESS_DELAY_MS } from "@/hooks/useDevMenuLongPress";
import { showDevMenuAlert } from "@/lib/dev-menu";
import { t } from "@/lib/i18n";

type SettingsButtonProps = {
  beforeOpen?: () => void;
  hitSlop?: number;
};

export function SettingsButton({ beforeOpen, hitSlop = 0 }: SettingsButtonProps) {
  const router = useRouter();

  const handlePress = useCallback(() => {
    beforeOpen?.();
    router.push("/settings");
  }, [beforeOpen, router]);

  const handleLongPress = useCallback(() => {
    beforeOpen?.();
    showDevMenuAlert();
  }, [beforeOpen]);

  return (
    <CircularMenuButton
      systemImage="gearshape"
      ioniconName="settings-outline"
      variant="glass"
      size={44}
      iconSize={17}
      ioniconSize={22}
      hitSlop={hitSlop}
      onPress={handlePress}
      onLongPress={handleLongPress}
      longPressDelayMs={DEV_MENU_LONG_PRESS_DELAY_MS}
      accessibilityLabel={t("settings")}
    />
  );
}
