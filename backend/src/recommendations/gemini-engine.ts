import { Logger } from '@nestjs/common';
import type { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  RecommendationEngine,
  type TipDraft,
  type TipSnapshot,
} from './recommendation-engine.js';

const MAX_TIPS = 4;

/** Tip types the app knows how to label (it shows the type as a tag). */
export const TIP_TYPES = [
  'calories',
  'meal_suggestion',
  'meal_pattern',
  'progress',
  'habit',
  'hydration',
] as const;

const INSTRUCTIONS = `You write short, practical tips for NutriLens, a calorie and macro tracking app used by casual trackers, many of whom eat Ethiopian food every day.

You get a JSON summary of one user's logs: today's totals against their goals, how many meals they logged today, calories per meal type over the last 30 days, on how many of those days they logged anything, their weigh-ins, their goal, target weight, and the foods they log most.

Write ${MAX_TIPS} tips at most, fewer if there is little to say. Each tip:
- type: one of ${TIP_TYPES.join(', ')}.
- title: under 50 characters, sentence case, no emoji, no exclamation marks.
- message: one or two plain sentences (under 220 characters) that say what to do next. Use the user's real numbers where they help, rounded.
- priority: high only when today is clearly over the calorie goal; medium for something worth doing today; otherwise low.

Rules:
- Be specific to this user's data. No generic advice that would fit anyone.
- Calm, never judging: being over or under is information, not failure. No medical claims, no diagnoses, no supplements.
- Suggest real foods, Ethiopian ones where they fit (shiro, misir wot, gomen, tibs, ayib, kik alicha, injera in sensible portions), and the foods they already eat.
- Only mention weight trends when there are at least two weigh-ins.
- If nothing was logged today, one tip may encourage logging the next meal; don't comment on today's totals then.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    tips: {
      type: 'array',
      maxItems: MAX_TIPS,
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: [...TIP_TYPES] },
          title: { type: 'string' },
          message: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
        required: ['type', 'title', 'message', 'priority'],
      },
    },
  },
  required: ['tips'],
};

/** Checked again here: the schema is a strong hint, not a guarantee. */
const answer = z.object({
  tips: z
    .array(
      z.object({
        type: z.enum(TIP_TYPES),
        title: z.string().trim().min(1).max(80),
        message: z.string().trim().min(1).max(400),
        priority: z.enum(['low', 'medium', 'high']),
      }),
    )
    .max(MAX_TIPS),
});

/**
 * Tips written by Gemini from the user's own logs. Whenever the model is
 * busy, slow or answers badly, the rule-based tips are used instead, so
 * "refresh tips" always gives the user something.
 */
export class GeminiRecommendationEngine extends RecommendationEngine {
  private readonly logger = new Logger(GeminiRecommendationEngine.name);

  constructor(
    private readonly client: Pick<GoogleGenAI, 'models'>,
    private readonly model: string,
    private readonly fallback: RecommendationEngine,
  ) {
    super();
  }

  async generate(snapshot: TipSnapshot): Promise<TipDraft[]> {
    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents: [
          {
            role: 'user',
            parts: [{ text: JSON.stringify(summarize(snapshot)) }],
          },
        ],
        config: {
          systemInstruction: INSTRUCTIONS,
          responseMimeType: 'application/json',
          responseJsonSchema: RESPONSE_SCHEMA,
        },
      });
      if (!response.text) throw new Error('Gemini returned no answer.');
      const { tips } = answer.parse(JSON.parse(response.text));
      if (tips.length > 0) return tips;
      throw new Error('Gemini returned no tips.');
    } catch (error) {
      this.logger.warn('AI tips unavailable, using the rule-based tips', {
        error: error instanceof Error ? error.message.slice(0, 200) : error,
      });
      return this.fallback.generate(snapshot);
    }
  }
}

/** What the model sees: the snapshot in plain field names, nothing that identifies the user. */
export const summarize = (s: TipSnapshot) => ({
  today: {
    date: s.today.date,
    meals_logged: s.mealsToday,
    calories: {
      goal: s.today.calorie_goal,
      eaten: s.today.calories_consumed,
    },
    protein_g: { goal: s.today.protein_goal, eaten: s.today.protein_consumed },
    carbs_g: { goal: s.today.carbs_goal, eaten: s.today.carbs_consumed },
    fat_g: { goal: s.today.fat_goal, eaten: s.today.fat_consumed },
  },
  last_30_days: {
    days_with_logs: s.recent.loggedDays,
    calories_by_meal_type: s.recent.caloriesByMealType,
    most_logged_foods: s.recentFoods,
  },
  weigh_ins_kg: s.weighIns.map((w) => ({ date: w.date, kg: w.weightKg })),
  goal: s.goal,
  target_weight_kg: s.targetWeightKg,
});
