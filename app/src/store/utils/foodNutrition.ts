// Approximate nutrition per 100 g, used to estimate scanned and picked foods.
// Values are typical home-style preparations, rounded; the UI always presents
// them as estimates the user can adjust.

export type NutritionPer100g = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type FoodEntry = NutritionPer100g & {
  name: string;
  /** Typical single serving in grams, used as the starting portion. */
  servingGrams: number;
  ethiopian?: boolean;
  aliases?: string[];
};

export const FOODS: FoodEntry[] = [
  // Ethiopian staples
  { name: 'Injera', servingGrams: 150, calories: 125, protein: 4, carbs: 26, fat: 0.8, ethiopian: true },
  { name: 'Shiro wot', servingGrams: 150, calories: 150, protein: 7, carbs: 15, fat: 7, ethiopian: true, aliases: ['shiro'] },
  { name: 'Misir wot', servingGrams: 150, calories: 130, protein: 7, carbs: 16, fat: 4.5, ethiopian: true, aliases: ['misir', 'lentil stew', 'red lentils'] },
  { name: 'Kik alicha', servingGrams: 150, calories: 120, protein: 7, carbs: 17, fat: 3, ethiopian: true, aliases: ['split pea stew'] },
  { name: 'Gomen', servingGrams: 120, calories: 70, protein: 3, carbs: 7, fat: 4, ethiopian: true, aliases: ['collard greens'] },
  { name: 'Atkilt wot', servingGrams: 150, calories: 80, protein: 2, carbs: 10, fat: 4, ethiopian: true, aliases: ['cabbage', 'atkilt'] },
  { name: 'Beyaynetu', servingGrams: 400, calories: 115, protein: 4.5, carbs: 19, fat: 3, ethiopian: true, aliases: ['fasting platter', 'mixed platter'] },
  { name: 'Doro wot', servingGrams: 200, calories: 160, protein: 14, carbs: 6, fat: 9, ethiopian: true, aliases: ['doro', 'chicken stew'] },
  { name: 'Key wot', servingGrams: 180, calories: 190, protein: 16, carbs: 6, fat: 12, ethiopian: true, aliases: ['beef stew', 'siga wot'] },
  { name: 'Tibs', servingGrams: 180, calories: 200, protein: 22, carbs: 3, fat: 11, ethiopian: true, aliases: ['beef tibs', 'lamb tibs'] },
  { name: 'Kitfo', servingGrams: 150, calories: 260, protein: 20, carbs: 1, fat: 20, ethiopian: true },
  { name: 'Firfir', servingGrams: 200, calories: 170, protein: 4, carbs: 26, fat: 6, ethiopian: true, aliases: ['fitfit', 'injera firfir'] },
  { name: 'Ful', servingGrams: 200, calories: 130, protein: 7, carbs: 16, fat: 4, ethiopian: true, aliases: ['ful medames', 'foul'] },
  { name: 'Genfo', servingGrams: 250, calories: 180, protein: 4, carbs: 30, fat: 5, ethiopian: true, aliases: ['porridge'] },
  { name: 'Chechebsa', servingGrams: 200, calories: 300, protein: 6, carbs: 40, fat: 13, ethiopian: true, aliases: ['kita firfir'] },
  { name: 'Ayib', servingGrams: 60, calories: 100, protein: 11, carbs: 3.5, fat: 4, ethiopian: true, aliases: ['cottage cheese'] },
  { name: 'Dabo', servingGrams: 80, calories: 270, protein: 8, carbs: 50, fat: 4, ethiopian: true, aliases: ['bread'] },
  { name: 'Sambusa', servingGrams: 60, calories: 280, protein: 8, carbs: 28, fat: 15, ethiopian: true, aliases: ['samosa'] },
  { name: 'Pasta (Ethiopian style)', servingGrams: 250, calories: 160, protein: 5, carbs: 28, fat: 3.5, ethiopian: true, aliases: ['pasta be sigo'] },

  // Common foods (includes labels the current scan model returns)
  { name: 'Rice', servingGrams: 180, calories: 130, protein: 2.7, carbs: 28, fat: 0.3, aliases: ['fried rice'] },
  { name: 'Spaghetti', servingGrams: 250, calories: 158, protein: 5.8, carbs: 31, fat: 0.9, aliases: ['spaghetti bolognese', 'spaghetti carbonara'] },
  { name: 'Pizza', servingGrams: 200, calories: 266, protein: 11, carbs: 33, fat: 10 },
  { name: 'Hamburger', servingGrams: 220, calories: 254, protein: 13, carbs: 24, fat: 12, aliases: ['burger'] },
  { name: 'French fries', servingGrams: 120, calories: 312, protein: 3.4, carbs: 41, fat: 15, aliases: ['chips', 'fries'] },
  { name: 'Fried chicken', servingGrams: 150, calories: 246, protein: 24, carbs: 8, fat: 13, aliases: ['chicken wings'] },
  { name: 'Grilled chicken', servingGrams: 150, calories: 165, protein: 31, carbs: 0, fat: 3.6, aliases: ['chicken'] },
  { name: 'Steak', servingGrams: 180, calories: 271, protein: 25, carbs: 0, fat: 19 },
  { name: 'Fish', servingGrams: 150, calories: 140, protein: 22, carbs: 0, fat: 5, aliases: ['grilled salmon', 'fish and chips'] },
  { name: 'Omelette', servingGrams: 120, calories: 154, protein: 11, carbs: 0.6, fat: 12, aliases: ['eggs', 'scrambled eggs', 'egg'] },
  { name: 'Boiled egg', servingGrams: 50, calories: 155, protein: 13, carbs: 1.1, fat: 11 },
  { name: 'Salad', servingGrams: 150, calories: 50, protein: 2, carbs: 6, fat: 2.5, aliases: ['caesar salad', 'greek salad'] },
  { name: 'Soup', servingGrams: 300, calories: 60, protein: 3, carbs: 7, fat: 2 },
  { name: 'Sandwich', servingGrams: 180, calories: 250, protein: 11, carbs: 30, fat: 9, aliases: ['club sandwich', 'grilled cheese sandwich'] },
  { name: 'Pancakes', servingGrams: 150, calories: 227, protein: 6, carbs: 28, fat: 10, aliases: ['crepes', 'waffles'] },
  { name: 'Bread', servingGrams: 60, calories: 265, protein: 9, carbs: 49, fat: 3.2, aliases: ['garlic bread', 'toast'] },
  { name: 'Banana', servingGrams: 120, calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
  { name: 'Mango', servingGrams: 150, calories: 60, protein: 0.8, carbs: 15, fat: 0.4 },
  { name: 'Avocado', servingGrams: 100, calories: 160, protein: 2, carbs: 9, fat: 15, aliases: ['guacamole'] },
  { name: 'Yogurt', servingGrams: 150, calories: 61, protein: 3.5, carbs: 4.7, fat: 3.3, aliases: ['frozen yogurt'] },
  { name: 'Cake', servingGrams: 100, calories: 370, protein: 5, carbs: 53, fat: 15, aliases: ['chocolate cake', 'cheesecake', 'carrot cake'] },
  { name: 'Ice cream', servingGrams: 100, calories: 207, protein: 3.5, carbs: 24, fat: 11 },
  { name: 'Donut', servingGrams: 60, calories: 452, protein: 5, carbs: 51, fat: 25, aliases: ['donuts'] },
  { name: 'Soft drink', servingGrams: 330, calories: 42, protein: 0, carbs: 10.6, fat: 0, aliases: ['coke', 'soda'] },
];

/** Used when a food is not in the table. A middle-of-the-road cooked dish. */
export const GENERIC_FOOD: NutritionPer100g = { calories: 150, protein: 6, carbs: 18, fat: 6 };

/** "chicken_wings" -> "Chicken wings" */
export const humanizeFoodLabel = (label: string) => {
  const clean = label.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return clean ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : 'Unknown food';
};

const normalize = (value: string) => value.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Foods picked from the server's list that the built-in table doesn't have (this session). */
const remembered = new Map<string, FoodEntry>();

/** Lets `findFood` know a food that came from the server (`GET /api/foods/`). */
export const rememberFood = (food: FoodEntry) => {
  remembered.set(normalize(food.name), food);
};

export const findFood = (label: string): FoodEntry | undefined => {
  const key = normalize(label);
  return (
    FOODS.find((food) => normalize(food.name) === key || food.aliases?.some((alias) => normalize(alias) === key)) ??
    remembered.get(key)
  );
};

export const searchFoods = (query: string, limit = 12): FoodEntry[] => {
  const key = normalize(query);
  if (!key) return FOODS.filter((food) => food.ethiopian).slice(0, limit);
  return FOODS.filter(
    (food) => normalize(food.name).includes(key) || food.aliases?.some((alias) => normalize(alias).includes(key)),
  )
    .sort((a, b) => Number(Boolean(b.ethiopian)) - Number(Boolean(a.ethiopian)))
    .slice(0, limit);
};

const round1 = (value: number) => Math.round(value * 10) / 10;

export const nutritionForPortion = (per100g: NutritionPer100g, grams: number) => {
  const factor = Math.max(grams, 0) / 100;
  return {
    calories: Math.round(per100g.calories * factor),
    protein: round1(per100g.protein * factor),
    carbs: round1(per100g.carbs * factor),
    fat: round1(per100g.fat * factor),
  };
};
