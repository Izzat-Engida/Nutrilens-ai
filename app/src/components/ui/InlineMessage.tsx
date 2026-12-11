import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { fonts, radius, spacing, useThemedStyles, type ThemeColors } from "@/theme";

type InlineMessageProps = {
  message: string | null | undefined;
  /** `error` (default) for something that went wrong, `info` for a neutral note. */
  tone?: "error" | "info";
  /** One follow-up, e.g. "Try again". */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * A message shown in place, next to what it is about (under a Save button,
 * on the scan screen), never as a popup. Renders nothing without a message.
 */
const InlineMessage = ({ message, tone = "error", actionLabel, onAction, style }: InlineMessageProps) => {
  const styles = useThemedStyles(createStyles);
  if (!message) return null;
  return (
    <View style={[styles.box, tone === "error" ? styles.error : styles.info, style]} accessibilityLiveRegion="polite">
      <Text style={[styles.text, tone === "error" ? styles.errorText : styles.infoText]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction} style={styles.action}>
          <Text style={[styles.actionText, tone === "error" ? styles.errorText : styles.infoText]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export default InlineMessage;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    box: {
      alignItems: "center",
      borderRadius: radius.md,
      flexDirection: "row",
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    error: { backgroundColor: colors.errorContainer },
    info: { backgroundColor: colors.surfaceVariant },
    text: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
    errorText: { color: colors.error },
    infoText: { color: colors.onSurface },
    action: { minHeight: 32, justifyContent: "center" },
    actionText: { fontFamily: fonts.semibold, fontSize: 14, textDecorationLine: "underline" },
  });
