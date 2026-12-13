import React, { type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { Check } from "lucide-react-native";
import PressableScale from "@/components/ui/PressableScale";
import { fonts, radius, spacing, useTheme, type ThemeColors } from "@/theme";

type Variant = "filled" | "tonal" | "outlined" | "text" | "danger";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: ReactNode;
  /** Icon after the label instead of before. */
  trailingIcon?: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
  /** Just finished: shows a check and `doneLabel` instead of a popup elsewhere. */
  done?: boolean;
  doneLabel?: string;
  disabled?: boolean;
  size?: "md" | "lg";
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

const paletteFor = (colors: ThemeColors): Record<Variant, { bg: string; fg: string; border?: string }> => ({
  filled: { bg: colors.primary, fg: colors.onPrimary },
  tonal: { bg: colors.primaryContainer, fg: colors.onPrimaryContainer },
  outlined: { bg: colors.card, fg: colors.onSurface, border: colors.outline },
  text: { bg: "transparent", fg: colors.primary },
  danger: { bg: "transparent", fg: colors.error },
});

const Button = ({
  label,
  onPress,
  variant = "filled",
  icon,
  trailingIcon,
  loading = false,
  loadingLabel,
  done = false,
  doneLabel = "Saved",
  disabled = false,
  size = "md",
  style,
  accessibilityHint,
}: ButtonProps) => {
  const { colors } = useTheme();
  const tone = paletteFor(colors)[variant];
  const inactive = disabled || loading;
  const showDone = done && !loading;
  const shownLabel = loading && loadingLabel ? loadingLabel : showDone ? doneLabel : label;

  return (
    <PressableScale
      accessibilityHint={accessibilityHint}
      accessibilityLabel={shownLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={[
        styles.base,
        size === "lg" && styles.large,
        { backgroundColor: tone.bg },
        tone.border ? { borderColor: tone.border, borderWidth: 1 } : null,
        variant === "filled" && disabled && !loading && !showDone && { backgroundColor: colors.primaryDisabled },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={tone.fg} /> : showDone ? <Check size={18} color={tone.fg} /> : icon}
      <Text accessibilityLiveRegion="polite" style={[styles.label, size === "lg" && styles.labelLarge, { color: tone.fg }]}>
        {shownLabel}
      </Text>
      {!loading && !showDone && trailingIcon}
    </PressableScale>
  );
};

export default Button;

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderRadius: radius.full,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: spacing.xxl,
  },
  large: {
    minHeight: 60,
  },
  label: {
    fontSize: 16,
    fontFamily: fonts.semibold,
  },
  labelLarge: {
    fontSize: 17,
  },
});
