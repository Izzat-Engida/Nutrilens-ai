import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { Sparkles } from 'lucide-react-native'
import Card from '@/components/ui/Card'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

type Props = { title: string; message: string; onPress: () => void }

// Faint dots on the decorative rings, suggesting the texture of injera.
const DOTS = [
  [70, 72, 3],
  [96, 66, 2.5],
  [88, 96, 3],
  [104, 88, 2],
  [72, 96, 2],
] as const

/** The one highlighted block on Home: today's most relevant insight, on the brand colour. */
const InsightHeroCard = ({ title, message, onPress }: Props) => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <Card tone="accent" onPress={onPress} accessibilityLabel={`Insight: ${title}. ${message}. Open progress`} style={styles.card}>
      <View pointerEvents="none" style={styles.decor}>
        <Svg width={170} height={170}>
          <Circle cx={85} cy={85} r={80} fill={colors.onPrimary} opacity={0.07} />
          <Circle cx={85} cy={85} r={60} fill={colors.onPrimary} opacity={0.08} />
          <Circle cx={85} cy={85} r={40} fill={colors.onPrimary} opacity={0.1} />
          {DOTS.map(([cx, cy, r]) => (
            <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={colors.onPrimary} opacity={0.22} />
          ))}
        </Svg>
      </View>
      <View style={styles.header}>
        <Sparkles size={20} color={colors.onPrimary} />
        <Text style={styles.eyebrow} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <Text style={styles.message} numberOfLines={3}>
        {message}
      </Text>
    </Card>
  )
}

export default InsightHeroCard

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      minHeight: 176,
      justifyContent: 'space-between',
      padding: spacing.xxl,
    },
    decor: {
      position: 'absolute',
      right: -36,
      top: -40,
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
      paddingRight: 96,
    },
    eyebrow: {
      color: colors.onPrimary,
      flexShrink: 1,
      fontFamily: fonts.semibold,
      fontSize: 16,
      lineHeight: 22,
    },
    message: {
      color: colors.onPrimary,
      fontFamily: fonts.displayMedium,
      fontSize: 19,
      lineHeight: 26,
      marginTop: spacing.xxl,
    },
  })
