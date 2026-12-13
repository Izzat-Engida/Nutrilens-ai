import { type EntityManager, LessThanOrEqual, type Repository } from 'typeorm';
import { type DailyTargets, dailyTargetsFor } from './daily-targets.js';
import { Profile } from './profile.entity.js';
import { TargetSnapshot } from './target-snapshot.entity.js';

/**
 * Before any change was recorded. A user's first change also stores the
 * targets they had until then under this day, so older days keep them.
 */
export const BEFORE_HISTORY = '0001-01-01';

export const targetsOf = (profile: Profile | null): DailyTargets =>
  dailyTargetsFor(
    profile && {
      goal: profile.goal,
      gender: profile.gender,
      age: profile.age,
      height_cm: profile.heightCm,
      weight_kg: profile.weightKg,
      activity_level: profile.activityLevel,
      pace: profile.pace,
    },
  );

const sameTargets = (a: DailyTargets, b: DailyTargets) =>
  a.calories === b.calories &&
  a.protein === b.protein &&
  a.carbs === b.carbs &&
  a.fat === b.fat;

/**
 * Records the targets of the profile as it is now, from `today` on. Call it
 * inside the transaction that changed the profile, with the profile as it was
 * before (null when it didn't exist), so a user's first change keeps the
 * earlier targets for earlier days.
 */
export async function recordTargets(
  manager: EntityManager,
  userId: number,
  today: string,
  before: Profile | null,
) {
  const repo = manager.getRepository(TargetSnapshot);
  const after = targetsOf(
    await manager.getRepository(Profile).findOneBy({ userId }),
  );

  const latest = await repo.findOne({
    where: { userId, fromDate: LessThanOrEqual(today) },
    order: { fromDate: 'DESC' },
  });
  if (!latest && before) {
    const earlier = targetsOf(before);
    if (sameTargets(earlier, after)) return;
    await repo.insert({ userId, fromDate: BEFORE_HISTORY, ...earlier });
  }
  if (latest && latest.fromDate !== today && sameTargets(latest, after)) {
    return;
  }
  await repo.upsert({ userId, fromDate: today, ...after }, [
    'userId',
    'fromDate',
  ]);
}

/**
 * The targets for each day from `from` to `to`: the latest change on or before
 * the day. Days before the first recorded change get the earliest targets
 * known, and a user with no history gets the current profile's targets.
 */
export async function targetsByDay(
  snapshots: Repository<TargetSnapshot>,
  profiles: Repository<Profile>,
  userId: number,
): Promise<(day: string) => DailyTargets> {
  const rows = await snapshots.find({
    where: { userId },
    order: { fromDate: 'ASC' },
  });
  if (rows.length === 0) {
    const current = targetsOf(await profiles.findOneBy({ userId }));
    return () => current;
  }
  const pick = ({ calories, protein, carbs, fat }: TargetSnapshot) => ({
    calories,
    protein,
    carbs,
    fat,
  });
  return (day) => {
    let found = rows[0];
    for (const row of rows) {
      if (row.fromDate > day) break;
      found = row;
    }
    return pick(found);
  };
}
