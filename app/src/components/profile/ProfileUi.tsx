import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, type LucideIcon } from 'lucide-react-native';
import Card from '@/components/ui/Card';
import PressableScale from '@/components/ui/PressableScale';
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

export type Option = { label: string; value: string };

export const GOALS: Option[] = [
  { label: 'Lose weight', value: 'lose_weight' },
  { label: 'Maintain', value: 'maintain_weight' },
  { label: 'Gain weight', value: 'gain_weight' },
  { label: 'Build muscle', value: 'build_muscle' },
];
export const ACTIVITY: Option[] = [
  { label: 'Sedentary', value: 'sedentary' },
  { label: 'Lightly active', value: 'lightly_active' },
  { label: 'Active', value: 'active' },
  { label: 'Very active', value: 'very_active' },
];
export const PACES: Option[] = [
  { label: 'Easy', value: 'Easy' },
  { label: 'Steady', value: 'Steady' },
  { label: 'Fast', value: 'Fast' },
];

export const labelFor = (options: Option[], value?: string | null) => options.find((option) => option.value === value)?.label;

/** Back button plus page title. Goes back in the stack, or to `fallback` when there's nothing to go back to. */
export const PageHeader = ({ title, fallback = '/pages/Home' }: { title: string; fallback?: string }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  return (
    <View style={styles.topBar}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.navigate(fallback as never))}
        style={styles.back}
      >
        <ChevronLeft size={24} color={colors.onSurface} />
      </PressableScale>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
};

/** A titled card grouping related settings. */
export const Section = ({ icon: Icon, title, hint, children }: { icon: LucideIcon; title: string; hint?: string; children: React.ReactNode }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Card style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Icon size={18} color={colors.onPrimaryContainer} />
        </View>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
      {children}
    </Card>
  );
};

export const Choices = ({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (v: string) => void }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.choiceBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chipRow} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              hitSlop={4}
              onPress={() => onChange(option.value)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    topBar: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xs },
    back: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: 24,
      borderWidth: 1,
      height: 48,
      justifyContent: 'center',
      width: 48,
    },
    title: { color: colors.onSurface, flexShrink: 1, fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
    section: { gap: spacing.xs },
    sectionHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
    sectionIcon: {
      alignItems: 'center',
      backgroundColor: colors.primaryContainer,
      borderRadius: 18,
      height: 36,
      justifyContent: 'center',
      width: 36,
    },
    sectionTitle: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 18, lineHeight: 24 },
    sectionHint: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
    choiceBlock: { marginTop: spacing.lg },
    fieldLabel: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14, marginBottom: spacing.sm },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
      backgroundColor: colors.surfaceVariant,
      borderColor: colors.surfaceVariant,
      borderRadius: radius.full,
      borderWidth: 1,
      justifyContent: 'center',
      minHeight: 44,
      paddingHorizontal: spacing.lg,
    },
    chipSelected: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
    chipText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 14 },
    chipTextSelected: { color: colors.onPrimaryContainer, fontFamily: fonts.semibold },
  });
