/**
 * `npm run seed`: (re)creates the demo account with a year of history, the
 * same data the app's mock backend shows, so the real API looks the same.
 *
 *   demo@nutrilens.app / password123
 *
 * Running it again resets the demo account (other accounts are untouched).
 * Refuses to run with NODE_ENV=production: a known password must never exist there.
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getDataSourceToken } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { AppModule } from '../app.module.js';
import { Food } from '../foods/food.entity.js';
import { nutritionForPortion } from '../foods/food.mapper.js';
import { MealItem } from '../meals/meal-item.entity.js';
import { Meal } from '../meals/meal.entity.js';
import { Profile } from '../profile/profile.entity.js';
import { RecommendationsService } from '../recommendations/recommendations.service.js';
import { addDays, localDate } from '../time/local-date.js';
import { WeightEntry } from '../tracking/weight-entry.entity.js';
import { UsersService } from '../users/users.service.js';

// Sign-in is Clerk's: the demo data is reached by signing in with this email
// (verified in Clerk). Set SEED_EMAIL to an address you can receive mail at.
const EMAIL = (process.env.SEED_EMAIL ?? 'demo@nutrilens.app')
  .trim()
  .toLowerCase();
const TIME_ZONE = 'Africa/Addis_Ababa';
/** Addis Ababa is UTC+3 all year (no daylight saving). */
const UTC_OFFSET = '+03:00';

type MealPlan = { type: string; hour: number; items: [string, number][] };

/** Ten days of meals, repeated through the year (as in the app's mock). */
const DEMO_DAYS: MealPlan[][] = [
  [
    { type: 'breakfast', hour: 8, items: [['Firfir', 220]] },
    {
      type: 'lunch',
      hour: 13,
      items: [
        ['Injera', 150],
        ['Shiro wot', 180],
      ],
    },
  ],
  [
    {
      type: 'breakfast',
      hour: 8,
      items: [
        ['Ful', 200],
        ['Dabo', 60],
      ],
    },
    {
      type: 'lunch',
      hour: 13,
      items: [
        ['Injera', 150],
        ['Misir wot', 150],
        ['Gomen', 100],
      ],
    },
    {
      type: 'dinner',
      hour: 19,
      items: [
        ['Tibs', 180],
        ['Injera', 120],
      ],
    },
  ],
  [
    { type: 'breakfast', hour: 7, items: [['Genfo', 250]] },
    { type: 'lunch', hour: 12, items: [['Beyaynetu', 400]] },
    { type: 'snack', hour: 16, items: [['Banana', 120]] },
    {
      type: 'dinner',
      hour: 20,
      items: [
        ['Doro wot', 200],
        ['Injera', 150],
      ],
    },
  ],
  [
    { type: 'breakfast', hour: 8, items: [['Chechebsa', 180]] },
    { type: 'lunch', hour: 13, items: [['Pasta (Ethiopian style)', 250]] },
    {
      type: 'dinner',
      hour: 19,
      items: [
        ['Kik alicha', 150],
        ['Injera', 150],
      ],
    },
  ],
  [
    {
      type: 'breakfast',
      hour: 8,
      items: [
        ['Omelette', 120],
        ['Bread', 60],
      ],
    },
    {
      type: 'lunch',
      hour: 13,
      items: [
        ['Injera', 150],
        ['Key wot', 180],
      ],
    },
    {
      type: 'dinner',
      hour: 19,
      items: [
        ['Atkilt wot', 150],
        ['Injera', 120],
      ],
    },
  ],
  [
    {
      type: 'lunch',
      hour: 13,
      items: [
        ['Kitfo', 150],
        ['Ayib', 60],
        ['Gomen', 80],
      ],
    },
    {
      type: 'dinner',
      hour: 19,
      items: [
        ['Misir wot', 150],
        ['Injera', 150],
      ],
    },
  ],
  [
    {
      type: 'breakfast',
      hour: 8,
      items: [
        ['Yogurt', 150],
        ['Banana', 120],
      ],
    },
    {
      type: 'lunch',
      hour: 13,
      items: [
        ['Grilled chicken', 150],
        ['Rice', 180],
        ['Salad', 120],
      ],
    },
    { type: 'snack', hour: 16, items: [['Sambusa', 80]] },
    {
      type: 'dinner',
      hour: 20,
      items: [
        ['Shiro wot', 180],
        ['Injera', 150],
      ],
    },
  ],
  [
    { type: 'breakfast', hour: 9, items: [['Pancakes', 150]] },
    {
      type: 'lunch',
      hour: 14,
      items: [
        ['Pizza', 250],
        ['Soft drink', 330],
      ],
    },
    { type: 'snack', hour: 17, items: [['Cake', 90]] },
    {
      type: 'dinner',
      hour: 20,
      items: [
        ['Tibs', 200],
        ['Injera', 150],
      ],
    },
  ],
  [
    {
      type: 'breakfast',
      hour: 7,
      items: [
        ['Boiled egg', 100],
        ['Dabo', 60],
      ],
    },
    {
      type: 'lunch',
      hour: 12,
      items: [
        ['Injera', 150],
        ['Atkilt wot', 150],
        ['Misir wot', 120],
      ],
    },
    { type: 'snack', hour: 16, items: [['Mango', 200]] },
    {
      type: 'dinner',
      hour: 19,
      items: [
        ['Fish', 160],
        ['Salad', 120],
      ],
    },
  ],
  [
    {
      type: 'breakfast',
      hour: 8,
      items: [
        ['Ful', 220],
        ['Bread', 60],
      ],
    },
    { type: 'lunch', hour: 13, items: [['Sandwich', 200]] },
    {
      type: 'dinner',
      hour: 19,
      items: [
        ['Doro wot', 180],
        ['Injera', 150],
        ['Ayib', 50],
      ],
    },
  ],
];

