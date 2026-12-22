import { describe, expect, it } from 'vitest';
import { istMonthStart, istTodayRange } from '../src/lib/dates.js';

// India is UTC+5:30 all year, so India midnight is 18:30 UTC on the day before.
// Pure functions: no database, no server, so these run in milliseconds.

describe('India-time day boundaries', () => {
  it('one second before midnight in India is still that day', () => {
    // 23:59:59 IST on 21 Dec = 18:29:59 UTC on 21 Dec
    const { start, end } = istTodayRange(new Date('2026-12-21T18:29:59Z'));
    expect(start.toISOString()).toBe('2026-12-20T18:30:00.000Z'); // 00:00 IST, 21 Dec
    expect(end.toISOString()).toBe('2026-12-21T18:30:00.000Z'); // 00:00 IST, 22 Dec
  });

  it('midnight in India starts the next day, though it is still the same date in UTC', () => {
    // 00:00:00 IST on 22 Dec = 18:30:00 UTC on 21 Dec
    const { start } = istTodayRange(new Date('2026-12-21T18:30:00Z'));
    expect(start.toISOString()).toBe('2026-12-21T18:30:00.000Z');
  });

  it('the month starts at India midnight on the 1st, even across a year end', () => {
    // 01:30 IST on 1 Jan 2027 = 20:00 UTC on 31 Dec 2026
    expect(istMonthStart(new Date('2026-12-31T20:00:00Z')).toISOString()).toBe(
      '2026-12-31T18:30:00.000Z',
    );
    // 23:00 IST on 31 Dec is still December
    expect(istMonthStart(new Date('2026-12-31T17:30:00Z')).toISOString()).toBe(
      '2026-11-30T18:30:00.000Z',
    );
  });
});
