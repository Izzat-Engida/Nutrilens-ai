import React, { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw } from 'lucide-react-native';
import { useGetNutritionHistoryQuery } from '@/store/nutrition/nutritionApi';
import { useGetMealsQuery } from '@/store/meals/mealsApi';
import { useGetWaterHistoryQuery, useGetWeightProgressQuery } from '@/store/tracking/trackingApi';
import {
  useGenerateRecommendationsMutation,
  useGetRecommendationsQuery,
  useMarkRecommendationReadMutation,
} from '@/store/recommendations/recommendationsApi';
import { toNumber } from '@/store/utils/nutritionEstimate';
import { daysAgo, isoDate } from '@/store/utils/dates';
import { describeApiError } from '@/store/utils/errors';
import { useLoggingStreak } from '@/hooks/useLoggingStreak';
import WeightTrend from '@/components/WeightTrend';
import CaloriesChartCard from '@/components/progress/CaloriesChartCard';
import MacroSplitCard from '@/components/progress/MacroSplitCard';
import { MealBreakdownCard, TopFoodsCard } from '@/components/progress/MealBreakdownCard';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Reveal from '@/components/ui/Reveal';
import PressableScale from '@/components/ui/PressableScale';
import InlineMessage from '@/components/ui/InlineMessage';
import WaterChartCard from '@/components/progress/WaterChartCard';
import { useFloatingNavInset } from '@/components/FloatingTabBar';
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

const PERIODS = [
  { days: 7, label: 'Week' },
  { days: 30, label: 'Month' },
  { days: 365, label: 'Year' },
] as const;

const humanize = (value: string) => {
  const clean = value.replace(/[_-]+/g, ' ').trim();
  return clean ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : '';
};

const Stat = ({ value, label }: { value: string; label: string }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
};

