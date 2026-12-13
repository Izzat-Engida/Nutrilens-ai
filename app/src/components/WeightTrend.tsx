import React, { useState } from 'react'
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native'
import { LineChart } from 'react-native-gifted-charts'
import type { WeightProgress } from '@/store/types'
import { toNumber } from '@/store/utils/nutritionEstimate'
import { daysAgo, formatShortDate } from '@/store/utils/dates'
import { fromKg, formatWeight } from '@/store/utils/units'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import Button from '@/components/ui/Button'
import LogWeightSheet from '@/components/LogWeightSheet'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

type Point = { value: number; date: string; iso: string }

const CHART_HEIGHT = 140
const Y_AXIS_WIDTH = 32

/** "this week" / "this month" / "this year" for the change line. */
const periodPhrase = (days: number) => (days <= 7 ? 'this week' : days <= 31 ? 'this month' : 'this year')

const axisDate = (iso: string, days: number) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString([], days > 31 ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' })

/**
 * Weight over the chosen period: latest value, change over the period, distance
 * to target, and a line chart with start and end dates. Tap a point for its value.
 */
const WeightTrend = ({ progress, periodDays }: { progress?: WeightProgress; periodDays: number }) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<Point | null>(null)
  const [logging, setLogging] = useState(false)
  const unit = useWeightUnit()

  const history = [...(progress?.history ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  const from = daysAgo(periodDays - 1)
  const inRange = history.filter((entry) => entry.date >= from)
  // Start the line from the last weigh-in before the period, so a short period with one entry still shows a trend.
  const before = [...history].reverse().find((entry) => entry.date < from)
  const visible = before && inRange.length < 2 ? [before, ...inRange] : inRange
  const kgValues = visible.map((entry) => toNumber(entry.weight_kg))
  // Plotted in the user's unit; the maths below stays in kg.
  const data: Point[] = visible.map((entry, index) => ({ value: Math.round(fromKg(kgValues[index], unit) * 10) / 10, date: formatShortDate(entry.date), iso: entry.date }))

  const current = toNumber(progress?.current_weight)
  const target = toNumber(progress?.target_weight)
  const values = data.map((point) => point.value)
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 0
  const pad = Math.max(0.5, (max - min) * 0.25)
  const floor = Math.max(0, Math.floor(min - pad))
  const change = kgValues.length > 1 ? kgValues[kgValues.length - 1] - kgValues[0] : null
  const changeText =
    change === null ? null : Math.abs(change) < 0.05 ? `No change ${periodPhrase(periodDays)}` : `${formatWeight(change, unit, { signed: true })} ${periodPhrase(periodDays)}`
  // Moving towards the target counts as good, whichever direction that is.
  const goodChange = change !== null && target > 0 && Math.abs(kgValues[kgValues.length - 1] - target) < Math.abs(kgValues[0] - target)

  return (
    <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.header}>
        <View>
          <Text style={styles.label}>Weight</Text>
          <Text style={styles.value}>
            {current ? formatWeight(current, unit, { withUnit: false }) : '–'}
            <Text style={styles.unit}> {unit}</Text>
          </Text>
          {changeText && <Text style={[styles.change, goodChange && styles.changeGood]}>{changeText}</Text>}
        </View>
        {target > 0 && current > 0 && (
          <Text style={styles.targetText}>
            {Math.abs(current - target) < 0.1 ? 'At your target' : `${formatWeight(Math.abs(current - target), unit)} to ${formatWeight(target, unit)}`}
          </Text>
        )}
      </View>

      {selected && (
        <Text style={styles.selected}>
          {selected.value.toFixed(1)} {unit} on {selected.date}
        </Text>
      )}

      {data.length > 1 && width > 0 ? (
        <View accessible accessibilityLabel={`Weight chart, ${data.length} weigh-ins from ${data[0].date} to ${data[data.length - 1].date}. ${changeText ?? ''}`}>
          <LineChart
            key={`${periodDays}-${data.length}-${width}`}
            areaChart
            curved
            data={data}
            height={CHART_HEIGHT}
            width={width - 16 - Y_AXIS_WIDTH}
            adjustToWidth
            initialSpacing={4}
            endSpacing={4}
            thickness={3}
            color={colors.primary}
            startFillColor={colors.primary}
            endFillColor={colors.primary}
            startOpacity={0.18}
            endOpacity={0.01}
            hideDataPoints={data.length > 16}
            dataPointsColor={colors.primary}
            noOfSections={3}
            rulesType="dashed"
            rulesColor={colors.outlineVariant}
            yAxisThickness={0}
            xAxisThickness={0}
            yAxisTextStyle={styles.axisLabel}
            yAxisLabelWidth={Y_AXIS_WIDTH}
            yAxisOffset={floor}
            maxValue={Math.ceil(max + pad) - floor}
            onPress={(item: Point) => setSelected(item)}
          />
          <View style={styles.axisRow} importantForAccessibility="no-hide-descendants">
            <Text style={styles.axisLabel}>{axisDate(data[0].iso, periodDays)}</Text>
            <Text style={styles.axisLabel}>{axisDate(data[data.length - 1].iso, periodDays)}</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.empty}>No weigh-ins in this period. Log your weight to see your trend here.</Text>
      )}

      <Button label="Log weight" variant="tonal" onPress={() => setLogging(true)} style={styles.logButton} />
      <LogWeightSheet visible={logging} onClose={() => setLogging(false)} />
    </View>
  )
}

export default WeightTrend

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  header: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  label: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  value: {
    color: colors.onSurface,
    fontFamily: fonts.displayBold,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    lineHeight: 32,
  },
  unit: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  change: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  changeGood: {
    color: colors.success,
  },
  targetText: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
    fontSize: 13,
    marginBottom: 4,
  },
  selected: {
    color: colors.onSurface,
    fontFamily: fonts.medium,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingLeft: Y_AXIS_WIDTH,
  },
  axisLabel: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  logButton: {
    marginTop: spacing.lg,
  },
  empty: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
})