/** Today: breakfast, lunch and a snack (only the ones whose time has come). */
const DEMO_TODAY: MealPlan[] = [
  { type: 'breakfast', hour: 8, items: [['Firfir', 200]] },
  {
    type: 'lunch',
    hour: 13,
    items: [
      ['Injera', 150],
      ['Shiro wot', 180],
      ['Gomen', 80],
    ],
  },
  { type: 'snack', hour: 16, items: [['Banana', 120]] },
];

/** Days left empty so streaks look real: a few this month, then about one in nine. */
const SKIPPED = new Set([11, 19, 26]);
const isSkipped = (daysBack: number) =>
  SKIPPED.has(daysBack) || (daysBack > 30 && daysBack % 9 === 4);
const SEED_DAYS = 365;

const round1 = (value: number) => Math.round(value * 10) / 10;
const at = (day: string, hour: number, minute: number) =>
  new Date(
    `${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00${UTC_OFFSET}`,
  );

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to create the demo account in production.');
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const dataSource = app.get<DataSource>(getDataSourceToken());
    const users = app.get(UsersService, { strict: false });
    const recommendations = app.get(RecommendationsService, { strict: false });

    // Reset: remove the old demo account and everything that hangs off it.
    const existing = await users.findByEmail(EMAIL);
    if (existing) await users.remove(existing.id);

    const user = await users.create({
      email: EMAIL,
      fullName: 'Selam Tesfaye',
      timeZone: TIME_ZONE,
    });

    const foods = new Map(
      (await dataSource.getRepository(Food).find()).map((food) => [
        food.name,
        food,
      ]),
    );
    const now = new Date();
    const today = localDate(now, TIME_ZONE);
    const currentHour = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: TIME_ZONE,
        hour: '2-digit',
        hourCycle: 'h23',
      }).format(now),
    );

    // Meals: a year back, then today's so far.
    const plans: { day: string; plan: MealPlan; minute: number }[] = [];
    for (let daysBack = SEED_DAYS - 1; daysBack >= 1; daysBack--) {
      if (isSkipped(daysBack)) continue;
      const day = addDays(today, -daysBack);
      for (const plan of DEMO_DAYS[(daysBack - 1) % DEMO_DAYS.length]) {
        plans.push({ day, plan, minute: (daysBack * 7 + plan.hour) % 50 });
      }
    }
    DEMO_TODAY.forEach((plan, i) => {
      // Early in the day, pull today's meals earlier so the screens aren't empty.
      const hour = Math.min(
        plan.hour,
        Math.max(0, currentHour - (DEMO_TODAY.length - 1 - i)),
      );
      plans.push({ day: today, plan: { ...plan, hour }, minute: 5 });
    });

    await dataSource.transaction(async (manager) => {
      for (const { day, plan, minute } of plans) {
        const consumedAt = at(day, plan.hour, minute);
        const { id } = await manager.getRepository(Meal).save(
          manager.getRepository(Meal).create({
            userId: user.id,
            mealType: plan.type,
            consumedAt,
            localDate: day,
            notes: '',
            createdAt: consumedAt,
            updatedAt: consumedAt,
          }),
        );
        await manager.getRepository(MealItem).insert(
          plan.items.map(([name, grams]) => {
            const food = foods.get(name);
            if (!food)
              throw new Error(`Seed food "${name}" is not in the food table.`);
            return {
              mealId: id,
              foodName: food.name,
              quantity: grams,
              unit: 'g',
              ...nutritionForPortion(food, grams),
            };
          }),
        );
      }

      // Weekly weigh-ins for a year, drifting from about 74.8 kg to 68.4 kg with a little wobble.
      const WEEKS = 52;
      await manager.getRepository(WeightEntry).insert(
        Array.from({ length: WEEKS + 1 }, (_, index) => {
          const weeksBack = WEEKS - index;
          const wobble = weeksBack === 0 ? 0 : Math.sin(index * 1.7) * 0.3;
          const date = addDays(today, -weeksBack * 7);
          return {
            userId: user.id,
            date,
            weightKg: round1(68.4 + (weeksBack / WEEKS) * 6.4 + wobble),
            createdAt: at(date, 7, 30),
          };
        }),
      );

      await manager.getRepository(Profile).insert({
        userId: user.id,
        goal: 'lose_weight',
        gender: 'Female',
        age: 29,
        heightCm: 163,
        weightKg: 68.4,
        activityLevel: 'lightly_active',
        targetWeightKg: 62,
        pace: 'Steady',
        unitSystem: 'metric',
      });
    });

    await recommendations.generate(user, TIME_ZONE);
    console.log(
      `Demo data ready for ${EMAIL} (${plans.length} meals, 53 weigh-ins). Sign in with Clerk using that email to see it.`,
    );
  } finally {
    await app.close();
  }
}

await seed();
