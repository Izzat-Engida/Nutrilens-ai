import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronRight, Sparkles, Plus, Trash2 } from 'lucide-react-native'
import { mealTypeMeta } from '@/components/mealTypeMeta'
import { useRouter } from 'expo-router'
import { useGetMealsQuery, useDeleteMealMutation } from '@/store/meals/mealsApi'
import { firstFoodName, firstPortion, mealCalories } from '@/store/utils/meals'
import { formatClock, isoDate } from '@/store/utils/dates'
import type { MealType } from '@/types/scan'
import { colors, radius, fonts } from '@/theme'

const Meals = () => {
  const router = useRouter()
  const { data: meals = [], isLoading } = useGetMealsQuery({ date: isoDate() })
  const [deleteMeal] = useDeleteMealMutation()
  const totalCalories = meals.reduce((sum, meal) => sum + mealCalories(meal), 0)
  const groupOrder: MealType[] = []
  const grouped: Record<string, typeof meals> = {}

  meals.forEach((meal) => {
    if (!grouped[meal.meal_type]) {
      grouped[meal.meal_type] = []
      groupOrder.push(meal.meal_type)
    }
    grouped[meal.meal_type].push(meal)
  })

  const confirmDelete = (id: number, name: string) => {
    Alert.alert('Delete meal', `Remove ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteMeal(id) },
    ])
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View>
            <Text style={styles.dayLabel}>Today</Text>
            <Text style={styles.sheetTitle}>Meals</Text>
          </View>
          <View style={styles.totalBlock}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              {totalCalories.toLocaleString()} <Text style={styles.kcalUnit}>kcal</Text>
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/pages/Meals/log' as any)}>
          <Plus size={18} color={colors.onPrimary} />
          <Text style={styles.addButtonText}>Log a meal</Text>
        </TouchableOpacity>

        {isLoading && <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />}

        {!isLoading && groupOrder.length === 0 && (
          <Text style={styles.empty}>No meals yet. Scan a plate or log one manually.</Text>
        )}

        {groupOrder.map((type) => {
          const sectionMeals = grouped[type]
          const sectionTotal = sectionMeals.reduce((sum, meal) => sum + mealCalories(meal), 0)
          const meta = mealTypeMeta[type]
          const SectionIcon = meta.icon
          const sectionTime = formatClock(sectionMeals[0]?.consumed_at)

          return (
            <View key={type} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionHeaderLeft}>
                  <View style={styles.sectionIconCircle}>
                    <SectionIcon size={20} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.sectionTitle}>{meta.label}</Text>
                    <Text style={styles.sectionTime}>{sectionTime}</Text>
                  </View>
                </View>
                <Text style={styles.sectionTotal}>{sectionTotal} kcal</Text>
              </View>

              {sectionMeals.map((meal) => (
                <View key={meal.id} style={styles.foodCard}>
                  <View style={styles.foodCardLeft}>
                    <View style={styles.foodIconCircle}>
                      <SectionIcon size={22} color={colors.primary} />
                    </View>
                    <View>
                      <Text style={styles.foodName}>{firstFoodName(meal)}</Text>
                      <Text style={styles.foodPortion}>{firstPortion(meal)}</Text>
                    </View>
                  </View>
                  <View style={styles.foodCardRight}>
                    <Text style={styles.foodCalories}>
                      {mealCalories(meal)} <Text style={styles.kcalUnit}>kcal</Text>
                    </Text>
                    <TouchableOpacity
                      accessibilityLabel={`Delete ${firstFoodName(meal)}`}
                      accessibilityRole="button"
                      hitSlop={14}
                      onPress={() => confirmDelete(meal.id, firstFoodName(meal))}
                    >
                      <Trash2 size={20} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )
        })}

        <TouchableOpacity accessibilityRole="button" style={styles.recommendCard} onPress={() => router.push('/pages/Insights')}>
          <View style={styles.recommendIcon}>
            <Sparkles color={colors.onPrimary} size={20} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.recommendTitle}>What should I eat next?</Text>
            <Text style={styles.recommendSubtitle}>Tips based on what's left today</Text>
          </View>
          <ChevronRight color={colors.inverseOnSurfaceVariant} size={20} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

export default Meals

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  dayLabel: {
    color: colors.onSurfaceVariant,
    fontSize: 14,
    fontFamily: fonts.semibold,
    marginBottom: 4,
  },
  sheetTitle: {
    color: colors.onSurface,
    fontSize: 28,
    fontFamily: fonts.bold,
  },
  totalBlock: {
    alignItems: 'flex-end',
  },
  totalLabel: {
    color: colors.primary,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginBottom: 2,
  },
  totalValue: {
    color: colors.onSurface,
    fontSize: 22,
    fontFamily: fonts.bold,
  },
  kcalUnit: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: colors.onSurfaceVariant,
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    marginBottom: 24,
  },
  addButtonText: {
    color: colors.onPrimary,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  empty: {
    color: colors.onSurfaceVariant,
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    color: colors.onSurface,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  sectionTime: {
    color: colors.onSurfaceVariant,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginTop: 2,
  },
  sectionTotal: {
    color: colors.onSurface,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  foodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  foodCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  foodCardRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  foodIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodName: {
    color: colors.onSurface,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  foodPortion: {
    color: colors.onSurfaceVariant,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginTop: 2,
  },
  foodCalories: {
    color: colors.onSurface,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  recommendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.inverseSurface,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 8,
  },
  recommendIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendTitle: {
    color: colors.onPrimary,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  recommendSubtitle: {
    color: colors.inverseOnSurfaceVariant,
    marginTop: 2,
  },
})
