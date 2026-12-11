import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Card from '@/components/ui/Card'
import PressableScale from '@/components/ui/PressableScale'
import { mealTypeMeta } from '@/components/mealTypeMeta'
import WaterRow from '@/components/home/WaterRow'
import type { MealType } from '@/types/scan'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

/** One tap to start logging a specific meal (big round buttons, one per meal type), and today's water. */
const LogMealCard = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()

  return (
    <Card>
      <Text style={styles.title} accessibilityRole="header">
        Log a meal
      </Text>
      <View style={styles.row}>
        {ORDER.map((mealType) => {
          const meta = mealTypeMeta[mealType]
          const Icon = meta.icon
          return (
            <PressableScale
              key={mealType}
              accessibilityRole="button"
              accessibilityLabel={`Log ${meta.label.toLowerCase()}`}
              onPress={() => router.push({ pathname: '/pages/Meals/log', params: { mealType } })}
              style={styles.item}
              scaleTo={0.92}
            >
              <View style={[styles.circle, { backgroundColor: colors[mealType] }]}>
                <Icon size={28} color={colors.onMealAccent} />
              </View>
              <Text style={styles.label} numberOfLines={1}>
                {meta.label}
              </Text>
            </PressableScale>
          )
        })}
      </View>
      <WaterRow />
    </Card>
  )
}

export default LogMealCard

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    title: {
      color: colors.onSurface,
      fontFamily: fonts.medium,
      fontSize: 18,
      lineHeight: 24,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.lg,
    },
    item: {
      alignItems: 'center',
      flex: 1,
      gap: spacing.sm,
    },
    circle: {
      alignItems: 'center',
      borderRadius: 32,
      height: 64,
      justifyContent: 'center',
      width: 64,
    },
    label: {
      color: colors.onSurface,
      fontFamily: fonts.medium,
      fontSize: 14,
      lineHeight: 20,
    },
  })
