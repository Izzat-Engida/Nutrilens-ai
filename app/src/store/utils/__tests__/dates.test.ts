import { daysAgo, isoDate } from '../dates';

describe('isoDate', () => {
  it('is the local calendar day, not the UTC one', () => {
    // Built from local parts, so this holds in any time zone the tests run in.
    expect(isoDate(new Date(2026, 11, 10, 0, 30))).toBe('2026-12-10');
    expect(isoDate(new Date(2026, 11, 10, 23, 59))).toBe('2026-12-10');
    expect(isoDate(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01');
  });

  it('counts days back from today', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(daysAgo(1)).toBe(isoDate(yesterday));
  });
});
