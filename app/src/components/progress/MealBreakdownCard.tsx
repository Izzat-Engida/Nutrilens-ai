import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { Meal } from '@/store/types'
import { firstFoodName, mealCalories } from '@/store/utils/meals'
import { toNumber } from '@/store/utils/nutritionEstimate'
import { mealTypeMeta } from '@/components/mealTypeMeta'
import Card from '@/components/ui/Card'
import type { MealType } from '@/types/scan'
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

/** Where the calories come from: total per meal type over the period, as bars. */
export const MealBreakdownCard = ({ meals }: { meals: Meal[] }) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)

  const totals = ORDER.map((type) => ({
    type,
    kcal: meals.filter((meal) => meal.meal_type === type).reduce((sum, meal) => sum + mealCalories(meal), 0),
  }))
  const total = totals.reduce((sum, row) => sum + row.kcal, 0)
  const max = Math.max(...totals.map((row) => row.kcal), 1)

  return (
    <Card>
      <Text style={styles.title} accessibilityRole="header">
        Calories by meal
      </Text>
      {total === 0 ? (
        <Text style={styles.empty}>Nothing logged in this period yet.</Text>
      ) : (
        <View style={styles.rows}>
          {totals.map(({ type, kcal }) => {
            const meta = mealTypeMeta[type]
            const Icon = meta.icon
            const share = Math.round((kcal / total) * 100)
            return (
              <View key={type} style={styles.row} accessible accessibilityLabel={`${meta.label}: ${Math.round(kcal)} calories, ${share} percent`}>
                <View style={[styles.icon, { backgroundColor: colors[type] }]}>
                  <Icon size={16} color={colors.onMealAccent} />
                </View>
                <View style={styles.barArea}>
                  <View style={styles.rowTop}>
                    <Text style={styles.label}>{meta.label}</Text>
                    <Text style={styles.value}>
                      {Math.round(kcal).toLocaleString()} kcal <Text style={styles.share}>· {share}%</Text>
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(kcal / max) * 100}%`, backgroundColor: colors[type] }]} />
                  </View>
                </View>
              </View>
            )
          })}
        </View>
      )}
    </Card>
  )
}

/** The foods logged most often in the period, with how many times and their calories. */
export const TopFoodsCard = ({ meals }: { meals: Meal[] }) => {
  const styles = useThemedStyles(createStyles)

  const counts = new Map<string, { name: string; times: number; kcal: number }>()
  for (const meal of meals) {
    for (const item of meal.items) {
      const name = item.food_name?.trim() || firstFoodName(meal)
      const key = name.toLowerCase()
      const entry = counts.get(key) ?? { name, times: 0, kcal: 0 }
      entry.times += 1
      entry.kcal += toNumber(item.calories)
      counts.set(key, entry)
    }
  }
  const top = [...counts.values()].sort((a, b) => b.times - a.times || b.kcal - a.kcal).slice(0, 5)

  return (
    <Card>
      <Text style={styles.title} accessibilityRole="header">
        Most logged foods
      </Text>
      {top.length === 0 ? (
        <Text style={styles.empty}>Your go-to foods will show up here once you log a few meals.</Text>
      ) : (
        <View style={styles.list}>
          {top.map((food, index) => (
            <View key={food.name} style={[styles.foodRow, index > 0 && styles.divider]} accessible accessibilityLabel={`${index + 1}. ${food.name}, logged ${food.times} times`}>
              <Text style={styles.rank}>{index + 1}</Text>
              <Text style={styles.foodName} numberOfLines={1}>
                {food.name}
              </Text>
              <Text style={styles.times}>{food.times}×</Text>
              <Text style={styles.foodKcal}>{Math.round(food.kcal / food.times)} kcal</Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  )
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    title: {
      color: colors.onSurface,
      fontFamily: fonts.display,
      fontSize: 18,
      lineHeight: 24,
    },
    empty: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 20,
      marginTop: spacing.md,
    },
    rows: {
      gap: spacing.lg,
      marginTop: spacing.lg,
    },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.md,
    },
    icon: {
      alignItems: 'center',
      borderRadius: 16,
      height: 32,
      justifyContent: 'center',
      width: 32,
    },
    barArea: {
      flex: 1,
      gap: 6,
      minWidth: 0,
    },
    rowTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    label: {
      color: colors.onSurface,
      fontFamily: fonts.medium,
      fontSize: 14,
    },
    value: {
      color: colors.onSurface,
      fontFamily: fonts.semibold,
      fontSize: 14,
      fontVariant: ['tabular-nums'],
    },
    share: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
    },
    track: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: radius.full,
      height: 8,
      overflow: 'hidden',
    },
    fill: {
      borderRadius: radius.full,
      height: 8,
    },
    list: {
      marginTop: spacing.sm,
    },
    foodRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.md,
      minHeight: 48,
    },
    divider: {
      borderTopColor: colors.outlineVariant,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    rank: {
      color: colors.primary,
      fontFamily: fonts.displayBold,
      fontSize: 16,
      textAlign: 'center',
      width: 20,
    },
    foodName: {
      color: colors.onSurface,
      flex: 1,
      fontFamily: fonts.medium,
      fontSize: 15,
      minWidth: 0,
    },
    times: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.medium,
      fontSize: 14,
      fontVariant: ['tabular-nums'],
    },
    foodKcal: {
      color: colors.onSurface,
      fontFamily: fonts.semibold,
      fontSize: 14,
      fontVariant: ['tabular-nums'],
      minWidth: 64,
      textAlign: 'right',
    },
  })
