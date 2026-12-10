import { describe, expect, it } from 'vitest';
import { autoProgress, type AutoSession } from './autoCount';

const T0 = 1_700_000_000_000;
const base: AutoSession = { dhikrId: 'subhanallah', startCount: 0, startRound: 1, target: 100, intervalMs: 1500, startedAt: T0 };

describe('autoProgress', () => {
  it('counts one per interval', () => {
    expect(autoProgress(base, T0 + 15000)).toEqual({ count: 10, done: false, ticksSinceStart: 10 });
  });

  it('caps at the target after a long absence', () => {
    expect(autoProgress(base, T0 + 10 * 3600_000)).toEqual({ count: 100, done: true, ticksSinceStart: 100 });
  });

  it('never goes below the start when the clock moves back', () => {
    expect(autoProgress({ ...base, startCount: 7 }, T0 - 60000)).toEqual({ count: 7, done: false, ticksSinceStart: 0 });
  });

  it('continues from a non-zero start', () => {
    expect(autoProgress({ ...base, startCount: 40, intervalMs: 1500 }, T0 + 30000)).toEqual({ count: 60, done: false, ticksSinceStart: 20 });
  });
});
