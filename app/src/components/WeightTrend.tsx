import React, { useState } from 'react'
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native'
import { LineChart } from 'react-native-gifted-charts'
import type { WeightProgress } from '@/store/types'
import { toNumber } from '@/store/utils/nutritionEstimate'
import { formatShortDate } from '@/store/utils/dates'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

type Point = { value: number; date: string }

/** Weight over time with the latest value leading. Tap a point for its date. */
const WeightTrend = ({ progress }: { progress?: WeightProgress }) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<Point | null>(null)

  const history = [...(progress?.history ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  const data: Point[] = history.map((entry) => ({ value: toNumber(entry.weight_kg), date: formatShortDate(entry.date) }))
  const current = toNumber(progress?.current_weight)
  const target = toNumber(progress?.target_weight)
  const values = data.map((point) => point.value)
  const min = values.length ? Math.min(...values, target || Infinity) : 0
  const max = values.length ? Math.max(...values, target || 0) : 0
  const pad = Math.max(1, (max - min) * 0.2)

  return (
    <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.header}>
        <View>
          <Text style={styles.label}>Weight</Text>
          <Text style={styles.value}>
            {current ? current.toFixed(1) : '–'}
            <Text style={styles.unit}> kg</Text>
          </Text>
        </View>
        {target > 0 && current > 0 && (
          <Text style={styles.targetText}>
            {Math.abs(current - target) < 0.1 ? 'At your target' : `${Math.abs(current - target).toFixed(1)} kg to target`}
          </Text>
        )}
      </View>

      {selected && (
        <Text style={styles.selected}>
          {selected.value.toFixed(1)} kg on {selected.date}
        </Text>
      )}

      {data.length > 1 && width > 0 ? (
        <LineChart
          areaChart
          curved
          data={data}
          height={110}
          width={width - 16}
          adjustToWidth
          initialSpacing={4}
          endSpacing={4}
          thickness={3}
          color={colors.primary}
          startFillColor={colors.primary}
          endFillColor={colors.primary}
          startOpacity={0.15}
          endOpacity={0.01}
          dataPointsColor={colors.primary}
          hideRules
          hideAxesAndRules
          hideYAxisText
          yAxisLabelWidth={0}
          yAxisOffset={Math.max(0, Math.floor(min - pad))}
          maxValue={Math.ceil(max + pad) - Math.max(0, Math.floor(min - pad))}
          onPress={(item: Point) => setSelected(item)}
        />
      ) : (
        <Text style={styles.empty}>Update your weight in Profile now and then to see your trend here.</Text>
      )}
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
  empty: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
})
