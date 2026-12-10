/**
 * Local mock backend.
 *
 * The app is frontend-only for now: the real API is being rebuilt in NestJS.
 * This module answers the same routes and returns the same response shapes the
 * RTK Query endpoints expect, so screens behave as if a server were there.
 * Data is kept in memory and saved to AsyncStorage so it survives reloads.
 *
 * When the NestJS API is ready, swap `mockBaseQuery` for `fetchBaseQuery` in
 * store/api/apiSlice.ts. Nothing else needs to change if the NestJS routes keep
 * these shapes.
 *
 * Demo account: demo@nutrilens.app / password123
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { DailyNutrition, FoodAnalysis, Meal, MealItem, Recommendation, WeightEntry } from '../types';
import type { ProfileData } from '../onboarding/profileApi';
import { FOODS } from '../utils/foodNutrition';

// Bump the version when the demo seed changes so existing installs pick it up.
const STORAGE_KEY = 'nutrilens.mockdb.v4';
const LATENCY_MS = 350;

type MockUser = { id: number; email: string; first_name: string; last_name: string; password: string };

type MockDb = {
  nextId: number;
  users: MockUser[];
  profiles: Record<number, ProfileData>;
  meals: Record<number, Meal[]>;
  weights: Record<number, WeightEntry[]>;
  recommendations: Record<number, Recommendation[]>;
  analyses: Record<number, FoodAnalysis[]>;
};

type Result = { data: unknown } | { error: FetchBaseQueryError };

// ---------------------------------------------------------------- helpers

const ok = (data: unknown): Result => ({ data });
const fail = (status: number, data: unknown = {}): Result => ({ error: { status, data } });
const now = () => new Date().toISOString();
const dayOf = (iso: string) => iso.slice(0, 10);
const num = (value: unknown) => {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const round1 = (value: number) => Math.round(value * 10) / 10;
const daysAgoDate = (count: number, hour = 12) => {
  const date = new Date();
  date.setDate(date.getDate() - count);
  date.setHours(hour, Math.floor(Math.random() * 50), 0, 0);
  return date;
};

// ---------------------------------------------------------------- goals

const ACTIVITY_FACTOR: Record<string, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  active: 1.55,
  very_active: 1.725,
};
const PACE_KCAL: Record<string, number> = { Easy: 250, Steady: 500, Fast: 750 };

/** Daily targets from the profile (Mifflin-St Jeor + activity + goal). */
const goalsFor = (profile?: ProfileData) => {
  if (!profile) return { calories: 2000, protein: 100, carbs: 250, fat: 65 };
  const weight = num(profile.weight_kg);
  const sexOffset = profile.gender?.toLowerCase().startsWith('m') ? 5 : -161;
  const bmr = 10 * weight + 6.25 * num(profile.height_cm) - 5 * num(profile.age) + sexOffset;
  const tdee = bmr * (ACTIVITY_FACTOR[profile.activity_level] ?? 1.375);
  const delta = PACE_KCAL[profile.pace] ?? 500;
  const adjust =
    profile.goal === 'lose_weight' ? -delta : profile.goal === 'gain_weight' ? delta : profile.goal === 'build_muscle' ? 250 : 0;
  const calories = Math.max(1200, Math.round((tdee + adjust) / 10) * 10);
  const protein = Math.round(weight * (profile.goal === 'build_muscle' ? 2 : 1.6));
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, carbs, fat };
};

