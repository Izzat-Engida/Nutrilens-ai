import type { WeightEntry } from './weight-entry.entity.js';
import { toWeightProgress } from './weight-progress.js';

const entries = (...weights: number[]) =>
  weights.map(
    (weightKg, i) =>
      ({
        id: i + 1,
        userId: 1,
        weightKg,
        date: `2026-12-0${i + 1}`,
        createdAt: new Date('2026-12-01T00:00:00Z'),
      }) as WeightEntry,
  );

describe('toWeightProgress', () => {
  it('measures the way from the first weigh-in to the target', () => {
    const progress = toWeightProgress(entries(74.8, 72, 70.4, 71.2), {
      weightKg: 71.2,
      targetWeightKg: 62,
    });
    expect(progress).toMatchObject({
      current_weight: 71.2,
      starting_weight: 74.8,
      lowest_weight: 70.4,
      highest_weight: 74.8,
      total_change: -3.6,
      target_weight: 62,
      target_progress_percent: 28, // 3.6 of 12.8 kg
      entries_count: 4,
    });
    expect(progress.history.map((e) => e.date)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]);
  });

  it('works for gaining, and stays within 0–100', () => {
    expect(
      toWeightProgress(entries(55, 57), { weightKg: 57, targetWeightKg: 60 })
        .target_progress_percent,
    ).toBe(40);
    expect(
      toWeightProgress(entries(55, 54), { weightKg: 54, targetWeightKg: 60 })
        .target_progress_percent,
    ).toBe(0);
    expect(
      toWeightProgress(entries(55, 62), { weightKg: 62, targetWeightKg: 60 })
        .target_progress_percent,
    ).toBe(100);
  });

  it('falls back to the profile weight, and has no progress without a start or target', () => {
    expect(toWeightProgress([], { weightKg: 68, targetWeightKg: 62 })).toEqual({
      current_weight: 68,
      starting_weight: null,
      lowest_weight: null,
      highest_weight: null,
      total_change: null,
      target_weight: 62,
      target_progress_percent: null,
      entries_count: 0,
      history: [],
    });
    expect(
      toWeightProgress(entries(70), null).target_progress_percent,
    ).toBeNull();
    expect(
      toWeightProgress(entries(62), { weightKg: 62, targetWeightKg: 62 })
        .target_progress_percent,
    ).toBeNull();
  });
});
