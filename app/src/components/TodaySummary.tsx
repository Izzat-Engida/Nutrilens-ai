import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { AnimatedCircularProgress } from 'react-native-circular-progress'
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi'
import { toNumber } from '@/store/utils/nutritionEstimate'
import Card from '@/components/ui/Card'
import { colors, fonts, radius, spacing } from '@/theme'

const formatNumber = (value: number) => Math.round(value).toLocaleString()

const MacroBar = ({ label, consumed, goal }: { label: string; consumed: number; goal: number }) => {
  const progress = goal > 0 ? Math.min(consumed / goal, 1) : 0
  return (
    <View style={styles.macro} accessible accessibilityLabel={`${label}: ${Math.round(consumed)} of ${Math.round(goal)} grams`}>
      <Text style={styles.macroLabel}>{label}</Text>
      <Text style={styles.macroValue}>
        {Math.round(consumed)}
        <Text style={styles.macroGoal}> / {Math.round(goal)} g</Text>
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
    </View>
  )
}

/** Today's calorie budget: what's left leads, eaten and macros support it. */
const TodaySummary = () => {
  const { data, isError } = useGetDailyNutritionQuery()
  const consumed = toNumber(data?.calories_consumed)
  const goal = toNumber(data?.calorie_goal)
  const left = goal - consumed
  const over = left < 0
  const fill = goal > 0 ? Math.min((consumed / goal) * 100, 100) : 0

  return (
    <Card style={styles.card}>
      <View style={styles.ringRow}>
        <AnimatedCircularProgress
          size={168}
          width={14}
          fill={fill}
          tintColor={over ? colors.warning : colors.primary}
          backgroundColor={colors.surfaceVariant}
          rotation={0}
          lineCap="round"
        >
          {() => (
            <View style={styles.ringCenter} accessible accessibilityLabel={over ? `${formatNumber(-left)} calories over today's goal` : `${formatNumber(left)} calories left today`}>
              <Text style={styles.leftNumber}>{data ? formatNumber(Math.abs(left)) : '–'}</Text>
              <Text style={styles.leftLabel}>{over ? 'kcal over' : 'kcal left'}</Text>
            </View>
          )}
        </AnimatedCircularProgress>
      </View>

      <Text style={styles.eatenLine}>
        {isError
          ? "Couldn't load today's totals. Pull down to try again."
          : `Eaten ${formatNumber(consumed)} of ${formatNumber(goal)} kcal`}
      </Text>

      <View style={styles.macroRow}>
        <MacroBar label="Protein" consumed={toNumber(data?.protein_consumed)} goal={toNumber(data?.protein_goal)} />
        <MacroBar label="Carbs" consumed={toNumber(data?.carbs_consumed)} goal={toNumber(data?.carbs_goal)} />
        <MacroBar label="Fat" consumed={toNumber(data?.fat_consumed)} goal={toNumber(data?.fat_goal)} />
      </View>
    </Card>
  )
}

export default TodaySummary

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.xl,
    padding: spacing.xl,
  },
  ringRow: {
    alignItems: 'center',
  },
  ringCenter: {
    alignItems: 'center',
  },
  leftNumber: {
    color: colors.onSurface,
    fontFamily: fonts.bold,
    fontSize: 36,
    fontVariant: ['tabular-nums'],
    lineHeight: 44,
  },
  leftLabel: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  eatenLine: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 14,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  macroRow: {
    borderTopColor: colors.outlineVariant,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
  },
  macro: {
    flex: 1,
    minWidth: 0,
  },
  macroLabel: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  macroValue: {
    color: colors.onSurface,
    fontFamily: fonts.semibold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  macroGoal: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  track: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.full,
    height: 6,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  fill: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    height: 6,
  },
})
