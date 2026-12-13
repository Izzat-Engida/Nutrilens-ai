import React, { useState } from 'react'
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { BarChart } from 'react-native-gifted-charts'
import { useReducedMotion } from 'react-native-reanimated'
import type { DailyNutrition } from '@/store/types'
import { toNumber } from '@/store/utils/nutritionEstimate'
import Card from '@/components/ui/Card'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const CHART_HEIGHT = 160

const dayLabel = (iso: string, index: number, count: number) => {
  const date = new Date(`${iso}T12:00:00`)
  if (count <= 7) return WEEKDAY[date.getDay()]
  // On 30 days, label every fifth day so labels don't collide.
  return index % 5 === 0 || index === count - 1 ? String(date.getDate()) : ''
}

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

const MONTH_LETTER = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

/** Longer than this many days, the chart shows one bar per month instead of one per day. */
const MONTHLY_AFTER_DAYS = 62

type Bar = { key: string; value: number; label: string; detail: string }

/** One bar per day. */
const dailyBars = (days: DailyNutrition[]): Bar[] =>
  days.map((day, index) => ({
    key: day.date,
    value: toNumber(day.calories_consumed),
    label: dayLabel(day.date, index, days.length),
    detail: longDate(day.date),
  }))

/** One bar per calendar month: the average over the days that month that have something logged. */
const monthlyBars = (days: DailyNutrition[]): Bar[] => {
  const months = new Map<string, { sum: number; logged: number; date: Date }>()
  days.forEach((day) => {
    const date = new Date(`${day.date}T12:00:00`)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    const entry = months.get(key) ?? { sum: 0, logged: 0, date }
    const kcal = toNumber(day.calories_consumed)
    if (kcal > 0) {
      entry.sum += kcal
      entry.logged += 1
    }
    months.set(key, entry)
  })
  return [...months.entries()].map(([key, { sum, logged, date }]) => ({
    key,
    value: logged ? sum / logged : 0,
    label: MONTH_LETTER[date.getMonth()],
    detail: `${date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}, daily average`,
  }))
}

/** Calories eaten per day against the goal (dashed line). Over-goal days use the warning colour. Tap a bar for its numbers. */
const CaloriesChartCard = ({ days }: { days: DailyNutrition[] }) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const reduceMotion = useReducedMotion()
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)

  const goal = toNumber(days[days.length - 1]?.calorie_goal)
  const monthly = days.length > MONTHLY_AFTER_DAYS
  const bars = monthly ? monthlyBars(days) : dailyBars(days)
  const values = bars.map((bar) => bar.value)
  const maxValue = Math.max(goal * 1.25, ...values.map((v) => v * 1.1), 500)
  const count = Math.max(bars.length, 1)
  const slot = width / count
  const barWidth = Math.max(4, Math.min(28, slot * (count <= 12 ? 0.55 : 0.6)))
  const gap = Math.max(2, slot - barWidth)

  const data = bars.map((bar, index) => {
    const over = goal > 0 && bar.value > goal * 1.1
    return {
      value: bar.value,
      label: bar.label,
      frontColor: selected === index ? colors.onSurface : over ? colors.warning : colors.primary,
    }
  })

  const focus = selected !== null ? bars[selected] : undefined
  const summary = focus
    ? `${focus.detail} · ${Math.round(focus.value).toLocaleString()} kcal`
    : monthly
      ? `Daily average per month · goal ${Math.round(goal).toLocaleString()} kcal`
      : `Goal ${Math.round(goal).toLocaleString()} kcal a day`

  return (
    <Card>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Calories
        </Text>
        <Text style={styles.summary} numberOfLines={1}>
          {summary}
        </Text>
      </View>

      <View
        style={styles.chart}
        onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityLabel={monthly ? `Average daily calories for each of the last ${bars.length} months.` : `Calories per day over ${days.length} days. ${values.filter((v) => goal > 0 && v > goal * 1.1).length} days over goal.`}
      >
        {width > 0 && bars.length > 0 && (
          <BarChart
            key={`${bars.length}-${monthly}-${width}`}
            data={data}
            width={width}
            height={CHART_HEIGHT}
            barWidth={barWidth}
            spacing={gap}
            initialSpacing={gap / 2}
            endSpacing={0}
            barBorderTopLeftRadius={Math.min(8, barWidth / 2)}
            barBorderTopRightRadius={Math.min(8, barWidth / 2)}
            maxValue={maxValue}
            noOfSections={3}
            hideYAxisText
            yAxisLabelWidth={0}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor={colors.outlineVariant}
            rulesColor={colors.outlineVariant}
            rulesType="dashed"
            xAxisLabelTextStyle={styles.axisLabel}
            showReferenceLine1={goal > 0}
            referenceLine1Position={goal}
            referenceLine1Config={{ color: colors.onSurfaceVariant, dashWidth: 4, dashGap: 4, thickness: 1.5 }}
            isAnimated={!reduceMotion}
            animationDuration={700}
            disableScroll
            onPress={(_item: unknown, index: number) => setSelected((current) => (current === index ? null : index))}
          />
        )}
      </View>

      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        <View style={[styles.swatch, { backgroundColor: colors.primary }]} />
        <Text style={styles.legendText}>Within goal</Text>
        <View style={[styles.swatch, { backgroundColor: colors.warning }]} />
        <Text style={styles.legendText}>Over by 10%+</Text>
        <View style={styles.dash} />
        <Text style={styles.legendText}>Goal</Text>
      </View>
    </Card>
  )
}

export default CaloriesChartCard

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    header: {
      gap: 2,
    },
    title: {
      color: colors.onSurface,
      fontFamily: fonts.display,
      fontSize: 18,
      lineHeight: 24,
    },
    summary: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.medium,
      fontSize: 14,
      lineHeight: 20,
    },
    chart: {
      marginTop: spacing.lg,
      minHeight: CHART_HEIGHT + 28,
    },
    axisLabel: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.medium,
      fontSize: 11,
    },
    legend: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    swatch: {
      borderRadius: 3,
      height: 10,
      width: 10,
    },
    dash: {
      borderColor: colors.onSurfaceVariant,
      borderStyle: 'dashed',
      borderTopWidth: 1.5,
      width: 14,
    },
    legendText: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 12,
      marginRight: spacing.sm,
    },
  })
