import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native'
import React, { useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import MealTypeSelector from '@/components/MealTypeSelector'
import { MealType, mealTypeForNow, mealTypes } from '@/types/scan'
import { useCreateMealMutation } from '@/store/meals/mealsApi'
import { toNumber } from '@/store/utils/nutritionEstimate'
import FoodPicker from '@/components/FoodPicker'
import { GENERIC_FOOD, findFood, nutritionForPortion, type NutritionPer100g } from '@/store/utils/foodNutrition'
import { Search } from 'lucide-react-native'
import { daysAgo } from '@/store/utils/dates'
import { consumedAtFor } from '@/store/utils/mealTime'
import { radius, fonts, useTheme, useThemedStyles, type ThemeColors } from '@/theme'
import { useFloatingNavInset } from '@/components/FloatingTabBar'

const UNITS = ['g', 'serving', 'piece', 'cup'] as const

/** How far back a meal can be logged from this screen. */
const PAST_DAYS = 7

const dayChipLabel = (iso: string, index: number) =>
  index === 0 ? 'Today' : index === 1 ? 'Yesterday' : new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })

const LogMeal = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const navInset = useFloatingNavInset()
  const router = useRouter()
  const [createMeal, { isLoading }] = useCreateMealMutation()
  // Home's "Log a meal" buttons pass the meal type; otherwise guess from the time.
  const params = useLocalSearchParams<{ mealType?: string; date?: string }>()
  const dayOptions = Array.from({ length: PAST_DAYS }, (_, index) => daysAgo(index))
  // The Meals page's "Add" on an earlier day passes that day; otherwise today.
  const [day, setDay] = useState(() => (params.date && dayOptions.includes(params.date) ? params.date : dayOptions[0]))
  const [mealType, setMealType] = useState<MealType>(
    () => mealTypes.find((option) => option.value === params.mealType)?.value ?? mealTypeForNow(),
  )
  const [foodName, setFoodName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState<string>('serving')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [notes, setNotes] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [per100g, setPer100g] = useState<NutritionPer100g | null>(null)

  const fillNutrition = (base: NutritionPer100g, grams: number) => {
    const values = nutritionForPortion(base, grams)
    setCalories(String(values.calories))
    setProtein(String(values.protein))
    setCarbs(String(values.carbs))
    setFat(String(values.fat))
  }

  const pickFood = (name: string) => {
    const known = findFood(name)
    const base = known ?? GENERIC_FOOD
    const grams = known?.servingGrams ?? 150
    setFoodName(known?.name ?? name)
    setQuantity(String(grams))
    setUnit('g')
    setPer100g(base)
    fillNutrition(base, grams)
    setPickerOpen(false)
  }

  const changeQuantity = (value: string) => {
    setQuantity(value)
    if (per100g && unit.trim() === 'g') fillNutrition(per100g, toNumber(value))
  }

  const handleSave = async () => {
    if (!foodName.trim()) {
      setErrorMessage('Add what you ate, or choose it from the food list.')
      return
    }
    const kcal = toNumber(calories)
    if (!calories.trim() || kcal <= 0 || kcal > 5000) {
      setErrorMessage('Enter calories between 1 and 5,000.')
      return
    }
    setErrorMessage(null)
    try {
      await createMeal({
        meal_type: mealType,
        consumed_at: consumedAtFor(day, mealType, dayOptions[0]),
        notes,
        items: [
          {
            food_name: foodName.trim(),
            quantity: toNumber(quantity) || 1,
            unit: unit.trim() || 'serving',
            calories: toNumber(calories),
            protein: toNumber(protein),
            carbohydrates: toNumber(carbs),
            fat: toNumber(fat),
          },
        ],
      }).unwrap()
      router.back()
    } catch {
      setErrorMessage('We could not save this meal. Please try again.')
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: navInset }]}>
          <Text style={styles.title}>Log a meal</Text>
          <Text style={styles.label}>Day</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow} accessibilityRole="radiogroup" accessibilityLabel="Day">
            {dayOptions.map((option, index) => {
              const selected = option === day
              return (
                <TouchableOpacity
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setDay(option)}
                  style={[styles.unitChip, selected && styles.unitChipSelected]}
                >
                  <Text style={[styles.unitText, selected && styles.unitTextSelected]}>{dayChipLabel(option, index)}</Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
          <Text style={styles.label}>Meal type</Text>
          <MealTypeSelector mealType={mealType} onSelect={setMealType} />
          <Text style={styles.label}>Food</Text>
          <TouchableOpacity accessibilityRole="button" style={styles.pickButton} onPress={() => setPickerOpen(true)}>
            <Search size={18} color={colors.primary} />
            <Text style={styles.pickButtonText}>Choose from food list</Text>
          </TouchableOpacity>
          <Text style={styles.orText}>or type it yourself</Text>
          <TextInput
            style={styles.input}
            value={foodName}
            onChangeText={(value) => {
              setFoodName(value)
              setPer100g(null)
            }}
            placeholder="e.g. Shiro wot"
            placeholderTextColor={colors.placeholder}
          />
          <Text style={styles.label}>Amount</Text>
          <TextInput style={styles.input} value={quantity} onChangeText={changeQuantity} keyboardType="decimal-pad" accessibilityLabel="Amount" />
          <Text style={styles.label}>Unit</Text>
          <View style={styles.unitRow} accessibilityRole="radiogroup" accessibilityLabel="Unit">
            {UNITS.map((option) => {
              const selected = unit === option
              return (
                <TouchableOpacity
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => {
                    setUnit(option)
                    if (option !== 'g') setPer100g(null)
                  }}
                  style={[styles.unitChip, selected && styles.unitChipSelected]}
                >
                  <Text style={[styles.unitText, selected && styles.unitTextSelected]}>{option}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
          <Text style={styles.label}>Calories</Text>
          <TextInput style={styles.input} value={calories} onChangeText={setCalories} keyboardType="decimal-pad" />
          <View style={styles.row}>
            <View style={styles.third}>
              <Text style={styles.label}>Protein (g)</Text>
              <TextInput style={styles.input} value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="Optional" placeholderTextColor={colors.placeholder} />
            </View>
            <View style={styles.third}>
              <Text style={styles.label}>Carbs (g)</Text>
              <TextInput style={styles.input} value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="Optional" placeholderTextColor={colors.placeholder} />
            </View>
            <View style={styles.third}>
              <Text style={styles.label}>Fat (g)</Text>
              <TextInput style={styles.input} value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="Optional" placeholderTextColor={colors.placeholder} />
            </View>
          </View>
          <Text style={styles.label}>Notes</Text>
          <TextInput style={[styles.input, styles.notes]} value={notes} onChangeText={setNotes} multiline />
          {errorMessage && <Text style={styles.error}>{errorMessage}</Text>}
          <TouchableOpacity style={styles.button} onPress={handleSave} disabled={isLoading}>
            <Text style={styles.buttonText}>{isLoading ? 'Saving…' : 'Save meal'}</Text>
          </TouchableOpacity>
        </ScrollView>
        <FoodPicker visible={pickerOpen} title="Choose a food" onClose={() => setPickerOpen(false)} onPick={pickFood} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default LogMeal

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 28, fontFamily: fonts.displayBold, marginBottom: 16, color: colors.onSurface },
  label: { marginTop: 16, marginBottom: 8, fontFamily: fonts.bold, color: colors.onSurfaceVariant },
  input: {
    backgroundColor: colors.card,
    color: colors.onSurface,
    fontFamily: fonts.regular,
    fontSize: 16,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayRow: { gap: 8, paddingRight: 8 },
  unitChip: {
    backgroundColor: colors.card,
    borderColor: colors.outline,
    borderRadius: radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
  },
  unitChipSelected: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
  unitText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 15 },
  unitTextSelected: { color: colors.onPrimaryContainer, fontFamily: fonts.semibold },
  pickButton: {
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 8,
    height: 50,
    justifyContent: 'center',
  },
  pickButtonText: { color: colors.primary, fontSize: 15, fontFamily: fonts.bold },
  orText: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, marginVertical: 8, textAlign: 'center' },
  notes: { height: 90, textAlignVertical: 'top', paddingTop: 12 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  third: { flex: 1 },
  error: { color: colors.error, fontFamily: fonts.regular, fontSize: 14, marginTop: 12, textAlign: 'center' },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  buttonText: { color: colors.onPrimary, fontFamily: fonts.bold, fontSize: 16 },
})