const totalsFor = (meals: Meal[]) =>
  meals.reduce(
    (sum, meal) => {
      meal.items.forEach((item) => {
        sum.calories += num(item.calories);
        sum.protein += num(item.protein);
        sum.carbs += num(item.carbohydrates);
        sum.fat += num(item.fat);
      });
      return sum;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

const dailyFor = (db: MockDb, userId: number, date: string): DailyNutrition => {
  const goals = goalsFor(db.profiles[userId]);
  const totals = totalsFor((db.meals[userId] ?? []).filter((meal) => dayOf(meal.consumed_at) === date));
  return {
    date,
    calorie_goal: goals.calories,
    calories_consumed: Math.round(totals.calories),
    calories_remaining: Math.round(goals.calories - totals.calories),
    protein_goal: goals.protein,
    protein_consumed: round1(totals.protein),
    protein_remaining: round1(goals.protein - totals.protein),
    carbs_goal: goals.carbs,
    carbs_consumed: round1(totals.carbs),
    carbs_remaining: round1(goals.carbs - totals.carbs),
    fat_goal: goals.fat,
    fat_consumed: round1(totals.fat),
    fat_remaining: round1(goals.fat - totals.fat),
  };
};

// ---------------------------------------------------------------- seed data

const itemFor = (name: string, grams: number): Omit<MealItem, 'id'> => {
  const food = FOODS.find((entry) => entry.name === name) ?? FOODS[0];
  const factor = grams / 100;
  return {
    food_name: food.name,
    quantity: grams,
    unit: 'g',
    calories: Math.round(food.calories * factor),
    protein: round1(food.protein * factor),
    carbohydrates: round1(food.carbs * factor),
    fat: round1(food.fat * factor),
  };
};

const DEMO_DAYS: { type: Meal['meal_type']; hour: number; items: [string, number][] }[][] = [
  [
    { type: 'breakfast', hour: 8, items: [['Firfir', 220]] },
    { type: 'lunch', hour: 13, items: [['Injera', 150], ['Shiro wot', 180]] },
  ],
  [
    { type: 'breakfast', hour: 8, items: [['Ful', 200], ['Dabo', 60]] },
    { type: 'lunch', hour: 13, items: [['Injera', 150], ['Misir wot', 150], ['Gomen', 100]] },
    { type: 'dinner', hour: 19, items: [['Tibs', 180], ['Injera', 120]] },
  ],
  [
    { type: 'breakfast', hour: 7, items: [['Genfo', 250]] },
    { type: 'lunch', hour: 12, items: [['Beyaynetu', 400]] },
    { type: 'snack', hour: 16, items: [['Banana', 120]] },
    { type: 'dinner', hour: 20, items: [['Doro wot', 200], ['Injera', 150]] },
  ],
  [
    { type: 'breakfast', hour: 8, items: [['Chechebsa', 180]] },
    { type: 'lunch', hour: 13, items: [['Pasta (Ethiopian style)', 250]] },
    { type: 'dinner', hour: 19, items: [['Kik alicha', 150], ['Injera', 150]] },
  ],
  [
    { type: 'breakfast', hour: 8, items: [['Omelette', 120], ['Bread', 60]] },
    { type: 'lunch', hour: 13, items: [['Injera', 150], ['Key wot', 180]] },
    { type: 'dinner', hour: 19, items: [['Atkilt wot', 150], ['Injera', 120]] },
  ],
  [
    { type: 'lunch', hour: 13, items: [['Kitfo', 150], ['Ayib', 60], ['Gomen', 80]] },
    { type: 'dinner', hour: 19, items: [['Misir wot', 150], ['Injera', 150]] },
  ],
  [
    { type: 'breakfast', hour: 8, items: [['Yogurt', 150], ['Banana', 120]] },
    { type: 'lunch', hour: 13, items: [['Grilled chicken', 150], ['Rice', 180], ['Salad', 120]] },
    { type: 'snack', hour: 16, items: [['Sambusa', 80]] },
    { type: 'dinner', hour: 20, items: [['Shiro wot', 180], ['Injera', 150]] },
  ],
  [
    { type: 'breakfast', hour: 9, items: [['Pancakes', 150]] },
    { type: 'lunch', hour: 14, items: [['Pizza', 250], ['Soft drink', 330]] },
    { type: 'snack', hour: 17, items: [['Cake', 90]] },
    { type: 'dinner', hour: 20, items: [['Tibs', 200], ['Injera', 150]] },
  ],
  [
    { type: 'breakfast', hour: 7, items: [['Boiled egg', 100], ['Dabo', 60]] },
    { type: 'lunch', hour: 12, items: [['Injera', 150], ['Atkilt wot', 150], ['Misir wot', 120]] },
    { type: 'snack', hour: 16, items: [['Mango', 200]] },
    { type: 'dinner', hour: 19, items: [['Fish', 160], ['Salad', 120]] },
  ],
  [
    { type: 'breakfast', hour: 8, items: [['Ful', 220], ['Bread', 60]] },
    { type: 'lunch', hour: 13, items: [['Sandwich', 200]] },
    { type: 'dinner', hour: 19, items: [['Doro wot', 180], ['Injera', 150], ['Ayib', 50]] },
  ],
];

/** Today's demo meals (breakfast, lunch, a snack). */
const DEMO_TODAY: { type: Meal['meal_type']; hour: number; items: [string, number][] }[] = [
  { type: 'breakfast', hour: 8, items: [['Firfir', 200]] },
  { type: 'lunch', hour: 13, items: [['Injera', 150], ['Shiro wot', 180], ['Gomen', 80]] },
  { type: 'snack', hour: 16, items: [['Banana', 120]] },
];

/** Past days left empty, so "days logged" and streaks look realistic. */
const SKIPPED_DAYS = new Set([11, 19, 26]);
const SEED_DAYS = 30;

const seed = (): MockDb => {
  const db: MockDb = { nextId: 1000, users: [], profiles: {}, meals: {}, weights: {}, recommendations: {}, analyses: {} };
  const userId = 1;
  db.users.push({ id: userId, email: 'demo@nutrilens.app', first_name: 'Selam', last_name: 'Tesfaye', password: 'password123' });
  db.profiles[userId] = {
    goal: 'lose_weight',
    gender: 'Female',
    age: 29,
    height_cm: 163,
    weight_kg: 68.4,
    activity_level: 'lightly_active',
    target_weight_kg: 62,
    pace: 'Steady',
    unit_system: 'metric',
  };

  // A month of history, plus whatever of today's meals have already "happened".
  const toMeal = (meal: (typeof DEMO_TODAY)[number], daysBack: number): Meal => {
    const at = daysAgoDate(daysBack, meal.hour).toISOString();
    return {
      id: db.nextId++,
      meal_type: meal.type,
      consumed_at: at,
      notes: '',
      items: meal.items.map(([name, grams]) => ({ id: db.nextId++, ...itemFor(name, grams) })),
      created_at: at,
      updated_at: at,
    };
  };
  const currentHour = new Date().getHours();
  const past = Array.from({ length: SEED_DAYS - 1 }, (_, i) => i + 1)
    .filter((daysBack) => !SKIPPED_DAYS.has(daysBack))
    .flatMap((daysBack) => DEMO_DAYS[(daysBack - 1) % DEMO_DAYS.length].map((meal) => toMeal(meal, daysBack)));
  // Today's demo meals are always present so the UI is full; early in the day their times are pulled earlier.
  const today = DEMO_TODAY.map((meal, i) =>
    toMeal({ ...meal, hour: Math.min(meal.hour, Math.max(0, currentHour - (DEMO_TODAY.length - 1 - i))) }, 0),
  );
  db.meals[userId] = [...past, ...today];

  // A weigh-in every three days, drifting down towards the target.
  const weights = [70.6, 70.5, 70.1, 69.9, 69.8, 69.4, 69.3, 69.0, 68.7, 68.4];
  db.weights[userId] = weights.map((weight, index) => {
    const date = daysAgoDate((weights.length - 1 - index) * 3).toISOString();
    return { id: db.nextId++, weight_kg: weight, date: dayOf(date), created_at: date };
  });

  const tipAt = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
  db.recommendations[userId] = [
    {
      id: db.nextId++,
      type: 'macro_balance',
      title: 'Protein is running low today',
      message: 'You have about 50 g of protein left. A portion of tibs or a side of ayib at dinner would cover most of it.',
      priority: 'high',
      is_read: false,
      created_at: tipAt(2),
      expires_at: null,
    },
    {
      id: db.nextId++,
      type: 'meal_pattern',
      title: 'Lunch is your biggest meal',
      message: 'Over the last month lunch made up about 40% of your calories and snacks only 3%. A small planned afternoon snack can keep you from arriving at dinner very hungry.',
      priority: 'medium',
      is_read: false,
      created_at: tipAt(20),
      expires_at: null,
    },
    {
      id: db.nextId++,
      type: 'progress',
      title: 'Steady progress',
      message: "You're down 2.2 kg this month, right in line with a steady pace towards 62 kg.",
      priority: 'low',
      is_read: true,
      created_at: tipAt(70),
      expires_at: null,
    },
  ];
  db.analyses[userId] = [];
  return db;
};

// ---------------------------------------------------------------- storage

let dbPromise: Promise<MockDb> | null = null;

const loadDb = () => {
  dbPromise ??= AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => (raw ? (JSON.parse(raw) as MockDb) : seed()))
    .catch(() => seed());
  return dbPromise;
};

const saveDb = (db: MockDb) => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(db)).catch(() => undefined);

