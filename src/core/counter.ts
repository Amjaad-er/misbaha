import type { CounterState, TickEvent } from './types';

export function increment(s: CounterState): { state: CounterState; event: TickEvent } {
  const next = s.count + 1;
  if (s.target !== null && next >= s.target) {
    return { state: { count: 0, round: s.round + 1, target: s.target }, event: 'roundComplete' };
  }
  return {
    state: { count: next, round: s.round, target: s.target },
    event: next % 33 === 0 ? 'milestone33' : 'tick',
  };
}

export function reset(target: number | null): CounterState {
  return { count: 0, round: 1, target };
}

/** A count at or above the new target is folded into completed rounds, so nothing is lost. */
export function setTarget(s: CounterState, target: number | null): CounterState {
  if (target === null || s.count < target) return { count: s.count, round: s.round, target };
  return { count: s.count % target, round: s.round + Math.floor(s.count / target), target };
}
