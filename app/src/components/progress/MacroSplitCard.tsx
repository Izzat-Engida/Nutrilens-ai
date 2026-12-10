import React, { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import type { DailyNutrition } from '@/store/types'
import { toNumber } from '@/store/utils/nutritionEstimate'
import Card from '@/components/ui/Card'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)
const SIZE = 132
const STROKE = 18
const R = (SIZE - STROKE) / 2
const LENGTH = 2 * Math.PI * R
const GAP = 4 // px of track between segments

/** One donut segment. `start`/`share` are fractions of the full circle; `grow` animates 0 -> 1. */
const Segment = ({ color, start, share, grow }: { color: string; start: number; share: number; grow: SharedValue<number> }) => {
  const animatedProps = useAnimatedProps(() => {
    const visible = Math.max(0, share * LENGTH * grow.get() - GAP)
    return { strokeDasharray: [visible, LENGTH], strokeDashoffset: -start * LENGTH * grow.get() }
  })
  return <AnimatedCircle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={color} strokeWidth={STROKE} fill="none" strokeLinecap="butt" animatedProps={animatedProps} />
}

/** Average macro split (share of calories) over the period, against each macro's daily goal. */
const MacroSplitCard = ({ days }: { days: DailyNutrition[] }) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const reduceMotion = useReducedMotion()
  const grow = useSharedValue(reduceMotion ? 1 : 0)

  const logged = days.filter((day) => toNumber(day.calories_consumed) > 0)
  const avg = (pick: (d: DailyNutrition) => number | string) => (logged.length ? logged.reduce((sum, d) => sum + toNumber(pick(d)), 0) / logged.length : 0)
  const last = days[days.length - 1]

  const macros = [
    { name: 'Protein', grams: avg((d) => d.protein_consumed), goal: toNumber(last?.protein_goal), kcalPerGram: 4, color: colors.protein, text: colors.proteinText },
    { name: 'Carbs', grams: avg((d) => d.carbs_consumed), goal: toNumber(last?.carbs_goal), kcalPerGram: 4, color: colors.carbs, text: colors.carbsText },
    { name: 'Fat', grams: avg((d) => d.fat_consumed), goal: toNumber(last?.fat_goal), kcalPerGram: 9, color: colors.fat, text: colors.fatText },
  ]
  const kcal = macros.map((m) => m.grams * m.kcalPerGram)
  const total = kcal.reduce((a, b) => a + b, 0)
  const shares = kcal.map((k) => (total > 0 ? k / total : 0))
  const starts = shares.map((_, i) => shares.slice(0, i).reduce((a, b) => a + b, 0))

  useEffect(() => {
    grow.set(reduceMotion ? 1 : withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }))
  }, [grow, reduceMotion, total])

  return (
    <Card>
      <Text style={styles.title} accessibilityRole="header">
        Macro split
      </Text>
      <Text style={styles.subtitle}>Average per logged day, as a share of calories</Text>

      {total === 0 ? (
        <Text style={styles.empty}>Log a few meals to see how your calories split between protein, carbs and fat.</Text>
      ) : (
        <View style={styles.body}>
          <View style={styles.donut} accessible accessibilityLabel={macros.map((m, i) => `${m.name} ${Math.round(shares[i] * 100)} percent`).join(', ')}>
            <Svg width={SIZE} height={SIZE} style={styles.rotate}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.surfaceVariant} strokeWidth={STROKE} fill="none" />
              {macros.map((m, i) => (
                <Segment key={m.name} color={m.color} start={starts[i]} share={shares[i]} grow={grow} />
              ))}
            </Svg>
            <View style={styles.center} pointerEvents="none">
              <Text style={styles.centerValue}>{Math.round(total).toLocaleString()}</Text>
              <Text style={styles.centerLabel}>kcal / day</Text>
            </View>
          </View>

          <View style={styles.legend}>
            {macros.map((m, i) => (
              <View key={m.name} style={styles.legendRow} accessible accessibilityLabel={`${m.name}: ${Math.round(m.grams)} of ${Math.round(m.goal)} grams a day`}>
                <View style={[styles.dot, { backgroundColor: m.color }]} />
                <View style={styles.legendText}>
                  <Text style={[styles.legendName, { color: m.text }]}>
                    {m.name} · {Math.round(shares[i] * 100)}%
                  </Text>
                  <Text style={styles.legendGrams}>
                    {Math.round(m.grams)} g <Text style={styles.legendGoal}>/ {Math.round(m.goal)} g</Text>
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </Card>
  )
}

export default MacroSplitCard

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    title: {
      color: colors.onSurface,
      fontFamily: fonts.display,
      fontSize: 18,
      lineHeight: 24,
    },
    subtitle: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 20,
    },
    empty: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 20,
      marginTop: spacing.lg,
    },
    body: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.xl,
      marginTop: spacing.lg,
    },
    donut: {
      height: SIZE,
      width: SIZE,
    },
    rotate: {
      transform: [{ rotate: '-90deg' }],
    },
    center: {
      alignItems: 'center',
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    centerValue: {
      color: colors.onSurface,
      fontFamily: fonts.displayBold,
      fontSize: 22,
      fontVariant: ['tabular-nums'],
      lineHeight: 28,
    },
    centerLabel: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.medium,
      fontSize: 12,
    },
    legend: {
      flex: 1,
      gap: spacing.md,
      minWidth: 0,
    },
    legendRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
    },
    dot: {
      borderRadius: 5,
      height: 10,
      width: 10,
    },
    legendText: {
      flex: 1,
      minWidth: 0,
    },
    legendName: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      lineHeight: 20,
    },
    legendGrams: {
      color: colors.onSurface,
      fontFamily: fonts.medium,
      fontSize: 14,
      fontVariant: ['tabular-nums'],
      lineHeight: 20,
    },
    legendGoal: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.regular,
    },
  })
