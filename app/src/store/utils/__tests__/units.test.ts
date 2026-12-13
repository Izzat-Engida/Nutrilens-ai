import { formatWeight, fromKg, toKg, unitSystemFor, weightUnitFor } from '../units';

describe('weight units', () => {
  it('maps unit systems to weight units and back', () => {
    expect(weightUnitFor('metric')).toBe('kg');
    expect(weightUnitFor('imperial')).toBe('lb');
    expect(weightUnitFor(undefined)).toBe('kg');
    expect(unitSystemFor('lb')).toBe('imperial');
    expect(unitSystemFor('kg')).toBe('metric');
  });

  it('converts kg to lb and back to the nearest 0.1 kg', () => {
    expect(fromKg(68.4, 'kg')).toBe(68.4);
    expect(fromKg(68.4, 'lb')).toBeCloseTo(150.8, 1);
    expect(toKg(150.8, 'lb')).toBe(68.4);
    expect(toKg(68.43, 'kg')).toBe(68.4);
  });

  it('survives a kg -> lb -> kg round trip without drift', () => {
    for (const kg of [45.2, 62, 68.4, 74.8, 120.5]) {
      const shown = Math.round(fromKg(kg, 'lb') * 10) / 10;
      expect(toKg(shown, 'lb')).toBe(kg);
    }
  });

  it('formats weights and signed changes', () => {
    expect(formatWeight(68.4, 'kg')).toBe('68.4 kg');
    expect(formatWeight(68.4, 'lb')).toBe('150.8 lb');
    expect(formatWeight(68.4, 'kg', { withUnit: false })).toBe('68.4');
    expect(formatWeight(-1.6, 'kg', { signed: true })).toBe('−1.6 kg');
    expect(formatWeight(0.4, 'kg', { signed: true })).toBe('+0.4 kg');
    expect(formatWeight(0, 'kg', { signed: true })).toBe('0.0 kg');
  });
});
