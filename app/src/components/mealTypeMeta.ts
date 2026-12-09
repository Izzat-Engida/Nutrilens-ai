import { Coffee, Cookie, Moon, Sun, type LucideIcon } from 'lucide-react-native'
import type { MealType } from '@/types/scan'

export const mealTypeMeta: Record<MealType, { label: string; icon: LucideIcon }> = {
  breakfast: { label: 'Breakfast', icon: Coffee },
  lunch: { label: 'Lunch', icon: Sun },
  dinner: { label: 'Dinner', icon: Moon },
  snack: { label: 'Snacks', icon: Cookie },
}

export const metaForMealType = (type: string) => mealTypeMeta[type as MealType] ?? mealTypeMeta.snack
