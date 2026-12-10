import { describe, expect, it } from 'vitest';
import { addTaps, dayKey, streak, todayCount, weekCount, type Stats } from './stats';

const d = (day: number, h = 12, m = 0) => new Date(2026, 11, day, h, m);
const empty = (): Stats => ({ total: 0, byDay: {} });
const tapsOn = (...days: number[]) => days.reduce((s, day) => addTaps(s, 5, d(day)), empty());

describe('stats', () => {
  it('counts three consecutive days', () => {
    expect(streak(tapsOn(9, 10, 11), d(11))).toBe(3);
  });

  it('keeps the streak alive today when today has no taps yet', () => {
    expect(streak(tapsOn(9, 10), d(11))).toBe(2);
  });

  it('breaks the streak after a missed day', () => {
    expect(streak(tapsOn(8, 11), d(11))).toBe(1);
    expect(streak(tapsOn(8), d(11))).toBe(0);
  });

  it('splits 23:59 and 00:01 into two days', () => {
    const s = addTaps(addTaps(empty(), 1, d(10, 23, 59)), 1, d(11, 0, 1));
    expect(dayKey(d(10, 23, 59))).not.toBe(dayKey(d(11, 0, 1)));
    expect(streak(s, d(11, 0, 2))).toBe(2);
  });

  it('adding zero taps creates no day', () => {
    expect(addTaps(empty(), 0, d(11)).byDay).toEqual({});
  });

  it('today, week and total', () => {
    let s = addTaps(empty(), 10, d(3)); // 8 days before the 11th
    s = addTaps(s, 4, d(5));
    s = addTaps(s, 6, d(11));
    expect(todayCount(s, d(11))).toBe(6);
    expect(weekCount(s, d(11))).toBe(10);
    expect(s.total).toBe(20);
  });

  it('prunes days older than 400 days', () => {
    let s = addTaps(empty(), 1, new Date(2024, 0, 1));
    s = addTaps(s, 1, d(11));
    expect(Object.keys(s.byDay)).toEqual([dayKey(d(11))]);
    expect(s.total).toBe(2);
  });
});
