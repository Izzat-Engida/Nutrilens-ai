import React, { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi'
import { toNumber } from '@/store/utils/nutritionEstimate'
import Card from '@/components/ui/Card'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)
const SIZE = 96
const STROKE = 9

const Ring = ({ r, color, track, ratio, delay }: { r: number; color: string; track: string; ratio: number; delay: number }) => {
  const reduceMotion = useReducedMotion()
  const length = 2 * Math.PI * r
  const progress = useSharedValue(reduceMotion ? ratio : 0)

  useEffect(() => {
    progress.set(reduceMotion ? ratio : withDelay(delay, withTiming(ratio, { duration: 900, easing: Easing.out(Easing.cubic) })))
  }, [ratio, delay, progress, reduceMotion])

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - progress.get()) }))

  return (
    <>
      <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={track} strokeWidth={STROKE} fill="none" />
      <AnimatedCircle
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={r}
        stroke={color}
        strokeWidth={STROKE}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${length} ${length}`}
        animatedProps={animatedProps}
      />
    </>
  )
}

const ratioOf = (consumed: number, goal: number) => (goal > 0 ? Math.min(consumed / goal, 1) : 0)

/** Protein, carbs and fat as nested rings, with a legend so colour isn't the only cue. */
const MacroRingsTile = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const { data } = useGetDailyNutritionQuery()

  const macros = [
    { key: 'P', name: 'Protein', consumed: toNumber(data?.protein_consumed), goal: toNumber(data?.protein_goal), color: colors.protein, text: colors.proteinText, track: colors.proteinTrack },
    { key: 'C', name: 'Carbs', consumed: toNumber(data?.carbs_consumed), goal: toNumber(data?.carbs_goal), color: colors.carbs, text: colors.carbsText, track: colors.carbsTrack },
    { key: 'F', name: 'Fat', consumed: toNumber(data?.fat_consumed), goal: toNumber(data?.fat_goal), color: colors.fat, text: colors.fatText, track: colors.fatTrack },
  ]
  const summary = macros.map((m) => `${m.name} ${Math.round(m.consumed)} of ${Math.round(m.goal)} grams`).join(', ')

  return (
    <Card style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        Macros
      </Text>
      <View style={styles.rings} accessible accessibilityLabel={summary}>
        {/* Rotated so the rings start at 12 o'clock. */}
        <Svg width={SIZE} height={SIZE} style={styles.svg}>
          {macros.map((m, index) => (
            <Ring key={m.key} r={SIZE / 2 - STROKE / 2 - index * (STROKE + 3)} color={m.color} track={m.track} ratio={ratioOf(m.consumed, m.goal)} delay={200 + index * 120} />
          ))}
        </Svg>
      </View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        {macros.map((m) => (
          <Text key={m.key} style={styles.legendItem}>
            <Text style={[styles.legendKey, { color: m.text }]}>{m.key}</Text> {Math.round(m.consumed)}g
          </Text>
        ))}
      </View>
    </Card>
  )
}

export default MacroRingsTile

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
    rings: {
      alignItems: 'center',
      marginTop: spacing.md,
    },
    svg: {
      transform: [{ rotate: '-90deg' }],
    },
    legend: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.md,
    },
    legendItem: {
      color: colors.onSurface,
      fontFamily: fonts.medium,
      fontSize: 13,
      fontVariant: ['tabular-nums'],
      lineHeight: 18,
    },
    legendKey: {
      fontFamily: fonts.bold,
    },
  })
