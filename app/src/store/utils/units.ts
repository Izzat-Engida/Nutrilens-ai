/**
 * Weight units. Everything is stored and sent to the server in kg; the user's
 * `unit_system` only changes how weights are shown and typed.
 */
export type UnitSystem = 'metric' | 'imperial';
export type WeightUnit = 'kg' | 'lb';

export const KG_PER_LB = 0.45359237;

export const weightUnitFor = (system?: UnitSystem | null): WeightUnit => (system === 'imperial' ? 'lb' : 'kg');

export const unitSystemFor = (unit: WeightUnit): UnitSystem => (unit === 'lb' ? 'imperial' : 'metric');

/** kg -> the display unit, unrounded. */
export const fromKg = (kg: number, unit: WeightUnit) => (unit === 'lb' ? kg / KG_PER_LB : kg);

/** A value typed in the display unit -> kg, rounded to 0.1 kg. */
export const toKg = (value: number, unit: WeightUnit) => Math.round((unit === 'lb' ? value * KG_PER_LB : value) * 10) / 10;

/** "68.4 kg" / "150.8 lb". `signed` adds +/− for changes. */
export const formatWeight = (kg: number, unit: WeightUnit, { signed = false, withUnit = true } = {}) => {
  const value = fromKg(kg, unit);
  const rounded = Math.round(value * 10) / 10;
  const sign = signed ? (rounded > 0 ? '+' : rounded < 0 ? '−' : '') : rounded < 0 ? '−' : '';
  const text = `${sign}${Math.abs(rounded).toFixed(1)}`;
  return withUnit ? `${text} ${unit}` : text;
};
