import React, { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import PressableScale from '@/components/ui/PressableScale';
import InlineMessage from '@/components/ui/InlineMessage';
import { useGetFoodAnalysisHistoryQuery } from '@/store/analysis/foodAnalysisApi';
import { ScanThumb, StatusChip, scanTitle } from '@/components/ScanSummary';
import { daysAgo, formatClock, isoDate } from '@/store/utils/dates';
import type { FoodAnalysis } from '@/store/types';
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

/** How far back the list goes. */
const DAYS = 30;

const dayLabel = (day: string) => {
  if (day === isoDate()) return 'Today';
  if (day === daysAgo(1)) return 'Yesterday';
  return new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
};

const ScanRow = ({ scan, first, onPress }: { scan: FoodAnalysis; first: boolean; onPress: () => void }) => {
  const styles = useThemedStyles(createStyles);
  const kcal = scan.nutrition ? `${Math.round(scan.nutrition.calories)} kcal · ` : '';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${scanTitle(scan)}, ${kcal}${formatClock(scan.created_at)}. Open scan`}
      onPress={onPress}
      scaleTo={0.98}
      style={[styles.row, !first && styles.rowDivider]}
    >
      <ScanThumb scan={scan} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {scanTitle(scan)}
        </Text>
        <Text style={styles.rowMeta}>
          {kcal}
          {formatClock(scan.created_at)}
        </Text>
      </View>
      <StatusChip scan={scan} />
    </PressableScale>
  );
};

/** Past scans: the last 30 days, newest first, grouped by day. */
export default function ScanHistory() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useGetFoodAnalysisHistoryQuery();

  const groups = useMemo(() => {
    const since = daysAgo(DAYS - 1);
    const byDay = new Map<string, FoodAnalysis[]>();
    for (const scan of data ?? []) {
      const day = isoDate(new Date(scan.created_at));
      if (day < since) continue;
      byDay.set(day, [...(byDay.get(day) ?? []), scan]);
    }
    return [...byDay.entries()];
  }, [data]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <PressableScale accessibilityRole="button" accessibilityLabel="Back to the camera" onPress={() => router.back()} style={styles.back}>
          <ArrowLeft size={20} color={colors.onSurface} />
        </PressableScale>
        <View style={styles.heading}>
          <Text style={styles.title} accessibilityRole="header">
            Past scans
          </Text>
          <Text style={styles.subtitle}>Your photos and descriptions from the last {DAYS} days.</Text>
        </View>

        {isLoading && <ActivityIndicator color={colors.primary} style={styles.loading} />}
        <InlineMessage
          message={isError ? "Couldn't load your scans. Check your connection." : null}
          actionLabel="Try again"
          onAction={() => void refetch()}
        />
        {!isLoading && !isError && groups.length === 0 && (
          <Text style={styles.empty}>No scans yet. Take a photo of your meal or describe it, and it will show up here.</Text>
        )}

        {groups.map(([day, scans]) => (
          <View key={day} style={styles.group}>
            <Text style={styles.groupLabel} accessibilityRole="header">
              {dayLabel(day)}
            </Text>
            <View style={styles.card}>
              {scans.map((scan, index) => (
                <ScanRow
                  key={scan.id}
                  scan={scan}
                  first={index === 0}
                  onPress={() => router.push({ pathname: '/pages/Scan/[id]', params: { id: String(scan.id) } })}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { backgroundColor: 'transparent', flex: 1 },
    content: { gap: spacing.lg, paddingBottom: spacing.xxxl, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
    back: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.outlineVariant,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    heading: { gap: 4, paddingHorizontal: spacing.xs },
    title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    loading: { marginTop: spacing.xxl },
    empty: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, paddingHorizontal: spacing.xs },
    group: { gap: spacing.sm },
    groupLabel: { color: colors.onSurfaceVariant, fontFamily: fonts.semibold, fontSize: 14, paddingHorizontal: spacing.xs },
    card: {
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: radius.lg,
      borderWidth: 1,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.xs,
    },
    row: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md },
    rowDivider: { borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth },
    rowText: { flex: 1, gap: 2, minWidth: 0 },
    rowTitle: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
    rowMeta: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, fontVariant: ['tabular-nums'], lineHeight: 18 },
  });
