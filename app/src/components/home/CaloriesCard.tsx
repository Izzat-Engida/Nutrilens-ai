import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi'
import { toNumber } from '@/store/utils/nutritionEstimate'
import Card from '@/components/ui/Card'
import ProgressRing from '@/components/ui/ProgressRing'
import { fonts, spacing, type, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const formatNumber = (value: number) => Math.round(value).toLocaleString()

/** Today's calorie budget: what's left leads; the ring fills in on load. */
const CaloriesCard = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const { data, isError } = useGetDailyNutritionQuery()
  const consumed = toNumber(data?.calories_consumed)
  const goal = toNumber(data?.calorie_goal)
  const left = goal - consumed
  const over = left < 0
  const percent = goal > 0 ? Math.round((consumed / goal) * 100) : 0

  return (
    <Card>
      <Text style={styles.title} accessibilityRole="header">
        Calories
      </Text>
      <View style={styles.row}>
        <View
          style={styles.numbers}
          accessible
          accessibilityLabel={over ? `${formatNumber(-left)} calories over today's goal` : `${formatNumber(left)} calories left today`}
        >
          <Text style={styles.big}>{data ? formatNumber(Math.abs(left)) : '–'}</Text>
          <Text style={styles.unit}>{over ? 'kcal over' : 'kcal left'}</Text>
          <Text style={styles.detail}>
            {isError ? "Couldn't load today. Pull to retry." : `${formatNumber(consumed)} of ${formatNumber(goal)} eaten`}
          </Text>
        </View>
        <ProgressRing
          size={104}
          stroke={12}
          progress={goal > 0 ? consumed / goal : 0}
          color={over ? colors.warning : colors.primary}
          trackColor={colors.primaryContainer}
          delay={200}
        >
          <Text style={styles.percent}>{data ? `${percent}%` : ''}</Text>
        </ProgressRing>
      </View>
    </Card>
  )
}

export default CaloriesCard

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    title: {
      color: colors.onSurface,
      fontFamily: fonts.medium,
      fontSize: 18,
      lineHeight: 24,
    },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.lg,
      justifyContent: 'space-between',
      marginTop: spacing.md,
    },
    numbers: {
      flex: 1,
      minWidth: 0,
    },
    big: {
      ...type.number,
      color: colors.onSurface,
      letterSpacing: -1,
    },
    unit: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 16,
      lineHeight: 22,
    },
    detail: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 20,
      marginTop: spacing.xs,
    },
    percent: {
      color: colors.onSurface,
      fontFamily: fonts.displayBold,
      fontSize: 20,
    },
  })
