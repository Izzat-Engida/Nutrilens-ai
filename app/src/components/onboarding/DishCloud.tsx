import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated, { FadeIn, useReducedMotion, ZoomIn } from 'react-native-reanimated'
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

// Dishes the in-app food table knows (store/utils/foodNutrition.ts).
const DISHES = ['Injera', 'Shiro wot', 'Tibs', 'Kitfo', 'Doro wot', 'Firfir', 'Misir wot', 'Gomen', 'Beyaynetu', 'Ful', 'Genfo', 'Chechebsa', 'Key wot', 'Atkilt wot', 'Ayib', 'Kik alicha']

/** Onboarding demo: Ethiopian dishes bloom in as a cloud of chips. */
const DishCloud = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const reduceMotion = useReducedMotion()
  const tints = [colors.lunch, colors.breakfast, colors.snack, colors.dinner]

  return (
    <View style={styles.cloud} accessible accessibilityLabel={`Ethiopian dishes such as ${DISHES.slice(0, 6).join(', ')}`}>
      {DISHES.map((dish, index) => {
        const featured = index % 5 === 0
        return (
          <Animated.View
            key={dish}
            entering={reduceMotion ? undefined : (featured ? ZoomIn : FadeIn).delay(150 + index * 70).duration(380)}
            style={[styles.chip, featured && { backgroundColor: tints[(index / 5) % tints.length] }]}
          >
            <Text style={[styles.text, featured && styles.textFeatured]}>{dish}</Text>
          </Animated.View>
        )
      })}
    </View>
  )
}

export default DishCloud

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    cloud: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      justifyContent: 'center',
      maxWidth: 330,
    },
    chip: {
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: radius.full,
      borderWidth: 1,
      paddingHorizontal: spacing.lg,
      paddingVertical: 10,
    },
    text: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 15 },
    textFeatured: { color: colors.onMealAccent, fontFamily: fonts.semibold },
  })
