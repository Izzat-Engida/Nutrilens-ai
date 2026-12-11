import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Card from '@/components/ui/Card';
import { formatWater } from '@/store/utils/water';
import type { WaterDay } from '@/store/types';
import { fonts, radius, spacing, useThemedStyles, type ThemeColors } from '@/theme';

const CHART_HEIGHT = 140;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Bar = { key: string; label: string; ml: number; reached: boolean; today: boolean };

/** A week or month: one bar per day. A year: one bar per month, its daily average. */
const barsFor = (days: WaterDay[], goal: number): Bar[] => {
  const today = days.at(-1)?.date;
  if (days.length <= 31) {
    const short = days.length > 7;
    return days.map((day) => {
      const date = new Date(`${day.date}T12:00:00`);
      return {
        key: day.date,
        label: short ? String(date.getDate()) : day.date === today ? 'Today' : date.toLocaleDateString(undefined, { weekday: 'short' }),
        ml: day.total_ml,
        reached: day.total_ml >= goal,
        today: day.date === today,
      };
    });
  }
  const byMonth = new Map<string, number[]>();
  for (const day of days) {
    const month = day.date.slice(0, 7);
    byMonth.set(month, [...(byMonth.get(month) ?? []), day.total_ml]);
  }
  return [...byMonth.entries()].map(([month, totals]) => {
    const avg = Math.round(totals.reduce((sum, ml) => sum + ml, 0) / totals.length);
    return { key: month, label: MONTHS[Number(month.slice(5)) - 1].slice(0, 1), ml: avg, reached: avg >= goal, today: month === today?.slice(0, 7) };
  });
};

/** Insights › Water: the average a day, days on goal, and a bar per day (or month). */
const WaterChartCard = ({ days }: { days: WaterDay[] }) => {
  const styles = useThemedStyles(createStyles);
  const goal = days.at(-1)?.goal_ml ?? 2000;
  const tracked = days.filter((day) => day.total_ml > 0);
  const average = tracked.length ? Math.round(tracked.reduce((sum, day) => sum + day.total_ml, 0) / tracked.length / 50) * 50 : 0;
  const onGoal = days.filter((day) => day.total_ml >= goal).length;
  const bars = useMemo(() => barsFor(days, goal), [days, goal]);
  const top = Math.max(goal * 1.2, ...bars.map((bar) => bar.ml), 1);
  const goalOffset = (goal / top) * CHART_HEIGHT;

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title} accessibilityRole="header">
            Water
          </Text>
          <Text style={styles.subtitle}>
            {tracked.length ? (
              <>
                <Text style={styles.average}>{formatWater(average)}</Text> a day on average
              </>
            ) : (
              'No water logged yet. Tap + on Home to add a glass.'
            )}
          </Text>
        </View>
        {tracked.length > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {onGoal} of {days.length} days on goal
            </Text>
          </View>
        )}
      </View>

      <View
        style={styles.chart}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Water ${tracked.length ? `averaged ${formatWater(average)} a day` : 'not logged'}, ${onGoal} of ${days.length} days reached the ${formatWater(goal)} goal.`}
      >
        <View style={[styles.goalLine, { bottom: goalOffset }]} />
        <Text style={[styles.goalLabel, { bottom: goalOffset + 4 }]}>Goal {formatWater(goal)}</Text>
        <View style={styles.bars}>
          {bars.map((bar) => (
            <View key={bar.key} style={styles.column}>
              <View
                style={[
                  styles.bar,
                  bars.length > 12 && styles.barThin,
                  { height: Math.max(bar.ml > 0 ? 4 : 0, (bar.ml / top) * CHART_HEIGHT) },
                  bar.reached ? styles.barReached : styles.barUnder,
                  bar.today && styles.barToday,
                ]}
              />
            </View>
          ))}
        </View>
        <View style={styles.labels}>
          {bars.map((bar, index) => (
            <Text
              key={bar.key}
              style={[styles.label, bar.today && styles.labelToday]}
              numberOfLines={1}
            >
              {/* A month has too many days to label each: every 5th, and today. */}
              {bars.length > 12 && !bar.today && index % 5 !== 0 ? '' : bar.label}
            </Text>
          ))}
        </View>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, styles.barReached]} />
          <Text style={styles.legendText}>Reached goal</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, styles.barUnder]} />
          <Text style={styles.legendText}>Under goal</Text>
        </View>
      </View>
    </Card>
  );
};

export default WaterChartCard;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    header: { alignItems: 'flex-start', flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between' },
    headerText: { flex: 1, gap: 4 },
    title: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 18, lineHeight: 24 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22 },
    average: { color: colors.waterText, fontFamily: fonts.displayBold, fontSize: 22 },
    badge: { backgroundColor: colors.waterTrack, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 6 },
    badgeText: { color: colors.waterText, fontFamily: fonts.semibold, fontSize: 13 },
    chart: { height: CHART_HEIGHT + 24, marginTop: spacing.lg },
    goalLine: {
      borderColor: colors.water,
      borderStyle: 'dashed',
      borderTopWidth: 1.5,
      left: 0,
      opacity: 0.6,
      position: 'absolute',
      right: 0,
      marginBottom: 24,
    },
    goalLabel: {
      backgroundColor: colors.surface,
      color: colors.waterText,
      fontFamily: fonts.semibold,
      fontSize: 11,
      marginBottom: 24,
      paddingHorizontal: 4,
      position: 'absolute',
      right: 0,
    },
    bars: { alignItems: 'flex-end', flexDirection: 'row', gap: 4, height: CHART_HEIGHT },
    column: { alignItems: 'center', flex: 1, justifyContent: 'flex-end' },
    bar: { borderTopLeftRadius: 6, borderTopRightRadius: 6, maxWidth: 28, width: '100%' },
    barThin: { borderTopLeftRadius: 2, borderTopRightRadius: 2 },
    barReached: { backgroundColor: colors.water },
    barUnder: { backgroundColor: colors.waterTrack, borderColor: colors.water, borderWidth: StyleSheet.hairlineWidth },
    barToday: { borderColor: colors.waterText, borderWidth: 2 },
    labels: { flexDirection: 'row', gap: 4, height: 24, paddingTop: 6 },
    label: { color: colors.onSurfaceVariant, flex: 1, fontFamily: fonts.regular, fontSize: 11, textAlign: 'center' },
    labelToday: { color: colors.onSurface, fontFamily: fonts.bold },
    legend: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm },
    legendItem: { alignItems: 'center', flexDirection: 'row', gap: 6 },
    swatch: { borderRadius: 3, height: 10, width: 10 },
    legendText: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 12 },
  });
