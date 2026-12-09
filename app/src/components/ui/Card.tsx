import React, { type ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, elevation, radius, spacing } from "@/theme";

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** "inverse" is the dark card used for one highlighted block per screen. */
  tone?: "default" | "inverse";
  onPress?: () => void;
  accessibilityLabel?: string;
};

const Card = ({ children, style, tone = "default", onPress, accessibilityLabel }: CardProps) => {
  const cardStyle = [styles.card, tone === "inverse" && styles.inverse, style];

  if (onPress) {
    return (
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={cardStyle}>{children}</View>;
};

export default Card;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...elevation.level1,
  },
  inverse: {
    backgroundColor: colors.inverseSurface,
  },
  pressed: {
    opacity: 0.85,
  },
});
