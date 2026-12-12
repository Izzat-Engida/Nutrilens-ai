import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image, type ImageSource } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RefreshCcw, Search, X } from "lucide-react-native";
import Button from "@/components/ui/Button";
import PressableScale from "@/components/ui/PressableScale";
import TextField from "@/components/ui/TextField";
import InlineMessage from "@/components/ui/InlineMessage";
import type { ScanNotice } from "@/types/scan";
import { MAX_DESCRIPTION } from "@/components/ScanDescribeView";
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from "@/theme";

type ScanNotFoundViewProps = {
  /** The photo, when the scan had one. */
  imageUri?: string | ImageSource;
  hasImage: boolean;
  /** The scan was a barcode the product database doesn't know. */
  barcode?: boolean;
  onDiscard: () => void;
  /** Retake the photo, or rewrite the description when there was no photo. */
  onRetake: () => void;
  onRetry: (hint: string) => void;
  onAddManually: () => void;
  /** Busy or offline after "Try again with my note". */
  notice?: ScanNotice | null;
};

const PHOTO_HEIGHT = 200;

/** No food found: say what it was and try again, or add the foods by hand. Never a dead end. */
const ScanNotFoundView = ({ imageUri, hasImage, barcode = false, onDiscard, onRetake, onRetry, onAddManually, notice }: ScanNotFoundViewProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const trimmed = text.trim();

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {hasImage ? (
          <View style={[styles.photo, { height: PHOTO_HEIGHT + insets.top }]}>
            {imageUri ? <Image source={imageUri} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
          </View>
        ) : (
          <View style={{ height: insets.top + 72 }} />
        )}

        <View style={[styles.card, hasImage && styles.cardOverPhoto]}>
          <View style={styles.icon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Search size={22} color={colors.warning} />
          </View>
          <View style={styles.heading}>
            <Text style={styles.title} accessibilityRole="header">
              {barcode ? "We couldn’t find this product" : hasImage ? "We couldn’t find food in this photo" : "We couldn’t find food in that"}
            </Text>
            <Text style={styles.subtitle}>
              {barcode
                ? "Tell us what it is and how much you had, or add the foods yourself."
                : "Tell us what you ate and we’ll try again, or add the foods yourself."}
            </Text>
          </View>
          <TextField
            label="What did you eat?"
            value={text}
            onChangeText={setText}
            placeholder="e.g. shiro with injera, one plate"
            multiline
            maxLength={MAX_DESCRIPTION}
          />
          <InlineMessage message={notice?.message} actionLabel={notice?.actionLabel} onAction={notice?.onAction} />
          <View style={styles.actions}>
            <Button label="Try again with my note" size="lg" disabled={!trimmed} onPress={() => onRetry(trimmed)} />
            <Button label="Add foods myself" variant="outlined" size="lg" onPress={onAddManually} />
          </View>
        </View>
      </ScrollView>

      {/* Stays reachable however far the card scrolls. */}
      <View style={[styles.topBar, { top: insets.top + spacing.md }]}>
        <PressableScale accessibilityRole="button" accessibilityLabel="Discard scan" onPress={onDiscard} style={[styles.roundButton, !hasImage && styles.onAurora]}>
          <X size={20} color={hasImage ? colors.onCamera : colors.onSurface} />
        </PressableScale>
        <PressableScale accessibilityRole="button" onPress={onRetake} style={[styles.pillButton, !hasImage && styles.onAurora]}>
          <RefreshCcw size={16} color={hasImage ? colors.onCamera : colors.onSurface} />
          <Text style={[styles.pillText, !hasImage && styles.pillTextOnAurora]}>{barcode ? "Scan again" : hasImage ? "Retake" : "Edit text"}</Text>
        </PressableScale>
      </View>
    </KeyboardAvoidingView>
  );
};

export default ScanNotFoundView;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1 },
    photo: { backgroundColor: colors.inverseSurface, overflow: "hidden" },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.cardBorder,
      borderRadius: radius.xl,
      borderWidth: 1,
      gap: spacing.lg,
      marginHorizontal: spacing.lg,
      padding: spacing.xl,
    },
    cardOverPhoto: { marginTop: -spacing.xxl },
    icon: {
      alignItems: "center",
      backgroundColor: colors.warningContainer,
      borderRadius: 22,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    heading: { gap: 6 },
    title: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    actions: { gap: spacing.sm },
    topBar: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      left: spacing.lg,
      position: "absolute",
      right: spacing.lg,
    },
    roundButton: {
      alignItems: "center",
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    pillButton: {
      alignItems: "center",
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 22,
      borderWidth: 1,
      flexDirection: "row",
      gap: spacing.sm,
      height: 44,
      paddingHorizontal: spacing.lg,
    },
    onAurora: { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
    pillText: { color: colors.onCamera, fontFamily: fonts.semibold, fontSize: 14 },
    pillTextOnAurora: { color: colors.onSurface },
  });
