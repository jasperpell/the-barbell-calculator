import { Platform } from "react-native";
import { isRunningInExpoGo } from "expo";
import { prompt as nativePrompt, type PromptButton } from "@ebrimasamba/react-native-prompt";
import { t } from "./i18n";

// iOS uses the built-in Alert.prompt, but Android needs the custom native module.
export const supportsNativeTextPrompt =
  Platform.OS === "ios" || (Platform.OS === "android" && !isRunningInExpoGo());

export type NativePromptOptions = {
  title: string;
  message?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  keyboardType?: string;
  onSubmit: (text: string) => void;
  onCancel?: () => void;
};

export function promptTextInput(options: NativePromptOptions): void {
  if (!supportsNativeTextPrompt) return;

  const buttons: PromptButton[] = [
    { text: t("cancel"), style: "cancel" },
    { text: options.confirmText ?? t("ok"), style: "default" },
  ];

  void nativePrompt({
    title: options.title,
    message: options.message,
    type: "plain-text",
    defaultValue: options.defaultValue ?? "",
    placeholder: options.placeholder,
    keyboardType: options.keyboardType,
    buttons,
    onConfirm: (text) => options.onSubmit(text),
    onCancel: options.onCancel,
  });
}