/** Progress: analytics over a chosen period (calories, macros, meals, weight) plus AI tips. */
export default function Insights() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const navInset = useFloatingNavInset();
  const [period, setPeriod] = useState<number>(7);
  const range = { from: daysAgo(period - 1), to: isoDate() };

  const history = useGetNutritionHistoryQuery(range);
  const meals = useGetMealsQuery(range);
  const recommendations = useGetRecommendationsQuery();
  const progress = useGetWeightProgressQuery();
  const water = useGetWaterHistoryQuery(range);
  const streak = useLoggingStreak();
  const [generate, { isLoading: generating }] = useGenerateRecommendationsMutation();
  const [markRead] = useMarkRecommendationReadMutation();
  const [refreshing, setRefreshing] = useState(false);
  const [tipsError, setTipsError] = useState<string | null>(null);

  const days = history.data ?? [];
  const logged = days.filter((day) => toNumber(day.calories_consumed) > 0);
  const avgKcal = logged.length ? logged.reduce((sum, day) => sum + toNumber(day.calories_consumed), 0) / logged.length : 0;
  const onTarget = logged.filter((day) => {
    const goal = toNumber(day.calorie_goal);
    return goal > 0 && Math.abs(toNumber(day.calories_consumed) - goal) <= goal * 0.1;
  }).length;
  const tips = recommendations.data ?? [];

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([history.refetch(), meals.refetch(), recommendations.refetch(), progress.refetch(), water.refetch()]);
    setRefreshing(false);
  };

  const getNewTips = async () => {
    setTipsError(null);
    try {
      await generate().unwrap();
    } catch (error) {
      setTipsError(describeApiError(error, "Couldn't get new tips. Try again in a moment."));
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: navInset }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        <Reveal index={0}>
          <Text style={styles.title} accessibilityRole="header">
            Progress
          </Text>
          <Text style={styles.subtitle}>How your eating and weight are trending, and what to try next.</Text>
          <View style={styles.periods} accessibilityRole="radiogroup" accessibilityLabel="Period">
            {PERIODS.map((option) => {
              const active = option.days === period;
              return (
                <PressableScale
                  key={option.days}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => setPeriod(option.days)}
                  style={[styles.period, active && styles.periodActive]}
                >
                  <Text style={[styles.periodText, active && styles.periodTextActive]}>{option.label}</Text>
                </PressableScale>
              );
            })}
          </View>
        </Reveal>

        <Reveal index={1}>
          <Card style={styles.statsCard}>
            <Stat value={avgKcal ? Math.round(avgKcal).toLocaleString() : '–'} label="avg kcal a day" />
            <View style={styles.statDivider} />
            <Stat value={`${onTarget}/${logged.length || 0}`} label="days on target" />
            <View style={styles.statDivider} />
            <Stat value={`${streak}`} label={streak === 1 ? 'day streak' : 'day streak'} />
          </Card>
        </Reveal>

        {history.isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <>
            <Reveal index={2}>
              <CaloriesChartCard key={period} days={days} />
            </Reveal>
            <Reveal index={3}>
              <MacroSplitCard days={days} />
            </Reveal>
            {water.data && (
              <Reveal index={3}>
                <WaterChartCard key={period} days={water.data} />
              </Reveal>
            )}
          </>
        )}

        <Reveal index={4}>
          <Card>
            <WeightTrend key={period} progress={progress.data} periodDays={period} />
          </Card>
        </Reveal>

        <Reveal index={5}>
          <MealBreakdownCard meals={meals.data ?? []} />
        </Reveal>

        <Reveal index={6}>
          <TopFoodsCard meals={meals.data ?? []} />
        </Reveal>

        <Reveal index={7}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Tips for you
            </Text>
            {tips.length > 0 && (
              <Button
                label="New tips"
                variant="text"
                icon={<RefreshCw size={16} color={colors.primary} />}
                loading={generating}
                loadingLabel="Thinking…"
                onPress={() => void getNewTips()}
              />
            )}
          </View>
        </Reveal>

        <InlineMessage message={tipsError} />

        {recommendations.isLoading && <ActivityIndicator color={colors.primary} style={styles.loading} />}

        {!recommendations.isLoading && tips.length === 0 && (
          <Card>
            <Text style={styles.emptyTitle}>No tips yet</Text>
            <Text style={styles.emptyText}>
              We&apos;ll look at your meals, weight and remaining macros and suggest what to eat next. Works best after a day or two of logging.
            </Text>
            <Button label="Get tips" loading={generating} loadingLabel="Thinking…" onPress={() => void getNewTips()} style={styles.emptyButton} />
          </Card>
        )}

        {tips.map((tip, index) => (
          <Reveal key={tip.id} index={8 + index}>
            <Card
              onPress={() => !tip.is_read && void markRead({ id: tip.id, is_read: true })}
              accessibilityLabel={`${tip.is_read ? '' : 'New. '}${tip.title}. ${tip.message}`}
            >
              <View style={styles.tipMetaRow}>
                {!tip.is_read && <View style={styles.unreadDot} />}
                <Text style={styles.tipMeta}>
                  {humanize(tip.type)}
                  {tip.priority === 'high' ? ' · Important' : ''}
                </Text>
              </View>
              <Text style={[styles.tipTitle, tip.is_read && styles.readText]}>{tip.title}</Text>
              <Text style={styles.tipMessage}>{tip.message}</Text>
            </Card>
          </Reveal>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: 'transparent' },
    content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
    title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 42, paddingHorizontal: spacing.sm },
    subtitle: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 15,
      lineHeight: 22,
      marginTop: spacing.xs,
      paddingHorizontal: spacing.sm,
    },
    periods: {
      alignSelf: 'flex-start',
      backgroundColor: colors.chipBar,
      borderColor: colors.cardBorder,
      borderRadius: radius.full,
      borderWidth: 1,
      flexDirection: 'row',
      gap: spacing.xs,
      marginTop: spacing.lg,
      padding: spacing.xs,
    },
    period: { borderRadius: radius.full, justifyContent: 'center', minHeight: 44, paddingHorizontal: spacing.xl },
    periodActive: { backgroundColor: colors.primary },
    periodText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 14 },
    periodTextActive: { color: colors.onPrimary, fontFamily: fonts.semibold },
    statsCard: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingVertical: spacing.lg },
    stat: { alignItems: 'center', flex: 1, minWidth: 0, paddingHorizontal: spacing.xs },
    statValue: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 24, fontVariant: ['tabular-nums'], lineHeight: 30 },
    statLabel: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, marginTop: 2, textAlign: 'center' },
    statDivider: { backgroundColor: colors.outlineVariant, marginVertical: spacing.xs, width: 1 },
    loading: { marginVertical: spacing.xxl },
    sectionHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.lg,
      minHeight: 48,
      paddingHorizontal: spacing.sm,
    },
    sectionTitle: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    emptyTitle: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16 },
    emptyText: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
    emptyButton: { alignSelf: 'flex-start', marginTop: spacing.lg },
    tipMetaRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
    unreadDot: { backgroundColor: colors.primary, borderRadius: 4, height: 8, width: 8 },
    tipMeta: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 13 },
    tipTitle: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, marginTop: spacing.xs },
    readText: { color: colors.onSurfaceVariant },
    tipMessage: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
  });
