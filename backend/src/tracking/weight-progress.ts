import type { WeightEntry } from './weight-entry.entity.js';

/** A weigh-in as the app reads it (`WeightEntry` in app/src/store/types.ts). */
export interface WeightEntryDto {
  id: number;
  weight_kg: number;
  date: string;
  created_at: string;
}

/** `WeightProgress` in app/src/store/types.ts. */
export interface WeightProgressDto {
  current_weight: number | null;
  starting_weight: number | null;
  lowest_weight: number | null;
  highest_weight: number | null;
  total_change: number | null;
  target_weight: number | null;
  target_progress_percent: number | null;
  entries_count: number;
  history: WeightEntryDto[];
}

const round1 = (value: number) => Math.round(value * 10) / 10;

export const toWeightEntryDto = (entry: WeightEntry): WeightEntryDto => ({
  id: entry.id,
  weight_kg: entry.weightKg,
  date: entry.date,
  created_at: entry.createdAt.toISOString(),
});

/**
 * Progress from the weigh-ins (oldest first) and the profile, with the mock's
 * rules: current is the latest weigh-in (else the profile's weight), and
 * progress is how much of the way from the first weigh-in to the target is
 * done, 0–100, whichever direction the target is (works for gaining too).
 */
export const toWeightProgress = (
  entries: WeightEntry[],
  profile: { weightKg: number; targetWeightKg: number } | null,
): WeightProgressDto => {
  const values = entries.map((entry) => entry.weightKg);
  const start = values[0] ?? null;
  const current = values.at(-1) ?? profile?.weightKg ?? null;
  const target = profile?.targetWeightKg ?? null;

  const progress =
    start !== null && current !== null && target !== null && start !== target
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((start - current) / (start - target)) * 100),
          ),
        )
      : null;

  return {
    current_weight: current,
    starting_weight: start,
    lowest_weight: values.length ? Math.min(...values) : null,
    highest_weight: values.length ? Math.max(...values) : null,
    total_change:
      start !== null && current !== null ? round1(current - start) : null,
    target_weight: target,
    target_progress_percent: progress,
    entries_count: entries.length,
    history: entries.map(toWeightEntryDto),
  };
};
