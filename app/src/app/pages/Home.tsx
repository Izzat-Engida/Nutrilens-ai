import React, { useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { ChevronRight, Sparkles } from 'lucide-react-native'
import TodaySummary from '@/components/TodaySummary'
import TodayMeals from '@/components/TodayMeals'
import Card from '@/components/ui/Card'
import { useAppSelector } from '@/store/hooks'
import { useGetMealsQuery } from '@/store/meals/mealsApi'
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi'
import { useGetRecommendationsQuery } from '@/store/recommendations/recommendationsApi'
import { greetingForNow, isoDate, userInitials } from '@/store/utils/dates'
import { useLoggingStreak } from '@/hooks/useLoggingStreak'
import { colors, fonts, spacing } from '@/theme'

const Home = () => {
  const router = useRouter()
  const user = useAppSelector((state) => state.auth.user)
  const meals = useGetMealsQuery({ date: isoDate() })
  const nutrition = useGetDailyNutritionQuery()
  const recommendations = useGetRecommendationsQuery()
  const streak = useLoggingStreak()
  const [refreshing, setRefreshing] = useState(false)

  const list = recommendations.data ?? []
  const insight = list.find((item) => !item.is_read) ?? list[0]

  const refresh = async () => {
    setRefreshing(true)
    await Promise.allSettled([meals.refetch(), nutrition.refetch(), recommendations.refetch()])
    setRefreshing(false)
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[colors.primary]} />}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>{greetingForNow()},</Text>
            <Text style={styles.name} numberOfLines={1}>
              {user?.first_name || 'there'}
            </Text>
            {streak > 1 && <Text style={styles.streak}>{streak}-day logging streak</Text>}
          </View>
          <Pressable
            accessibilityLabel="Open profile"
            accessibilityRole="button"
            onPress={() => router.push('/pages/Profile')}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{userInitials(user?.first_name, user?.last_name, user?.email)}</Text>
          </Pressable>
        </View>

        <TodaySummary />

        {meals.isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <TodayMeals meals={meals.data ?? []} />
        )}

        {insight && (
          <Card onPress={() => router.push('/pages/Insights')} accessibilityLabel={`Tip: ${insight.title}. Open insights`} style={styles.tip}>
            <View style={styles.tipRow}>
              <View style={styles.tipIcon}>
                <Sparkles size={20} color={colors.primary} />
              </View>
              <View style={styles.tipText}>
                <Text style={styles.tipTitle} numberOfLines={1}>
                  {insight.title}
                </Text>
                <Text style={styles.tipMessage} numberOfLines={2}>
                  {insight.message}
                </Text>
              </View>
              <ChevronRight size={20} color={colors.onSurfaceVariant} />
            </View>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

export default Home

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  greeting: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  name: {
    color: colors.onSurface,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 36,
  },
  streak: {
    color: colors.success,
    fontFamily: fonts.medium,
    fontSize: 13,
    marginTop: 2,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.inverseSurface,
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  avatarText: {
    color: colors.inverseOnSurface,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  loading: {
    marginTop: spacing.xxxl,
  },
  tip: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xxl,
  },
  tipRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  tipIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  tipText: {
    flex: 1,
    minWidth: 0,
  },
  tipTitle: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  tipMessage: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },
})
