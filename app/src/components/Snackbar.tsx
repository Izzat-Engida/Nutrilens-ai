import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { elevation, fonts, useThemedStyles, type ThemeColors } from '@/theme'

type SnackbarProps = {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  /** Distance from the bottom of the parent, e.g. to clear a tab bar. */
  bottomOffset?: number;
  tone?: "default" | "error";
  durationMs?: number;
};

const Snackbar = ({
  message,
  actionLabel,
  onAction,
  onDismiss,
  bottomOffset = 24,
  tone = "default",
  durationMs = 4000,
}: SnackbarProps) => {
  const styles = useThemedStyles(createStyles);
  // Held in state, not a ref, so render never reads a ref (React Compiler rule); the lazy initialiser makes it once.
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!message) return;
    AccessibilityInfo.announceForAccessibility(message);
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => onDismiss());
    }, durationMs);
    return () => clearTimeout(timer);
  }, [message, durationMs, onDismiss, opacity]);

  if (!message) return null;

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.wrapper, { bottom: bottomOffset, opacity }]}
    >
      <View style={[styles.bar, tone === "error" && styles.barError]}>
        <Text style={styles.message}>{message}</Text>
        {actionLabel && onAction ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              onAction();
              onDismiss();
            }}
            style={styles.action}
          >
            <Text style={styles.actionText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
};

export default Snackbar;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  wrapper: {
    left: 16,
    position: "absolute",
    right: 16,
  },
  bar: {
    alignItems: "center",
    backgroundColor: colors.inverseSurface,
    borderRadius: 8,
    ...elevation.level3,
    flexDirection: "row",
    minHeight: 48,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 6,
  },
  barError: {
    backgroundColor: colors.errorStrong,
  },
  message: {
    color: colors.inverseOnSurface,
    flex: 1,
    fontFamily: fonts.regular, fontSize: 14,
    lineHeight: 20,
  },
  action: {
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 12,
  },
  actionText: {
    color: colors.inversePrimary,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
});
