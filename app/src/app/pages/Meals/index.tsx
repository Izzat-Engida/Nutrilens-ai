import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import React, { useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Plus, Trash2 } from 'lucide-react-native'
import { mealTypeMeta } from '@/components/mealTypeMeta'
import { useRouter } from 'expo-router'
import { useGetMealsQuery, useDeleteMealMutation } from '@/store/meals/mealsApi'
import { firstFoodName, firstPortion, mealCalories } from '@/store/utils/meals'
import { daysAgo, formatClock, isoDate } from '@/store/utils/dates'
import type { Meal } from '@/store/types'
import type { MealType } from '@/types/scan'
import { radius, fonts, useTheme, useThemedStyles, type ThemeColors } from '@/theme'
import { useFloatingNavInset } from '@/components/FloatingTabBar'
import ConfirmSheet from '@/components/ConfirmSheet'

/** Past days shown at first, and how many more each "Show more" adds. */
const PAGE_DAYS = 7
const MAX_DAYS = 90
/** Days the log screen can add a meal to (today plus the six before). */
const LOGGABLE_DAYS = 7

const dayHeading = (iso: string) => {
  if (iso === daysAgo(1)) return 'Yesterday'
  return new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
}

const mealSummary = (meal: Meal) => {
  const extra = meal.items.length - 1
  return extra > 0 ? `${firstFoodName(meal)} + ${extra} more` : firstFoodName(meal)
}

