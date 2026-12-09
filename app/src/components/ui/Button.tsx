import React, { type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { colors, fonts, radius, spacing } from "@/theme";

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
  disabled?: boolean;
  size?: "md" | "lg";
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

const palette: Record<Variant, { bg: string; fg: string; border?: string; pressed: string }> = {
  filled: { bg: colors.primary, fg: colors.onPrimary, pressed: "#005BB8" },
  tonal: { bg: colors.primaryContainer, fg: colors.onPrimaryContainer, pressed: "#D6E9FF" },
  outlined: { bg: colors.surface, fg: colors.onSurface, border: colors.outline, pressed: colors.surfaceVariant },
  text: { bg: "transparent", fg: colors.primary, pressed: colors.primaryContainer },
  danger: { bg: "transparent", fg: colors.error, pressed: colors.errorContainer },
};

const Button = ({
  label,
  onPress,
  variant = "filled",
  icon,
  trailingIcon,
  loading = false,
  loadingLabel,
  disabled = false,
  size = "md",
  style,
  accessibilityHint,
}: ButtonProps) => {
  const tone = palette[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityLabel={loading && loadingLabel ? loadingLabel : label}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === "lg" && styles.large,
        { backgroundColor: pressed ? tone.pressed : tone.bg },
        tone.border ? { borderColor: tone.border, borderWidth: 1 } : null,
        variant === "filled" && disabled && !loading && { backgroundColor: colors.primaryDisabled },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={tone.fg} /> : icon}
      <Text style={[styles.label, size === "lg" && styles.labelLarge, { color: tone.fg }]}>
        {loading && loadingLabel ? loadingLabel : label}
      </Text>
      {!loading && trailingIcon}
    </Pressable>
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
    minHeight: 48,
    paddingHorizontal: spacing.xxl,
  },
  large: {
    minHeight: 56,
  },
  label: {
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  labelLarge: {
    fontSize: 16,
  },
});
