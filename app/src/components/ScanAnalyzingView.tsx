import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import PressableScale from "@/components/ui/PressableScale";
import { fonts, radius, spacing, useThemedStyles, type ThemeColors } from "@/theme";

type ScanAnalyzingViewProps = {
  imageUri?: string;
  onCancel: () => void;
};

/** How long the bar takes to creep to 90%; it never claims to finish on its own. */
const CREEP_MS = 6000;

/** Step 2 of a scan: the photo stays on screen while it is read, with one way out. */
const ScanAnalyzingView = ({ imageUri, onCancel }: ScanAnalyzingViewProps) => {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 0.5 : 0.08);

  useEffect(() => {
    if (reduceMotion) return;
    progress.set(withTiming(0.9, { duration: CREEP_MS, easing: Easing.out(Easing.cubic) }));
  }, [progress, reduceMotion]);

  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));

  return (
    <View style={styles.screen}>
      {imageUri ? <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      <View style={styles.dim} />

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Cancel and go back to the camera"
        onPress={onCancel}
        style={[styles.cancel, { top: insets.top + spacing.md }]}
      >
        <Text style={styles.cancelText}>Cancel</Text>
      </PressableScale>

      <View style={[styles.card, { bottom: insets.bottom + spacing.xxxl }]} accessibilityLiveRegion="polite">
        <Text style={styles.title} accessibilityRole="header">
          Reading your plate
        </Text>
        <Text style={styles.copy}>Finding the foods and their portions. This takes a few seconds.</Text>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="Reading your plate">
          <Animated.View style={[styles.bar, barStyle]} />
        </View>
      </View>
    </View>
  );
};

export default ScanAnalyzingView;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { backgroundColor: colors.camera, flex: 1 },
    dim: { backgroundColor: "rgba(0,0,0,0.35)", bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
    cancel: {
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      left: spacing.lg,
      paddingHorizontal: spacing.lg,
      position: "absolute",
    },
    cancelText: { color: colors.onCamera, fontFamily: fonts.medium, fontSize: 15 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      gap: spacing.xs,
      left: spacing.lg,
      padding: spacing.xxl,
      position: "absolute",
      right: spacing.lg,
    },
    title: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    copy: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    track: { backgroundColor: colors.primaryContainer, borderRadius: 3, height: 6, marginTop: spacing.md, overflow: "hidden" },
    bar: { backgroundColor: colors.primary, borderRadius: 3, height: 6, transformOrigin: "left", width: "100%" },
  });
