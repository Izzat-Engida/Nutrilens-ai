import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import Button from "@/components/ui/Button";
import PressableScale from "@/components/ui/PressableScale";
import TextField from "@/components/ui/TextField";
import InlineMessage from "@/components/ui/InlineMessage";
import type { ScanNotice } from "@/types/scan";
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from "@/theme";

export const MAX_DESCRIPTION = 500;

const EXAMPLES = ["Shiro with 2 injera", "Chicken burger and fries", "A banana and coffee with milk"];

type ScanDescribeViewProps = {
  initialText?: string;
  onBack: () => void;
  onSubmit: (description: string) => void;
  /** Busy or offline: shown just above the button, with "Try again". */
  notice?: ScanNotice | null;
};

/** Log a meal from words alone: what was eaten and roughly how much. */
const ScanDescribeView = ({ initialText = "", onBack, onSubmit, notice }: ScanDescribeViewProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(initialText);
  const trimmed = text.trim();

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <PressableScale accessibilityRole="button" accessibilityLabel="Back to the camera" onPress={onBack} style={styles.backButton}>
          <ArrowLeft size={20} color={colors.onSurface} />
        </PressableScale>

        <View style={styles.heading}>
          <Text style={styles.title} accessibilityRole="header">
            Describe your meal
          </Text>
          <Text style={styles.subtitle}>Say what you ate and roughly how much. We’ll estimate the nutrition.</Text>
        </View>

        <View style={styles.card}>
          <TextField
            label="What did you eat?"
            value={text}
            onChangeText={setText}
            placeholder="e.g. 2 boiled eggs and a slice of bread"
            multiline
            autoFocus={!initialText}
            maxLength={MAX_DESCRIPTION}
            hint={
              text.length > MAX_DESCRIPTION - 100
                ? `${text.length} / ${MAX_DESCRIPTION}`
                : "Amounts help: “a big bowl”, “2 slices”, “300 g”."
            }
          />
        </View>

        <View style={styles.examples}>
          <Text style={styles.examplesLabel}>Or start from an example</Text>
          <View style={styles.chips}>
            {EXAMPLES.map((example) => (
              <Pressable
                key={example}
                accessibilityRole="button"
                accessibilityLabel={`Use example: ${example}`}
                onPress={() => setText(example)}
                style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
              >
                <Text style={styles.chipText}>{example}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        <InlineMessage message={notice?.message} actionLabel={notice?.actionLabel} onAction={notice?.onAction} />
        <Button label="Estimate nutrition" size="lg" disabled={!trimmed} onPress={() => onSubmit(trimmed)} />
      </View>
    </KeyboardAvoidingView>
  );
};

export default ScanDescribeView;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1 },
    content: { gap: spacing.xxl, paddingBottom: spacing.xxl, paddingHorizontal: spacing.lg },
    backButton: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.outlineVariant,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    heading: { gap: 6, paddingHorizontal: spacing.xs },
    title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.cardBorder,
      borderRadius: radius.xl,
      borderWidth: 1,
      padding: spacing.xl,
    },
    examples: { gap: 10, paddingHorizontal: spacing.xs },
    examplesLabel: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    chip: {
      backgroundColor: colors.surface,
      borderColor: colors.outline,
      borderRadius: 18,
      borderWidth: 1,
      justifyContent: "center",
      minHeight: 36,
      paddingHorizontal: 14,
    },
    chipPressed: { backgroundColor: colors.surfaceVariant },
    chipText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 14 },
    footer: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  });
