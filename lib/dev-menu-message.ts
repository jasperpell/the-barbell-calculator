import { t } from "./i18n";

const formatUpdatedAt = (date: Date | null) => {
  if (!date) return t("unavailable");
  try {
    return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return date.toLocaleString();
  }
};

export const getDevMenuMessage = (version: string | undefined, updatedAt: Date | null) => {
  const appVersion = version ?? t("unknown");
  return `${t("version", { version: appVersion })}\n${t("lastUpdated", { date: formatUpdatedAt(updatedAt) })}`;
};
