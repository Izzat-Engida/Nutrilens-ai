import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ScanLine } from 'lucide-react-native'
import type { Meal } from '@/store/types'
import { firstFoodName, mealCalories } from '@/store/utils/meals'
import { formatClock } from '@/store/utils/dates'
import { metaForMealType } from '@/components/mealTypeMeta'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const MAX_ROWS = 5

const mealTitle = (meal: Meal) => {
  const first = firstFoodName(meal)
  const extra = meal.items.length - 1
  return extra > 0 ? `${first} + ${extra} more` : first
}

const TodayMeals = ({ meals }: { meals: Meal[] }) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const sorted = [...meals].sort((a, b) => b.consumed_at.localeCompare(a.consumed_at)).slice(0, MAX_ROWS)

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Today&apos;s meals
        </Text>
        {meals.length > 0 && (
          <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.push('/pages/Meals')} style={styles.linkHit}>
            <Text style={styles.link}>See all</Text>
          </Pressable>
        )}
      </View>

      {sorted.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Nothing logged yet today</Text>
          <Text style={styles.emptyText}>Snap your next plate and we&apos;ll work out the calories.</Text>
          <Button
            label="Scan a meal"
            icon={<ScanLine size={18} color={colors.onPrimary} />}
            onPress={() => router.push('/pages/Scan')}
            style={styles.emptyButton}
          />
        </Card>
      ) : (
        <Card style={styles.listCard}>
          {sorted.map((meal, index) => {
            const meta = metaForMealType(meal.meal_type)
            const Icon = meta.icon
            return (
              <Pressable
                key={meal.id}
                accessibilityRole="button"
                accessibilityLabel={`${mealTitle(meal)}, ${meta.label}, ${Math.round(mealCalories(meal))} calories. Open meal`}
                onPress={() => router.push({ pathname: '/pages/Meals/[id]', params: { id: String(meal.id) } })}
                style={({ pressed }) => [styles.row, index > 0 && styles.rowDivider, pressed && styles.rowPressed]}
              >
                <View style={styles.icon}>
                  <Icon size={20} color={colors.primary} />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {mealTitle(meal)}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {meta.label} · {formatClock(meal.consumed_at)}
                  </Text>
                </View>
                <Text style={styles.rowKcal}>
                  {Math.round(mealCalories(meal))}
                  <Text style={styles.rowUnit}> kcal</Text>
                </Text>
              </Pressable>
            )
          })}
        </Card>
      )}
    </View>
  )
}

export default TodayMeals

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  section: {
    marginTop: spacing.md,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    color: colors.onSurface,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 28,
  },
  linkHit: {
    justifyContent: 'center',
    minHeight: 44,
  },
  link: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  listCard: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xs,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 64,
  },
  rowPressed: {
    opacity: 0.6,
  },
  rowDivider: {
    borderTopColor: colors.outlineVariant,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowName: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  rowMeta: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  rowKcal: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  rowUnit: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  emptyCard: {
    alignItems: 'flex-start',
  },
  emptyTitle: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  emptyText: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  emptyButton: {
    marginTop: spacing.lg,
  },
})
