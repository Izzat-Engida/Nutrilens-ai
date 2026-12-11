import React, { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Droplet, Minus, Plus } from 'lucide-react-native'
import PressableScale from '@/components/ui/PressableScale'
import { useAddWaterMutation, useGetWaterTodayQuery } from '@/store/tracking/trackingApi'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

/** 750 → "750 ml", 1250 → "1.25 L", 2000 → "2 L". */
export const formatWater = (ml: number) => (ml < 1000 ? `${ml} ml` : `${Number((ml / 1000).toFixed(2))} L`)

/**
 * Today's water inside the Log a meal card: progress toward the goal, + to add
 * a glass, and − (once there is some) to take back a mistaken tap. No popups:
 * the total changes in place, and a failed save says so on the row.
 */
const WaterRow = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const { data } = useGetWaterTodayQuery()
  const [addWater] = useAddWaterMutation()
  const [failed, setFailed] = useState(false)

  const total = data?.total_ml ?? 0
  const goal = data?.goal_ml ?? 2000
  const glass = data?.glass_ml ?? 250
  const progress = Math.min(1, goal > 0 ? total / goal : 0)

  const change = (amount: number) => {
    setFailed(false)
    void addWater(amount)
      .unwrap()
      .catch(() => setFailed(true))
  }

  return (
    <View style={styles.row}>
      <View style={styles.icon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Droplet size={22} color={colors.waterText} />
      </View>
      <View style={styles.middle}>
        <View style={styles.labels}>
          <Text style={styles.title}>Water</Text>
          <Text style={styles.amount}>
            <Text style={styles.amountStrong}>{formatWater(total)}</Text> of {formatWater(goal)}
          </Text>
        </View>
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel="Water today"
          accessibilityValue={{ min: 0, max: goal, now: total, text: `${formatWater(total)} of ${formatWater(goal)}` }}
        >
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        {failed && (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            Couldn&apos;t save that. Check your connection and try again.
          </Text>
        )}
      </View>
      {total > 0 && (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Take back a glass of water, ${glass} millilitres`}
          onPress={() => change(-glass)}
          scaleTo={0.9}
          style={styles.minus}
        >
          <Minus size={18} color={colors.onSurface} />
        </PressableScale>
      )}
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Add a glass of water, ${glass} millilitres`}
        onPress={() => change(glass)}
        scaleTo={0.9}
        style={styles.plus}
      >
        <Plus size={20} color={colors.onPrimary} strokeWidth={2.4} />
      </PressableScale>
    </View>
  )
}

export default WaterRow

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: {
      alignItems: 'center',
      borderTopColor: colors.outlineVariant,
      borderTopWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.lg,
      paddingTop: spacing.lg,
    },
    icon: {
      alignItems: 'center',
      backgroundColor: colors.waterTrack,
      borderRadius: 22,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    middle: { flex: 1, gap: 6, minWidth: 0 },
    labels: { alignItems: 'baseline', flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between' },
    title: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 15 },
    amount: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, fontVariant: ['tabular-nums'] },
    amountStrong: { color: colors.waterText, fontFamily: fonts.bold },
    track: { backgroundColor: colors.waterTrack, borderRadius: 4, height: 8, overflow: 'hidden' },
    fill: { backgroundColor: colors.water, borderRadius: 4, height: '100%' },
    error: { color: colors.error, fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
    minus: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.outline,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    plus: {
      alignItems: 'center',
      backgroundColor: colors.water,
      borderRadius: 22,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
  })
