import React, { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import PressableScale from "@/components/ui/PressableScale";
import { radius, spacing, useThemedStyles, type ThemeColors } from "@/theme";

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * "default": the translucent aurora card. "accent": filled with the brand
   * colour, for one highlighted block per screen. "inverse": high-contrast.
   */
  tone?: "default" | "accent" | "inverse";
  onPress?: () => void;
  accessibilityLabel?: string;
};

const Card = ({ children, style, tone = "default", onPress, accessibilityLabel }: CardProps) => {
  const styles = useThemedStyles(createStyles);
  const cardStyle = [styles.card, tone === "accent" && styles.accent, tone === "inverse" && styles.inverse, style];

  if (onPress) {
    return (
      <PressableScale accessibilityLabel={accessibilityLabel} accessibilityRole="button" onPress={onPress} style={cardStyle} scaleTo={0.98}>
        {children}
      </PressableScale>
    );
  }
  return <View style={cardStyle}>{children}</View>;
};

export default Card;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: radius.xl,
      borderWidth: 1,
      overflow: "hidden",
      padding: spacing.xl,
    },
    accent: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    inverse: {
      backgroundColor: colors.inverseSurface,
      borderColor: colors.inverseSurface,
    },
  });
