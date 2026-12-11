import React, { useState } from 'react'
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { useRouter } from 'expo-router'
import Svg, { Path } from 'react-native-svg'
import { useGetWeightProgressQuery } from '@/store/tracking/trackingApi'
import { toNumber } from '@/store/utils/nutritionEstimate'
import Card from '@/components/ui/Card'
import PressableScale from '@/components/ui/PressableScale'
import LogWeightSheet from '@/components/LogWeightSheet'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatWeight } from '@/store/utils/units'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const SPARK_HEIGHT = 28
const DAY = 24 * 60 * 60 * 1000

/** Latest weight, a small trend line, and the change over the last week. */
const WeightTile = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const { data } = useGetWeightProgressQuery()
  const [width, setWidth] = useState(0)
  const [logging, setLogging] = useState(false)
  const unit = useWeightUnit()

  const history = [...(data?.history ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  const points = history.slice(-10).map((entry) => toNumber(entry.weight_kg))
  const current = toNumber(data?.current_weight) || points[points.length - 1] || 0

  const latest = history[history.length - 1]
  const weekAgo = latest ? [...history].reverse().find((entry) => Date.parse(latest.date) - Date.parse(entry.date) >= 7 * DAY) : undefined
  const change = latest && weekAgo ? toNumber(latest.weight_kg) - toNumber(weekAgo.weight_kg) : null

  let path = ''
  if (points.length > 1 && width > 0) {
    const min = Math.min(...points)
    const span = Math.max(Math.max(...points) - min, 0.5)
    path = points
      .map((value, index) => {
        const x = 2 + (index / (points.length - 1)) * (width - 4)
        const y = 3 + (1 - (value - min) / span) * (SPARK_HEIGHT - 6)
        return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
      })
      .join(' ')
  }

  const changeText =
    change === null ? 'Log weekly to see a trend' : Math.abs(change) < 0.05 ? 'No change this week' : `${formatWeight(change, unit, { signed: true })} vs last week`

  return (
    // The tile isn't a button itself: its summary opens progress and "Log weight"
    // is a separate button beside it (a button inside a button breaks on web
    // and for screen readers).
    <Card style={styles.card}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Weight ${current ? formatWeight(current, unit) : 'not logged'}. ${changeText}. Open progress`}
        onPress={() => router.push('/pages/Insights')}
        scaleTo={0.98}
      >
      <Text style={styles.title}>Weight</Text>
      <Text style={styles.big}>{current ? formatWeight(current, unit, { withUnit: false }) : '–'}</Text>
      <Text style={styles.unit}>{unit}</Text>
      <View style={styles.spark} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
        {path ? (
          <Svg width={width} height={SPARK_HEIGHT}>
            <Path d={path} stroke={colors.success} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        ) : null}
      </View>
      <Text style={[styles.change, change !== null && styles.changeActive]} numberOfLines={2}>
        {changeText}
      </Text>
      </PressableScale>
      <PressableScale accessibilityRole="button" accessibilityLabel="Log today's weight" onPress={() => setLogging(true)} style={styles.logButton}>
        <Text style={styles.logText}>Log weight</Text>
      </PressableScale>
      <LogWeightSheet visible={logging} onClose={() => setLogging(false)} />
    </Card>
  )
}

export default WeightTile

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      flex: 1,
      padding: spacing.xl,
    },
    title: {
      color: colors.onSurface,
      fontFamily: fonts.medium,
      fontSize: 18,
      lineHeight: 24,
    },
    big: {
      color: colors.onSurface,
      fontFamily: fonts.displayHeavy,
      fontSize: 40,
      fontVariant: ['tabular-nums'],
      letterSpacing: -1,
      lineHeight: 48,
      marginTop: spacing.md,
    },
    unit: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 16,
      lineHeight: 22,
    },
    spark: {
      height: SPARK_HEIGHT,
      marginTop: spacing.sm,
    },
    change: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.medium,
      fontSize: 14,
      lineHeight: 20,
      marginTop: spacing.xs,
    },
    changeActive: {
      color: colors.success,
    },
    logButton: {
      alignItems: 'center',
      backgroundColor: colors.primaryContainer,
      borderRadius: 20,
      justifyContent: 'center',
      marginTop: spacing.md,
      minHeight: 40,
    },
    logText: {
      color: colors.onPrimaryContainer,
      fontFamily: fonts.semibold,
      fontSize: 14,
    },
  })