const Meals = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const navInset = useFloatingNavInset()
  const router = useRouter()
  const { data: meals = [], isLoading } = useGetMealsQuery({ date: isoDate() })
  const [pastDays, setPastDays] = useState(PAGE_DAYS)
  const past = useGetMealsQuery({ from: daysAgo(pastDays), to: daysAgo(1) })
  const [deleteMeal] = useDeleteMealMutation()

  // Newest day first; meals within a day in the order they were eaten.
  const pastByDay = new Map<string, Meal[]>()
  ;[...(past.data ?? [])]
    .sort((a, b) => b.consumed_at.localeCompare(a.consumed_at))
    .forEach((meal) => {
      const day = isoDate(new Date(meal.consumed_at))
      pastByDay.set(day, [...(pastByDay.get(day) ?? []), meal])
    })
  const totalCalories = meals.reduce((sum, meal) => sum + mealCalories(meal), 0)
  const groupOrder: MealType[] = []
  const grouped: Record<string, typeof meals> = {}

  meals.forEach((meal) => {
    if (!grouped[meal.meal_type]) {
      grouped[meal.meal_type] = []
      groupOrder.push(meal.meal_type)
    }
    grouped[meal.meal_type].push(meal)
  })

  const openMeal = (id: number) => router.push({ pathname: '/pages/Meals/[id]', params: { id: String(id) } })

  const [pendingDelete, setPendingDelete] = useState<{ id: number; name: string } | null>(null)
  const confirmDelete = (id: number, name: string) => setPendingDelete({ id, name })

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: navInset }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.dayLabel}>Today</Text>
            <Text style={styles.sheetTitle}>Meals</Text>
          </View>
          <View style={styles.totalBlock}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              {totalCalories.toLocaleString()} <Text style={styles.kcalUnit}>kcal</Text>
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/pages/Meals/log' as any)}>
          <Plus size={18} color={colors.onPrimary} />
          <Text style={styles.addButtonText}>Log a meal</Text>
        </TouchableOpacity>

        {isLoading && <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />}

        {!isLoading && groupOrder.length === 0 && (
          <Text style={styles.empty}>No meals yet. Scan a plate or log one manually.</Text>
        )}

        {groupOrder.map((type) => {
          const sectionMeals = grouped[type]
          const sectionTotal = sectionMeals.reduce((sum, meal) => sum + mealCalories(meal), 0)
          const meta = mealTypeMeta[type]
          const SectionIcon = meta.icon
          const sectionTime = formatClock(sectionMeals[0]?.consumed_at)

          return (
            <View key={type} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionHeaderLeft}>
                  <View style={styles.sectionIconCircle}>
                    <SectionIcon size={20} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.sectionTitle}>{meta.label}</Text>
                    <Text style={styles.sectionTime}>{sectionTime}</Text>
                  </View>
                </View>
                <Text style={styles.sectionTotal}>{sectionTotal} kcal</Text>
              </View>

              {sectionMeals.map((meal) => (
                <TouchableOpacity
                  key={meal.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${firstFoodName(meal)}, ${mealCalories(meal)} calories. Open meal`}
                  onPress={() => openMeal(meal.id)}
                  style={styles.foodCard}
                >
                  <View style={styles.foodCardLeft}>
                    <View style={styles.foodIconCircle}>
                      <SectionIcon size={22} color={colors.primary} />
                    </View>
                    <View>
                      <Text style={styles.foodName}>{firstFoodName(meal)}</Text>
                      <Text style={styles.foodPortion}>{firstPortion(meal)}</Text>
                    </View>
                  </View>
                  <View style={styles.foodCardRight}>
                    <Text style={styles.foodCalories}>
                      {mealCalories(meal)} <Text style={styles.kcalUnit}>kcal</Text>
                    </Text>
                    <TouchableOpacity
                      accessibilityLabel={`Delete ${firstFoodName(meal)}`}
                      accessibilityRole="button"
                      hitSlop={14}
                      onPress={() => confirmDelete(meal.id, firstFoodName(meal))}
                    >
                      <Trash2 size={20} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )
        })}

        <View style={styles.pastHeader}>
          <Text style={styles.pastTitle} accessibilityRole="header">
            Earlier
          </Text>
          <Text style={styles.pastHint}>Last {pastDays} days</Text>
        </View>

        {past.isLoading && <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />}
        {!past.isLoading && pastByDay.size === 0 && <Text style={styles.empty}>Nothing logged in the last {pastDays} days.</Text>}

        {[...pastByDay.entries()].map(([day, dayMeals]) => {
          const dayTotal = dayMeals.reduce((sum, meal) => sum + mealCalories(meal), 0)
          return (
            <View key={day} style={styles.pastDay}>
              <View style={styles.pastDayHeader}>
                <Text style={styles.pastDayTitle}>{dayHeading(day)}</Text>
                <View style={styles.pastDayRight}>
                  <Text style={styles.pastDayTotal}>
                    {dayTotal.toLocaleString()} <Text style={styles.kcalUnit}>kcal</Text>
                  </Text>
                  {day >= daysAgo(LOGGABLE_DAYS - 1) && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`Add a meal to ${dayHeading(day)}`}
                      hitSlop={12}
                      onPress={() => router.push({ pathname: '/pages/Meals/log', params: { date: day } })}
                    >
                      <Text style={styles.pastAdd}>Add</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
              <View style={styles.pastCard}>
                {[...dayMeals].reverse().map((meal, index) => {
                  const meta = mealTypeMeta[meal.meal_type as MealType] ?? mealTypeMeta.snack
                  const Icon = meta.icon
                  return (
                    <TouchableOpacity
                      key={meal.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${mealSummary(meal)}, ${meta.label}, ${mealCalories(meal)} calories. Open meal`}
                      onPress={() => openMeal(meal.id)}
                      style={[styles.pastRow, index > 0 && styles.pastRowDivider]}
                    >
                      <View style={styles.pastIcon}>
                        <Icon size={18} color={colors.primary} />
                      </View>
                      <View style={styles.pastText}>
                        <Text style={styles.pastName} numberOfLines={1}>
                          {mealSummary(meal)}
                        </Text>
                        <Text style={styles.pastMeta}>
                          {meta.label} · {formatClock(meal.consumed_at)}
                        </Text>
                      </View>
                      <Text style={styles.pastKcal}>{mealCalories(meal)}</Text>
                      <TouchableOpacity
                        accessibilityLabel={`Delete ${firstFoodName(meal)} from ${dayHeading(day)}`}
                        accessibilityRole="button"
                        hitSlop={12}
                        onPress={() => confirmDelete(meal.id, firstFoodName(meal))}
                      >
                        <Trash2 size={18} color={colors.onSurfaceVariant} />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          )
        })}

        {pastDays < MAX_DAYS && !past.isLoading && (
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.moreButton}
            onPress={() => setPastDays((days) => Math.min(MAX_DAYS, days + PAGE_DAYS))}
          >
            <Text style={styles.moreText}>{past.isFetching ? 'Loading…' : `Show ${PAGE_DAYS} more days`}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      <ConfirmSheet
        visible={pendingDelete !== null}
        title="Delete meal?"
        message={pendingDelete ? `Remove ${pendingDelete.name} from your log?` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (pendingDelete) void deleteMeal(pendingDelete.id)
          setPendingDelete(null)
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </SafeAreaView>
  )
}

export default Meals

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  dayLabel: {
    color: colors.onSurfaceVariant,
    fontSize: 14,
    fontFamily: fonts.semibold,
    marginBottom: 4,
  },
  sheetTitle: {
    color: colors.onSurface,
    fontSize: 28,
    fontFamily: fonts.displayBold,
  },
  totalBlock: {
    alignItems: 'flex-end',
  },
  totalLabel: {
    color: colors.primary,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginBottom: 2,
  },
  totalValue: {
    color: colors.onSurface,
    fontSize: 22,
    fontFamily: fonts.displayBold,
  },
  kcalUnit: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: colors.onSurfaceVariant,
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    marginBottom: 24,
  },
  addButtonText: {
    color: colors.onPrimary,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  empty: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 14,
    marginBottom: 24,
  },
  pastHeader: {
    alignItems: 'baseline',
    borderTopColor: colors.outlineVariant,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingTop: 20,
  },
  pastTitle: {
    color: colors.onSurface,
    fontFamily: fonts.display,
    fontSize: 20,
  },
  pastHint: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  pastDay: {
    marginBottom: 20,
  },
  pastDayHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  pastDayTitle: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  pastDayRight: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 16,
  },
  pastAdd: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  pastDayTotal: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  pastCard: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  pastRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 60,
  },
  pastRowDivider: {
    borderTopColor: colors.outlineVariant,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pastIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  pastText: {
    flex: 1,
    minWidth: 0,
  },
  pastName: {
    color: colors.onSurface,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  pastMeta: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  pastKcal: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  moreButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  moreText: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    color: colors.onSurface,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  sectionTime: {
    color: colors.onSurfaceVariant,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginTop: 2,
  },
  sectionTotal: {
    color: colors.onSurface,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  foodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  foodCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  foodCardRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  foodIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodName: {
    color: colors.onSurface,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  foodPortion: {
    color: colors.onSurfaceVariant,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginTop: 2,
  },
  foodCalories: {
    color: colors.onSurface,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
})
