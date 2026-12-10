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

export function setTarget(s: CounterState, target: number | null): CounterState {
  const count = target !== null && s.count >= target ? 0 : s.count;
  return { count, round: s.round, target };
}
