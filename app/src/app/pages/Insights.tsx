import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw } from 'lucide-react-native';
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi';
import { useGetWeightProgressQuery } from '@/store/tracking/trackingApi';
import {
  useGenerateRecommendationsMutation,
  useGetRecommendationsQuery,
  useMarkRecommendationReadMutation,
} from '@/store/recommendations/recommendationsApi';
import { toNumber } from '@/store/utils/nutritionEstimate';
import { describeApiError } from '@/store/utils/errors';
import { useLoggingStreak } from '@/hooks/useLoggingStreak';
import WeightTrend from '@/components/WeightTrend';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Snackbar from '@/components/Snackbar';
import { colors, fonts, radius, spacing } from '@/theme';

const humanize = (value: string) => {
  const clean = value.replace(/[_-]+/g, ' ').trim();
  return clean ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : '';
};

const Stat = ({ value, label }: { value: string; label: string }) => (
  <View style={styles.stat}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

export default function Insights() {
  const recommendations = useGetRecommendationsQuery();
  const progress = useGetWeightProgressQuery();
  const today = useGetDailyNutritionQuery();
  const streak = useLoggingStreak();
  const [generate, { isLoading: generating }] = useGenerateRecommendationsMutation();
  const [markRead] = useMarkRecommendationReadMutation();
  const [refreshing, setRefreshing] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);
  const dismissSnack = useCallback(() => setSnack(null), []);

  const tips = recommendations.data ?? [];
  const consumed = toNumber(today.data?.calories_consumed);
  const goal = toNumber(today.data?.calorie_goal);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([recommendations.refetch(), progress.refetch(), today.refetch()]);
    setRefreshing(false);
  };

  const getNewTips = async () => {
    try {
      await generate().unwrap();
    } catch (error) {
      setSnack(describeApiError(error, "Couldn't get new tips. Try again in a moment."));
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[colors.primary]} />}
      >
        <Text style={styles.title}>Insights</Text>
        <Text style={styles.subtitle}>How you're doing, and tips based on what you've logged.</Text>

        <Card style={styles.card}>
          <View style={styles.statRow}>
            <Stat value={`${Math.round(consumed).toLocaleString()} / ${Math.round(goal).toLocaleString()}`} label="kcal today" />
            <Stat value={`${streak} ${streak === 1 ? 'day' : 'days'}`} label="logging streak" />
          </View>
          <View style={styles.divider} />
          <WeightTrend progress={progress.data} />
        </Card>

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

        {recommendations.isLoading && <ActivityIndicator color={colors.primary} style={styles.loading} />}

        {!recommendations.isLoading && tips.length === 0 && (
          <Card style={styles.card}>
            <Text style={styles.emptyTitle}>No tips yet</Text>
            <Text style={styles.emptyText}>
              We'll look at your meals, weight and remaining macros and suggest what to eat next. Works best after a day or two of logging.
            </Text>
            <Button label="Get tips" loading={generating} loadingLabel="Thinking…" onPress={() => void getNewTips()} style={styles.emptyButton} />
          </Card>
        )}

        {tips.map((tip) => (
          <Pressable
            key={tip.id}
            accessibilityHint={tip.is_read ? undefined : 'Marks this tip as read'}
            accessibilityRole="button"
            onPress={() => !tip.is_read && void markRead({ id: tip.id, is_read: true })}
            style={({ pressed }) => [styles.tip, pressed && styles.tipPressed]}
          >
            <View style={styles.tipMetaRow}>
              {!tip.is_read && <View style={styles.unreadDot} accessibilityLabel="New" />}
              <Text style={styles.tipMeta}>
                {humanize(tip.type)}
                {tip.priority === 'high' ? ' · Important' : ''}
              </Text>
            </View>
            <Text style={[styles.tipTitle, tip.is_read && styles.readText]}>{tip.title}</Text>
            <Text style={styles.tipMessage}>{tip.message}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Snackbar message={snack} tone="error" onDismiss={dismissSnack} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  title: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 28, lineHeight: 36 },
  subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, marginBottom: spacing.xl, marginTop: spacing.xs },
  card: { marginBottom: spacing.md },
  statRow: { flexDirection: 'row', gap: spacing.lg },
  stat: { flex: 1 },
  statValue: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 20, fontVariant: ['tabular-nums'], lineHeight: 28 },
  statLabel: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13 },
  divider: { backgroundColor: colors.outlineVariant, height: StyleSheet.hairlineWidth, marginVertical: spacing.lg },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm, marginTop: spacing.xxl, minHeight: 48 },
  sectionTitle: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 20, lineHeight: 28 },
  loading: { marginTop: spacing.xl },
  emptyTitle: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16 },
  emptyText: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
  emptyButton: { alignSelf: 'flex-start', marginTop: spacing.lg },
  tip: { backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: spacing.md, padding: spacing.lg },
  tipPressed: { backgroundColor: colors.surfaceVariant },
  tipMetaRow: { alignItems: 'center', flexDirection: 'row', gap: 6, marginBottom: spacing.xs },
  unreadDot: { backgroundColor: colors.primary, borderRadius: 4, height: 8, width: 8 },
  tipMeta: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 12 },
  tipTitle: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  readText: { color: colors.onSurfaceVariant },
  tipMessage: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
});
