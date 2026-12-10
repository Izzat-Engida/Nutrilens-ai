import React, { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, Ellipse, G } from 'react-native-svg'
import Animated, { Easing, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const FRAME = 240
const CHIPS = [
  { name: 'Injera', kcal: 220, style: { top: 18, left: -18 } },
  { name: 'Shiro wat', kcal: 190, style: { top: 118, right: -26 } },
  { name: 'Gomen', kcal: 45, unsure: true, style: { bottom: 14, left: 6 } },
] as const

/** A plate of injera with shiro and gomen, drawn so it reads at small sizes. */
const Plate = () => (
  <Svg width={190} height={190} viewBox="0 0 220 220" aria-hidden>
    <Ellipse cx={110} cy={112} rx={104} ry={100} fill="#EFE9E2" />
    <Ellipse cx={110} cy={110} rx={88} ry={84} fill="#C9A77F" />
    <G fill="#B08B62">
      {[
        [70, 70, 3],
        [92, 54, 2.5],
        [140, 62, 3],
        [158, 100, 2.5],
        [80, 140, 3],
        [130, 150, 2.5],
        [58, 108, 2],
        [112, 44, 2],
      ].map(([cx, cy, r]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </G>
    <Ellipse cx={94} cy={112} rx={34} ry={28} fill="#C96A2E" />
    <Ellipse cx={89} cy={106} rx={15} ry={10} fill="#D98A4A" />
    <Ellipse cx={150} cy={98} rx={22} ry={18} fill="#4E7A3A" />
    <Ellipse cx={145} cy={93} rx={9} ry={6} fill="#6A9850" />
  </Svg>
)

/** Onboarding demo: a viewfinder scans a plate and the detected foods pop in. */
const ScanDemo = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const reduceMotion = useReducedMotion()
  const sweep = useSharedValue(0)

  useEffect(() => {
    if (reduceMotion) return
    sweep.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1, true))
  }, [reduceMotion, sweep])

  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateY: 24 + sweep.get() * (FRAME - 48) }] }))

  return (
    <View style={styles.wrap} accessible accessibilityLabel="A photo of a plate being scanned. Injera, shiro wat and gomen are detected with their calories.">
      <View style={styles.frame}>
        <Plate />
        {!reduceMotion && <Animated.View style={[styles.scanLine, { backgroundColor: colors.primary }, lineStyle]} />}
        {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
          <View key={corner} style={[styles.corner, styles[corner], { borderColor: colors.primary }]} />
        ))}
      </View>
      {CHIPS.map((chip, index) => (
        <Animated.View
          key={chip.name}
          entering={reduceMotion ? undefined : FadeInDown.delay(500 + index * 350).duration(420)}
          style={[styles.chip, chip.style]}
        >
          <Text style={styles.chipName}>{chip.name}</Text>
          <Text style={styles.chipKcal}>{chip.kcal} kcal</Text>
          {'unsure' in chip && (
            <View style={styles.unsure}>
              <Text style={styles.unsureText}>Not sure</Text>
            </View>
          )}
        </Animated.View>
      ))}
    </View>
  )
}

export default ScanDemo

const BRACKET = 34
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      height: FRAME + 20,
      width: FRAME + 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    frame: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: radius.xl,
      borderWidth: 1,
      height: FRAME,
      justifyContent: 'center',
      overflow: 'hidden',
      width: FRAME,
    },
    scanLine: {
      height: 2,
      left: 20,
      opacity: 0.85,
      position: 'absolute',
      right: 20,
      top: 0,
    },
    corner: {
      height: BRACKET,
      position: 'absolute',
      width: BRACKET,
    },
    tl: { borderLeftWidth: 4, borderTopLeftRadius: 16, borderTopWidth: 4, left: 14, top: 14 },
    tr: { borderRightWidth: 4, borderTopRightRadius: 16, borderTopWidth: 4, right: 14, top: 14 },
    bl: { borderBottomLeftRadius: 16, borderBottomWidth: 4, borderLeftWidth: 4, bottom: 14, left: 14 },
    br: { borderBottomRightRadius: 16, borderBottomWidth: 4, borderRightWidth: 4, bottom: 14, right: 14 },
    chip: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      flexDirection: 'row',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      position: 'absolute',
    },
    chipName: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 13 },
    chipKcal: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 13, fontVariant: ['tabular-nums'] },
    unsure: { backgroundColor: colors.warningContainer, borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 },
    unsureText: { color: colors.onWarningContainer, fontFamily: fonts.semibold, fontSize: 11 },
  })