/** Wipes all mock data and restores the demo account. */
export const resetMockBackend = async () => {
  const db = seed();
  dbPromise = Promise.resolve(db);
  await saveDb(db);
};

// ---------------------------------------------------------------- auth

const tokenFor = (userId: number) => ({ access: `mock-access-${userId}`, refresh: `mock-refresh-${userId}` });
const userIdFromToken = (token: string | null | undefined) => {
  const match = token?.match(/^mock-access-(\d+)$/);
  return match ? Number(match[1]) : null;
};
const publicUser = (user: MockUser) => ({ id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name });
const splitName = (full: string) => {
  const parts = full.trim().split(/\s+/);
  return { first_name: parts[0] ?? '', last_name: parts.slice(1).join(' ') };
};

// ---------------------------------------------------------------- tips

const TIP_PROTEIN = ['Tibs', 'Misir wot', 'Ayib', 'Kik alicha', 'Boiled egg'];

const generateTips = (db: MockDb, userId: number): Recommendation[] => {
  const today = dailyFor(db, userId, dayOf(now()));
  const todaysMeals = (db.meals[userId] ?? []).filter((meal) => dayOf(meal.consumed_at) === today.date);
  const make = (type: string, title: string, message: string, priority: Recommendation['priority']): Recommendation => ({
    id: db.nextId++,
    type,
    title,
    message,
    priority,
    is_read: false,
    created_at: now(),
    expires_at: null,
  });

  const tips: Recommendation[] = [];
  if (todaysMeals.length === 0) {
    tips.push(make('habit', 'Start with breakfast', 'Logging your first meal early makes the rest of the day easier to plan. A photo is enough.', 'medium'));
  }
  if (today.calories_remaining < 0) {
    tips.push(
      make('calories', 'A little over today', `You're about ${Math.abs(today.calories_remaining)} kcal over. A lighter dinner like gomen or atkilt wot with less injera evens it out.`, 'high'),
    );
  } else if (today.calories_remaining > 0 && todaysMeals.length > 0) {
    tips.push(make('calories', `${today.calories_remaining} kcal left today`, 'Plenty of room for a full dinner. One injera with a lentil or vegetable wot fits well.', 'low'));
  }
  if (today.protein_remaining > 25) {
    const pick = TIP_PROTEIN[Math.floor(Math.random() * TIP_PROTEIN.length)];
    tips.push(make('meal_suggestion', 'Add some protein', `You still need about ${Math.round(today.protein_remaining)} g of protein. ${pick} is an easy way to get there.`, 'medium'));
  }
  tips.push(make('hydration', 'Water with your coffee', 'If you have buna in the afternoon, a glass of water alongside it helps with hunger later.', 'low'));
  return tips;
};

