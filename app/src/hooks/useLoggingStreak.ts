import { useMemo } from 'react'
import { useGetMealsQuery } from '@/store/meals/mealsApi'
import { daysAgo, isoDate } from '@/store/utils/dates'

const WINDOW_DAYS = 30

/**
 * Consecutive days with at least one logged meal, counting back from today.
 * If nothing is logged yet today, the streak still counts from yesterday so it
 * doesn't look broken first thing in the morning.
 */
export const useLoggingStreak = () => {
  const { data: meals = [] } = useGetMealsQuery({ from: daysAgo(WINDOW_DAYS), to: isoDate() })
  return useMemo(() => {
    const days = new Set(meals.map((meal) => isoDate(new Date(meal.consumed_at))))
    const start = days.has(daysAgo(0)) ? 0 : 1
    let streak = 0
    for (let offset = start; offset < WINDOW_DAYS; offset += 1) {
      if (!days.has(daysAgo(offset))) break
      streak += 1
    }
    return streak
  }, [meals])
}
