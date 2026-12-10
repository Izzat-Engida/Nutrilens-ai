import React, { useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { MoreVertical } from 'lucide-react-native'
import TodayMeals from '@/components/TodayMeals'
import CaloriesCard from '@/components/home/CaloriesCard'
import LogMealCard from '@/components/home/LogMealCard'
import MacroRingsTile from '@/components/home/MacroRingsTile'
import WeightTile from '@/components/home/WeightTile'
import InsightHeroCard from '@/components/home/InsightHeroCard'
import Reveal from '@/components/ui/Reveal'
import PressableScale from '@/components/ui/PressableScale'
import { useFloatingNavInset } from '@/components/FloatingTabBar'
import { useAppSelector } from '@/store/hooks'
import { useGetMealsQuery } from '@/store/meals/mealsApi'
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi'
import { useGetRecommendationsQuery } from '@/store/recommendations/recommendationsApi'
import { useGetWeightProgressQuery } from '@/store/tracking/trackingApi'
import { greetingForNow, isoDate, userInitials } from '@/store/utils/dates'
import { useLoggingStreak } from '@/hooks/useLoggingStreak'
import { fonts, spacing, type, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const Home = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const navInset = useFloatingNavInset()
  const user = useAppSelector((state) => state.auth.user)
  const meals = useGetMealsQuery({ date: isoDate() })
  const nutrition = useGetDailyNutritionQuery()
  const recommendations = useGetRecommendationsQuery()
  const weight = useGetWeightProgressQuery()
  const streak = useLoggingStreak()
  const [refreshing, setRefreshing] = useState(false)

  const list = recommendations.data ?? []
  const insight = list.find((item) => !item.is_read) ?? list[0]

  const refresh = async () => {
    setRefreshing(true)
    await Promise.allSettled([meals.refetch(), nutrition.refetch(), recommendations.refetch(), weight.refetch()])
    setRefreshing(false)
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: navInset }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[colors.primary]} tintColor={colors.primary} progressBackgroundColor={colors.surface} />
        }
      >
        <Reveal index={0}>
          <View style={styles.topRow}>
            <PressableScale
              accessibilityLabel="Open profile"
              accessibilityRole="button"
              onPress={() => router.push('/pages/Profile')}
              style={styles.profilePill}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{userInitials(user?.first_name, user?.last_name, user?.email)}</Text>
              </View>
              <MoreVertical size={20} color={colors.onSurface} />
            </PressableScale>
          </View>
          <View style={styles.header}>
            <Text style={styles.greeting}>{greetingForNow()}</Text>
            <Text style={styles.name} numberOfLines={1} accessibilityRole="header">
              {user?.first_name || 'there'}
            </Text>
            {streak > 1 && <Text style={styles.streak}>{streak}-day logging streak</Text>}
          </View>
        </Reveal>

        <Reveal index={1}>
          <CaloriesCard />
        </Reveal>

        <Reveal index={2}>
          <LogMealCard />
        </Reveal>

        <Reveal index={3} style={styles.tileRow}>
          <MacroRingsTile />
          <WeightTile />
        </Reveal>

        {insight && (
          <Reveal index={4}>
            <InsightHeroCard title={insight.title} message={insight.message} onPress={() => router.push('/pages/Insights')} />
          </Reveal>
        )}

        <Reveal index={5}>
          {meals.isLoading ? <ActivityIndicator color={colors.primary} style={styles.loading} /> : <TodayMeals meals={meals.data ?? []} />}
        </Reveal>
      </ScrollView>
    </SafeAreaView>
  )
}

export default Home

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: 'transparent',
      flex: 1,
    },
    content: {
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
    },
    topRow: {
      alignItems: 'flex-end',
    },
    profilePill: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: 24,
      borderWidth: 1,
      flexDirection: 'row',
      gap: spacing.xs,
      height: 48,
      paddingLeft: 6,
      paddingRight: spacing.md,
    },
    avatar: {
      alignItems: 'center',
      backgroundColor: colors.primary,
      borderRadius: 18,
      height: 36,
      justifyContent: 'center',
      width: 36,
    },
    avatarText: {
      color: colors.onPrimary,
      fontFamily: fonts.displayBold,
      fontSize: 14,
    },
    header: {
      paddingBottom: spacing.sm,
      paddingHorizontal: spacing.sm,
      paddingTop: spacing.lg,
    },
    greeting: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 16,
      lineHeight: 22,
    },
    name: {
      ...type.headlineLarge,
      color: colors.onSurface,
      letterSpacing: -0.5,
    },
    streak: {
      color: colors.success,
      fontFamily: fonts.medium,
      fontSize: 14,
      marginTop: 2,
    },
    tileRow: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    loading: {
      marginTop: spacing.xxxl,
    },
  })
