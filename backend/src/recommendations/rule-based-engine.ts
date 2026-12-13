import { Injectable } from '@nestjs/common';
import {
  RecommendationEngine,
  type TipDraft,
  type TipSnapshot,
} from './recommendation-engine.js';

/** Protein-rich foods to suggest, rotated by day. */
const PROTEIN_FOODS = [
  'Tibs',
  'Misir wot',
  'Ayib',
  'Kik alicha',
  'A boiled egg',
];
const MEAL_LABELS: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
};

const round1 = (value: number) => Math.round(value * 10) / 10;
const dayNumber = (isoDay: string) =>
  Math.floor(Date.parse(`${isoDay}T00:00:00Z`) / 86_400_000);

/**
 * Plain rules, written to be specific and calm (PRODUCT.md: never judge the
 * user by their numbers). Every tip says what to do, with Ethiopian food in mind.
 */
@Injectable()
export class RuleBasedEngine extends RecommendationEngine {
  generate(s: TipSnapshot): TipDraft[] {
    const tips: TipDraft[] = [];
    const { today } = s;

    if (s.mealsToday === 0) {
      tips.push({
        type: 'habit',
        title: 'Log your first meal today',
        message:
          'Logging early makes the rest of the day easier to plan. A photo is enough.',
        priority: 'medium',
      });
    }

    if (today.calories_remaining < 0) {
      tips.push({
        type: 'calories',
        title: 'A little over today',
        message: `You're about ${Math.abs(today.calories_remaining)} kcal over. A lighter dinner like gomen or atkilt wot with less injera evens it out.`,
        priority: 'high',
      });
    } else if (s.mealsToday > 0 && today.calories_remaining >= 500) {
      tips.push({
        type: 'calories',
        title: `${today.calories_remaining} kcal left today`,
        message:
          'Plenty of room for a full dinner. One injera with a lentil or vegetable wot fits well.',
        priority: 'low',
      });
    } else if (s.mealsToday > 0 && today.calories_remaining > 0) {
      tips.push({
        type: 'calories',
        title: 'Nearly at your goal',
        message: `About ${today.calories_remaining} kcal left. A piece of fruit fits if you're still hungry.`,
        priority: 'low',
      });
    }

    if (s.mealsToday > 0 && today.protein_remaining > 25) {
      const food = PROTEIN_FOODS[dayNumber(today.date) % PROTEIN_FOODS.length];
      tips.push({
        type: 'meal_suggestion',
        title: 'Add some protein',
        message: `You still need about ${Math.round(today.protein_remaining)} g of protein. ${food} is an easy way to get there.`,
        priority: 'medium',
      });
    }

    const pattern = this.mealPattern(s);
    if (pattern) tips.push(pattern);

    const progress = this.weightTrend(s);
    if (progress) tips.push(progress);

    tips.push({
      type: 'hydration',
      title: 'Water with your coffee',
      message:
        'If you have buna in the afternoon, a glass of water alongside it helps with hunger later.',
      priority: 'low',
    });
    return tips;
  }

  /** After a week of logging: one meal carries the day while snacks are rare. */
  private mealPattern({ recent }: TipSnapshot): TipDraft | null {
    const total = Object.values(recent.caloriesByMealType).reduce(
      (sum, kcal) => sum + kcal,
      0,
    );
    if (recent.loggedDays < 7 || total <= 0) return null;

    const [biggest, kcal] = Object.entries(recent.caloriesByMealType).sort(
      (a, b) => b[1] - a[1],
    )[0];
    const share = Math.round((kcal / total) * 100);
    const snackShare = Math.round(
      ((recent.caloriesByMealType.snack ?? 0) / total) * 100,
    );
    if (biggest === 'snack' || share < 40 || snackShare >= 10) return null;

    const label = MEAL_LABELS[biggest] ?? biggest;
    return {
      type: 'meal_pattern',
      title: `${label} is your biggest meal`,
      message: `Over the last month ${label.toLowerCase()} made up about ${share}% of your calories and snacks only ${snackShare}%. A small planned afternoon snack can keep you from arriving at dinner very hungry.`,
      priority: 'medium',
    };
  }

  /** The last month's weigh-ins against the goal's direction. */
  private weightTrend({
    weighIns,
    goal,
    targetWeightKg,
  }: TipSnapshot): TipDraft | null {
    if (
      weighIns.length < 2 ||
      (goal !== 'lose_weight' && goal !== 'gain_weight')
    )
      return null;
    const first = weighIns[0];
    const last = weighIns[weighIns.length - 1];
    const change = round1(last.weightKg - first.weightKg);
    const days = Math.round(
      (Date.parse(last.date) - Date.parse(first.date)) / 86_400_000,
    );
    const towards = goal === 'lose_weight' ? change < 0 : change > 0;
    const direction = change < 0 ? 'down' : 'up';

    if (towards && Math.abs(change) >= 0.3) {
      const target = targetWeightKg
        ? `, heading towards ${targetWeightKg} kg`
        : '';
      return {
        type: 'progress',
        title: 'Steady progress',
        message: `You're ${direction} ${Math.abs(change)} kg over the last ${days} days${target}.`,
        priority: 'low',
      };
    }
    if (!towards && Math.abs(change) >= 0.5) {
      return {
        type: 'progress',
        title: 'Weight moved the other way',
        message: `You're ${direction} ${Math.abs(change)} kg over the last ${days} days. Weight swings with water and salt, so look at the trend over a few weeks before changing anything.`,
        priority: 'medium',
      };
    }
    return null;
  }
}
