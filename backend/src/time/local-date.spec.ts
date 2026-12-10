import { addDays, daysInRange, isIsoDay, localDate } from './local-date.js';

describe('localDate', () => {
  it('uses the local day, not the UTC one', () => {
    // 21:30 UTC on the 9th is 00:30 on the 10th in Addis Ababa (UTC+3).
    const instant = new Date('2026-12-09T21:30:00Z');
    expect(localDate(instant, 'Africa/Addis_Ababa')).toBe('2026-12-10');
    expect(localDate(instant, 'UTC')).toBe('2026-12-09');
    expect(localDate(instant, 'America/New_York')).toBe('2026-12-09');
  });
});

describe('isIsoDay', () => {
  it('accepts real days only', () => {
    expect(isIsoDay('2026-12-10')).toBe(true);
    expect(isIsoDay('2028-02-29')).toBe(true);
    expect(isIsoDay('2026-02-30')).toBe(false);
    expect(isIsoDay('2026-1-5')).toBe(false);
    expect(isIsoDay('2026-12-10T00:00')).toBe(false);
    expect(isIsoDay(20261210)).toBe(false);
  });
});

describe('addDays / daysInRange', () => {
  it('moves across months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDays('2026-12-10', -6)).toBe('2026-12-04');
  });

  it('counts both ends', () => {
    expect(daysInRange('2026-12-10', '2026-12-10')).toBe(1);
    expect(daysInRange('2026-12-04', '2026-12-10')).toBe(7);
    expect(daysInRange('2026-12-10', '2026-12-09')).toBe(0);
  });
});
