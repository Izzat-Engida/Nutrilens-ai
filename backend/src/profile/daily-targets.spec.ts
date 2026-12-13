// The app's own tests (app/src/store/utils/__tests__/dailyTargets.test.ts), so both sides agree.
import {
  dailyTargetsFor,
  DEFAULT_TARGETS,
  MIN_DAILY_CALORIES,
  weeksToTarget,
} from './daily-targets.js';

const selam = {
  goal: 'lose_weight',
  gender: 'Female',
  age: 29,
  height_cm: 163,
  weight_kg: 68.4,
  activity_level: 'lightly_active',
  pace: 'Steady',
};

describe('dailyTargetsFor', () => {
  it('applies Mifflin-St Jeor, activity and the pace deficit', () => {
    // BMR = 684 + 1018.75 - 145 - 161 = 1396.75; × 1.375 = 1920.5; − 500 = 1420.5 → 1420
    expect(dailyTargetsFor(selam).calories).toBe(1420);
  });

  it('splits macros: 1.6 g protein per kg, 25% fat, the rest carbs', () => {
    const { calories, protein, fat, carbs } = dailyTargetsFor(selam);
    expect(protein).toBe(109);
    expect(fat).toBe(Math.round((calories * 0.25) / 9));
    expect(protein * 4 + fat * 9 + carbs * 4).toBeCloseTo(calories, -1);
  });

  it('adds calories to gain and keeps maintenance flat', () => {
    const maintain = dailyTargetsFor({
      ...selam,
      goal: 'maintain_weight',
    }).calories;
    expect(dailyTargetsFor({ ...selam, goal: 'gain_weight' }).calories).toBe(
      maintain + 500,
    );
    expect(
      dailyTargetsFor({ ...selam, goal: 'lose_weight', pace: 'Fast' }).calories,
    ).toBe(Math.max(MIN_DAILY_CALORIES, maintain - 750));
  });

  it('never goes below the safe minimum', () => {
    expect(
      dailyTargetsFor({
        ...selam,
        weight_kg: 40,
        height_cm: 145,
        age: 70,
        activity_level: 'sedentary',
        pace: 'Fast',
      }).calories,
    ).toBe(MIN_DAILY_CALORIES);
  });

  it('falls back to default targets without a profile', () => {
    expect(dailyTargetsFor(null)).toEqual(DEFAULT_TARGETS);
  });
});

describe('weeksToTarget', () => {
  it('rounds up whole weeks at the pace', () => {
    expect(weeksToTarget(68.4, 62, 'Steady')).toBe(13);
    expect(weeksToTarget(62, 68.4, 'Fast')).toBe(9);
  });

  it('is 0 when already at the target and null without a pace', () => {
    expect(weeksToTarget(62.3, 62, 'Easy')).toBe(0);
    expect(weeksToTarget(70, 62, null)).toBeNull();
  });
});
