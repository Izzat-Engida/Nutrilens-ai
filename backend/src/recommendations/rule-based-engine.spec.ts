import type { DailyNutritionDto } from '../nutrition/daily-nutrition.js';
import type { TipSnapshot } from './recommendation-engine.js';
import { RuleBasedEngine } from './rule-based-engine.js';

const day = (over: Partial<DailyNutritionDto> = {}): DailyNutritionDto => ({
  date: '2026-12-10',
  calorie_goal: 1420,
  calories_consumed: 0,
  calories_remaining: 1420,
  protein_goal: 109,
  protein_consumed: 0,
  protein_remaining: 109,
  carbs_goal: 150,
  carbs_consumed: 0,
  carbs_remaining: 150,
  fat_goal: 39,
  fat_consumed: 0,
  fat_remaining: 39,
  ...over,
});

const snapshot = (over: Partial<TipSnapshot> = {}): TipSnapshot => ({
  today: day(),
  mealsToday: 0,
  recent: { caloriesByMealType: {}, loggedDays: 0 },
  weighIns: [],
  goal: 'lose_weight',
  targetWeightKg: 62,
  recentFoods: [],
  ...over,
});

const engine = new RuleBasedEngine();
const types = (s: TipSnapshot) => engine.generate(s).map((tip) => tip.type);

describe('RuleBasedEngine', () => {
  it('nudges a first log on an empty day', () => {
    expect(types(snapshot())).toEqual(['habit', 'hydration']);
  });

  it('says how much is left, with the right wording for a little or a lot', () => {
    const lots = engine.generate(
      snapshot({
        mealsToday: 1,
        today: day({ calories_remaining: 820, protein_remaining: 20 }),
      }),
    );
    expect(lots[0]).toMatchObject({
      type: 'calories',
      title: '820 kcal left today',
      priority: 'low',
    });

    const little = engine.generate(
      snapshot({
        mealsToday: 2,
        today: day({ calories_remaining: 60, protein_remaining: 20 }),
      }),
    );
    expect(little[0]).toMatchObject({ title: 'Nearly at your goal' });
    expect(little[0].message).toContain('60 kcal');
  });

  it('flags going over as high priority, calmly', () => {
    const [tip] = engine.generate(
      snapshot({
        mealsToday: 3,
        today: day({ calories_remaining: -180, protein_remaining: 0 }),
      }),
    );
    expect(tip).toMatchObject({
      type: 'calories',
      title: 'A little over today',
      priority: 'high',
    });
    expect(tip.message).toContain('180 kcal over');
  });

  it('suggests a protein food when far short, the same one all day', () => {
    const s = snapshot({
      mealsToday: 1,
      today: day({ calories_remaining: 900, protein_remaining: 52.4 }),
    });
    const tip = engine.generate(s).find((t) => t.type === 'meal_suggestion');
    expect(tip?.message).toMatch(
      /^You still need about 52 g of protein\. .+ is an easy way to get there\.$/,
    );
    expect(engine.generate(s)).toEqual(engine.generate(s));
  });

  it('spots one meal carrying the day after a week of logging', () => {
    const recent = {
      caloriesByMealType: {
        breakfast: 6000,
        lunch: 14000,
        dinner: 12000,
        snack: 1000,
      },
      loggedDays: 20,
    };
    const tip = engine
      .generate(snapshot({ recent }))
      .find((t) => t.type === 'meal_pattern');
    expect(tip).toMatchObject({ title: 'Lunch is your biggest meal' });
    expect(tip?.message).toContain('about 42%');
    expect(tip?.message).toContain('snacks only 3%');

    expect(
      types(snapshot({ recent: { ...recent, loggedDays: 5 } })),
    ).not.toContain('meal_pattern');
  });

  it('reads the weight trend against the goal', () => {
    const towards = engine.generate(
      snapshot({
        weighIns: [
          { date: '2026-11-12', weightKg: 70.6 },
          { date: '2026-12-10', weightKg: 68.4 },
        ],
      }),
    );
    expect(towards.find((t) => t.type === 'progress')).toMatchObject({
      title: 'Steady progress',
      message:
        "You're down 2.2 kg over the last 28 days, heading towards 62 kg.",
    });

    const away = engine
      .generate(
        snapshot({
          weighIns: [
            { date: '2026-11-12', weightKg: 68 },
            { date: '2026-12-10', weightKg: 69 },
          ],
        }),
      )
      .find((t) => t.type === 'progress');
    expect(away).toMatchObject({
      title: 'Weight moved the other way',
      priority: 'medium',
    });

    expect(
      types(snapshot({ goal: 'maintain_weight', weighIns: [] })),
    ).not.toContain('progress');
  });
});
