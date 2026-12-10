import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import ProgressRing from '@/components/ui/ProgressRing'
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

/** Onboarding demo: a miniature of Home, with the calorie ring and macro rings filling in. */
const DayDemo = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const macros = [
    { label: 'Protein', value: '82 g', progress: 0.63, color: colors.protein, track: colors.proteinTrack },
    { label: 'Carbs', value: '96 g', progress: 0.4, color: colors.carbs, track: colors.carbsTrack },
    { label: 'Fat', value: '31 g', progress: 0.44, color: colors.fat, track: colors.fatTrack },
  ]

  return (
    <View style={styles.card} accessible accessibilityLabel="Example day: 1,240 calories left, with protein, carbs and fat progress.">
      <View style={styles.top}>
        <View>
          <Text style={styles.label}>Calories left</Text>
          <Text style={styles.big}>1,240</Text>
          <Text style={styles.label}>860 of 2,100 eaten</Text>
        </View>
        <ProgressRing size={92} stroke={11} progress={0.41} color={colors.primary} trackColor={colors.primaryContainer} delay={250}>
          <Text style={styles.percent}>41%</Text>
        </ProgressRing>
      </View>
      <View style={styles.macros}>
        {macros.map((m, index) => (
          <View key={m.label} style={styles.macro}>
            <ProgressRing size={52} stroke={7} progress={m.progress} color={m.color} trackColor={m.track} delay={500 + index * 150} />
            <Text style={styles.macroValue}>{m.value}</Text>
            <Text style={styles.macroLabel}>{m.label}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

export default DayDemo

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: radius.xl,
      borderWidth: 1,
      gap: spacing.xl,
      padding: spacing.xl,
      width: 300,
    },
    top: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    label: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13 },
    big: { color: colors.onSurface, fontFamily: fonts.displayHeavy, fontSize: 38, fontVariant: ['tabular-nums'], letterSpacing: -1, lineHeight: 46 },
    percent: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 17 },
    macros: { flexDirection: 'row', justifyContent: 'space-between' },
    macro: { alignItems: 'center', gap: 4 },
    macroValue: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 15, marginTop: 2 },
    macroLabel: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 12 },
  })