// ---------------------------------------------------------------- scans

/** Pretend classifier: a likely dish plus a few alternatives. */
const fakePredictions = () => {
  const ethiopian = FOODS.filter((food) => food.ethiopian);
  const shuffled = [...ethiopian].sort(() => Math.random() - 0.5);
  const top = 0.45 + Math.random() * 0.45;
  return shuffled.slice(0, 4).map((food, index) => ({
    label: food.name,
    confidence: round1((index === 0 ? top : (1 - top) / (index + 1)) * 100) / 100,
  }));
};

// ---------------------------------------------------------------- router

type Request = { method: string; path: string; params: Record<string, string>; body: any; userId: number | null };

const route = (db: MockDb, req: Request): { result: Result; changed: boolean } => {
  const { method, path, body, params } = req;
  const read = (result: Result) => ({ result, changed: false });
  const write = (result: Result) => ({ result, changed: true });

  // Public routes
  if (method === 'POST' && path === '/api/accounts/login/') {
    const user = db.users.find((u) => u.email.toLowerCase() === String(body?.email ?? '').toLowerCase());
    if (!user || user.password !== body?.password) return read(fail(401, { detail: 'Invalid email or password.' }));
    return read(ok({ message: 'Login successful', tokens: tokenFor(user.id), user: publicUser(user) }));
  }
  if (method === 'POST' && path === '/api/accounts/register/') {
    const email = String(body?.email ?? '').trim();
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return read(fail(400, { email: ['An account with this email already exists. Sign in instead.'] }));
    }
    const user: MockUser = { id: db.nextId++, email, password: String(body?.password ?? ''), ...splitName(String(body?.full_name ?? '')) };
    db.users.push(user);
    db.meals[user.id] = [];
    db.weights[user.id] = [];
    db.recommendations[user.id] = [];
    db.analyses[user.id] = [];
    return write(ok({ message: 'Account created', user: publicUser(user) }));
  }
  if (method === 'POST' && path === '/api/accounts/password-reset/') {
    return read(ok({ message: 'If an account exists for this email, a reset link has been sent.' }));
  }
  if (method === 'POST' && path === '/api/accounts/password-reset/confirm/') {
    return read(ok({ message: 'Password updated.' }));
  }

  // Everything below needs a signed-in user
  const userId = req.userId;
  const user = db.users.find((u) => u.id === userId);
  if (!user || userId === null) return read(fail(401, { detail: 'Not signed in.' }));

  // Account
  if (path === '/api/accounts/account/') {
    if (method === 'PUT') {
      if (body?.email) user.email = String(body.email).trim();
      if (body?.full_name) Object.assign(user, splitName(String(body.full_name)));
      return write(ok({ message: 'Account updated', user: { id: user.id, full_name: `${user.first_name} ${user.last_name}`.trim(), email: user.email } }));
    }
    if (method === 'DELETE') {
      db.users = db.users.filter((u) => u.id !== userId);
      return write(ok(null));
    }
  }

  // Profile
  if (path === '/api/accounts/profile/') {
    const profile = db.profiles[userId];
    if (method === 'GET') return read(profile ? ok(profile) : fail(404, { detail: 'Profile not found.' }));
    if (method === 'POST' || method === 'PUT') {
      if (method === 'PUT' && !profile) return read(fail(404, { detail: 'Profile not found.' }));
      const next = { ...(profile ?? {}), ...body } as ProfileData;
      db.profiles[userId] = next;
      const weightChanged = body?.weight_kg !== undefined && num(body.weight_kg) !== num(profile?.weight_kg);
      if (weightChanged || method === 'POST') {
        const today = dayOf(now());
        const entries = (db.weights[userId] ??= []).filter((entry) => entry.date !== today);
        entries.push({ id: db.nextId++, weight_kg: num(next.weight_kg), date: today, created_at: now() });
        db.weights[userId] = entries;
      }
      return write(ok({ message: 'Profile saved', profile: next }));
    }
  }

  // Meals
  const mealMatch = path.match(/^\/api\/meals\/(\d+)\/$/);
  const meals = (db.meals[userId] ??= []);
  if (path === '/api/meals/') {
    if (method === 'GET') {
      const list = meals
        .filter((meal) => {
          const day = dayOf(meal.consumed_at);
          if (params.date) return day === params.date;
          if (params.from && day < params.from) return false;
          if (params.to && day > params.to) return false;
          return true;
        })
        .sort((a, b) => b.consumed_at.localeCompare(a.consumed_at));
      return read(ok(list));
    }
    if (method === 'POST') {
      if (!Array.isArray(body?.items) || body.items.length === 0) return read(fail(400, { items: ['Add at least one food.'] }));
      const at = body.consumed_at ?? now();
      const meal: Meal = {
        id: db.nextId++,
        meal_type: body.meal_type,
        consumed_at: at,
        notes: body.notes ?? '',
        items: body.items.map((item: Omit<MealItem, 'id'>) => ({ id: db.nextId++, ...item })),
        created_at: now(),
        updated_at: now(),
      };
      meals.push(meal);
      return write(ok(meal));
    }
  }
  if (mealMatch) {
    const meal = meals.find((m) => m.id === Number(mealMatch[1]));
    if (!meal) return read(fail(404, { detail: 'Meal not found.' }));
    if (method === 'GET') return read(ok(meal));
    if (method === 'PUT') {
      Object.assign(meal, body, { updated_at: now() });
      if (Array.isArray(body?.items)) meal.items = body.items.map((item: Omit<MealItem, 'id'>) => ({ id: db.nextId++, ...item }));
      return write(ok(meal));
    }
    if (method === 'DELETE') {
      db.meals[userId] = meals.filter((m) => m.id !== meal.id);
      return write(ok(null));
    }
  }

  // Nutrition
  if (method === 'GET' && (path === '/api/nutrition/daily/' || path === '/api/nutrition/summary/')) {
    return read(ok(dailyFor(db, userId, params.date ?? dayOf(now()))));
  }
  if (method === 'GET' && path === '/api/nutrition/history/') {
    // Oldest first. Honours from/to (YYYY-MM-DD), defaulting to the last 7 days; capped at 90.
    const to = params.to ?? dayOf(now());
    const from = params.from ?? dayOf(daysAgoDate(6).toISOString());
    const days: string[] = [];
    for (let cursor = new Date(`${from}T12:00:00`); dayOf(cursor.toISOString()) <= to && days.length < 90; cursor.setDate(cursor.getDate() + 1)) {
      days.push(dayOf(cursor.toISOString()));
    }
    return read(ok(days.map((day) => dailyFor(db, userId, day))));
  }

  // Weight tracking
  const weights = (db.weights[userId] ??= []);
  const weightMatch = path.match(/^\/api\/tracking\/weight\/(\d+)\/$/);
  if (path === '/api/tracking/weight/') {
    if (method === 'GET') return read(ok([...weights].sort((a, b) => b.date.localeCompare(a.date))));
    if (method === 'POST') {
      const entry: WeightEntry = { id: db.nextId++, weight_kg: num(body?.weight_kg), date: body?.date ?? dayOf(now()), created_at: now() };
      weights.push(entry);
      if (db.profiles[userId]) db.profiles[userId].weight_kg = num(entry.weight_kg);
      return write(ok(entry));
    }
  }
  if (weightMatch) {
    const entry = weights.find((w) => w.id === Number(weightMatch[1]));
    if (!entry) return read(fail(404, { detail: 'Entry not found.' }));
    if (method === 'PATCH') {
      Object.assign(entry, body);
      return write(ok(entry));
    }
    if (method === 'DELETE') {
      db.weights[userId] = weights.filter((w) => w.id !== entry.id);
      return write(ok(null));
    }
  }
  if (method === 'GET' && path === '/api/tracking/progress/') {
    const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
    const values = sorted.map((w) => num(w.weight_kg));
    const target = num(db.profiles[userId]?.target_weight_kg) || null;
    const start = values[0] ?? null;
    const current = values[values.length - 1] ?? num(db.profiles[userId]?.weight_kg) ?? null;
    const progress =
      start !== null && target !== null && current !== null && start !== target
        ? Math.max(0, Math.min(100, Math.round(((start - current) / (start - target)) * 100)))
        : null;
    return read(
      ok({
        current_weight: current,
        starting_weight: start,
        lowest_weight: values.length ? Math.min(...values) : null,
        highest_weight: values.length ? Math.max(...values) : null,
        total_change: start !== null && current !== null ? round1(current - start) : null,
        target_weight: target,
        target_progress_percent: progress,
        entries_count: sorted.length,
        history: sorted,
      }),
    );
  }

  // Recommendations
  const tips = (db.recommendations[userId] ??= []);
  const readMatch = path.match(/^\/api\/recommendations\/(\d+)\/read\/$/);
  if (method === 'GET' && path === '/api/recommendations/') return read(ok([...tips].sort((a, b) => b.created_at.localeCompare(a.created_at))));
  if (method === 'POST' && path === '/api/recommendations/generate/') {
    const fresh = generateTips(db, userId);
    db.recommendations[userId] = fresh;
    return write(ok(fresh));
  }
  if (method === 'PATCH' && readMatch) {
    const tip = tips.find((t) => t.id === Number(readMatch[1]));
    if (!tip) return read(fail(404, { detail: 'Tip not found.' }));
    tip.is_read = body?.is_read ?? true;
    return write(ok(tip));
  }

  // Food analysis
  const analyses = (db.analyses[userId] ??= []);
  const analysisMatch = path.match(/^\/api\/food-analysis\/history\/(\d+)\/$/);
  const confirmMatch = path.match(/^\/api\/food-analysis\/(\d+)\/confirm\/$/);
  if (method === 'POST' && path === '/api/food-analysis/analyze/') {
    const predictions = fakePredictions();
    const analysis: FoodAnalysis = {
      id: db.nextId++,
      status: 'completed',
      predictions,
      detected_food: predictions[0].label,
      confidence: predictions[0].confidence,
      estimated_portion_grams: null,
      nutrition: null,
      created_at: now(),
    };
    analyses.push(analysis);
    return write(ok(analysis));
  }
  if (method === 'GET' && path === '/api/food-analysis/history/') return read(ok([...analyses].reverse()));
  if (method === 'GET' && analysisMatch) {
    const found = analyses.find((a) => a.id === Number(analysisMatch[1]));
    return read(found ? ok(found) : fail(404, { detail: 'Not found.' }));
  }
  if (method === 'POST' && confirmMatch) {
    const found = analyses.find((a) => a.id === Number(confirmMatch[1]));
    if (!found) return read(fail(404, { detail: 'Not found.' }));
    Object.assign(found, body, { status: 'confirmed' });
    return write(ok(found));
  }

  return read(fail(404, { detail: `No mock route for ${method} ${path}` }));
};

// ---------------------------------------------------------------- entry point

const normalize = (args: string | FetchArgs) => {
  const fetchArgs: FetchArgs = typeof args === 'string' ? { url: args } : args;
  const [rawPath, query = ''] = fetchArgs.url.split('?');
  const params: Record<string, string> = {};
  new URLSearchParams(query).forEach((value, key) => {
    params[key] = value;
  });
  Object.entries((fetchArgs.params as Record<string, unknown>) ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) params[key] = String(value);
  });
  const path = rawPath.endsWith('/') ? rawPath : `${rawPath}/`;
  return { method: (fetchArgs.method ?? 'GET').toUpperCase(), path, params, body: fetchArgs.body };
};

/** Answers an API request locally, with a short delay like a real network. */
export const handleMockRequest = async (args: string | FetchArgs, accessToken: string | null | undefined): Promise<Result> => {
  const db = await loadDb();
  await new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
  const request = { ...normalize(args), userId: userIdFromToken(accessToken) };
  const { result, changed } = route(db, request);
  if (changed) await saveDb(db);
  // Hand back copies so callers can't mutate the store.
  return 'data' in result ? { data: result.data === undefined ? null : JSON.parse(JSON.stringify(result.data ?? null)) } : result;
};
