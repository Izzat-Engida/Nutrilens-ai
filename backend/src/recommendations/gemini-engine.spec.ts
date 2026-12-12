import type { GoogleGenAI } from '@google/genai';
import { GeminiRecommendationEngine, summarize } from './gemini-engine.js';
import type { TipSnapshot } from './recommendation-engine.js';
import { RuleBasedEngine } from './rule-based-engine.js';

const snapshot: TipSnapshot = {
  today: {
    date: '2026-12-10',
    calorie_goal: 1800,
    calories_consumed: 900,
    calories_remaining: 900,
    protein_goal: 110,
    protein_consumed: 40,
    protein_remaining: 70,
    carbs_goal: 200,
    carbs_consumed: 120,
    carbs_remaining: 80,
    fat_goal: 50,
    fat_consumed: 20,
    fat_remaining: 30,
  },
  mealsToday: 2,
  recent: { caloriesByMealType: { lunch: 9000, dinner: 6000 }, loggedDays: 12 },
  weighIns: [],
  goal: 'lose_weight',
  targetWeightKg: 62,
  recentFoods: ['Injera', 'Shiro wot'],
};

type Request = { contents: { parts: { text: string }[] }[] };

const clientAnswering = (answer: () => Promise<{ text?: string }>) => {
  const generateContent = vi.fn((_request: Request) => answer());
  return {
    client: { models: { generateContent } } as unknown as Pick<
      GoogleGenAI,
      'models'
    >,
    generateContent,
  };
};

describe('GeminiRecommendationEngine', () => {
  const rules = new RuleBasedEngine();

  it('returns the model’s tips, checked', async () => {
    const tip = {
      type: 'meal_suggestion',
      title: 'Room for a protein dinner',
      message: 'You have about 70 g of protein left. Tibs with gomen fits.',
      priority: 'medium',
    };
    const { client, generateContent } = clientAnswering(async () => ({
      text: JSON.stringify({ tips: [tip] }),
    }));
    const engine = new GeminiRecommendationEngine(client, 'model', rules);

    await expect(engine.generate(snapshot)).resolves.toEqual([tip]);
    const prompt = JSON.parse(
      generateContent.mock.calls[0]![0].contents[0]!.parts[0]!.text,
    );
    expect(prompt).toEqual(summarize(snapshot));
    expect(prompt.last_30_days.most_logged_foods).toEqual([
      'Injera',
      'Shiro wot',
    ]);
  });

  it.each([
    ['the model fails', async () => Promise.reject(new Error('503'))],
    ['the answer is not JSON', async () => ({ text: 'Sure! Here are…' })],
    [
      'a tip has an unknown type',
      async () => ({
        text: JSON.stringify({
          tips: [{ type: 'other', title: 'x', message: 'y', priority: 'low' }],
        }),
      }),
    ],
    ['there are no tips', async () => ({ text: '{"tips":[]}' })],
  ])('uses the rule-based tips when %s', async (_, answer) => {
    const { client } = clientAnswering(answer);
    const engine = new GeminiRecommendationEngine(client, 'model', rules);
    await expect(engine.generate(snapshot)).resolves.toEqual(
      rules.generate(snapshot),
    );
  });
});
