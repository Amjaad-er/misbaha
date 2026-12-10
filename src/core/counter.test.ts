import { describe, expect, it } from 'vitest';
import { increment, reset, setTarget } from './counter';

describe('increment', () => {
  it('adds one with a plain tick', () => {
    const r = increment({ count: 0, round: 1, target: 100 });
    expect(r.state).toEqual({ count: 1, round: 1, target: 100 });
    expect(r.event).toBe('tick');
  });

  it('fires milestone33 at 33', () => {
    const r = increment({ count: 32, round: 1, target: 100 });
    expect(r.state.count).toBe(33);
    expect(r.event).toBe('milestone33');
  });

  it('starts a new round at the target', () => {
    const r = increment({ count: 99, round: 1, target: 100 });
    expect(r.state).toEqual({ count: 0, round: 2, target: 100 });
    expect(r.event).toBe('roundComplete');
  });

  it('roundComplete wins over milestone33 when target is 33', () => {
    const r = increment({ count: 32, round: 1, target: 33 });
    expect(r.state).toEqual({ count: 0, round: 2, target: 33 });
    expect(r.event).toBe('roundComplete');
  });

  it('has no cap without a target', () => {
    const r = increment({ count: 5000, round: 1, target: null });
    expect(r.state.count).toBe(5001);
    expect(r.event).toBe('tick');
    expect(increment({ count: 5015, round: 1, target: null }).event).toBe('milestone33'); // 5016 % 33 === 0
  });

  it('does not mutate its input', () => {
    const s = { count: 1, round: 1, target: 100 };
    increment(s);
    expect(s.count).toBe(1);
  });
});

describe('reset / setTarget', () => {
  it('reset gives count 0 round 1', () => {
    expect(reset(33)).toEqual({ count: 0, round: 1, target: 33 });
  });

  it('setTarget below the count folds it into rounds (nothing lost)', () => {
    expect(setTarget({ count: 50, round: 2, target: 100 }, 33)).toEqual({ count: 17, round: 3, target: 33 });
  });

  it('setTarget above the count keeps the count', () => {
    expect(setTarget({ count: 20, round: 2, target: 33 }, 100)).toEqual({ count: 20, round: 2, target: 100 });
  });
});
