import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image, type ImageSource } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import PressableScale from "@/components/ui/PressableScale";
import { fonts, radius, spacing, useThemedStyles, type ThemeColors } from "@/theme";

type ScanAnalyzingViewProps = {
  imageUri?: string | ImageSource;
  /** What is being read: a photo (default), a description only, or a retry with a hint. */
  mode?: "photo" | "description" | "retry" | "barcode";
  onCancel: () => void;
};

const COPY = {
  photo: { title: "Reading your plate", copy: "Finding the foods and their portions. This takes a few seconds." },
  description: { title: "Reading your meal", copy: "Finding the foods and portions in what you wrote. This takes a few seconds." },
  retry: { title: "Looking again", copy: "Checking the meal again with your note. This takes a few seconds." },
  barcode: { title: "Looking up the product", copy: "Finding this barcode and the nutrition on its label." },
};

/** How long the bar takes to creep to 90%; it never claims to finish on its own. */
const CREEP_MS = 6000;

/** Step 2 of a scan: the photo stays on screen while it is read, with one way out. */
const ScanAnalyzingView = ({ imageUri, mode = "photo", onCancel }: ScanAnalyzingViewProps) => {
  const { title, copy } = COPY[mode];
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
    <View style={[styles.screen, !imageUri && styles.plain]}>
      {imageUri ? <Image source={imageUri} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      {imageUri ? <View style={styles.dim} /> : null}

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Cancel"
        onPress={onCancel}
        style={[styles.cancel, { top: insets.top + spacing.md }]}
      >
        <Text style={styles.cancelText}>Cancel</Text>
      </PressableScale>

      <View style={[styles.card, { bottom: insets.bottom + spacing.xxxl }]} accessibilityLiveRegion="polite">
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.copy}>{copy}</Text>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={title}>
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
    plain: { backgroundColor: "transparent" },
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
