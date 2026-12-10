import type { DhikrId } from './types';

export interface AutoSession {
  dhikrId: DhikrId;
  startCount: number;
  startRound: number;
  target: number;
  intervalMs: number;
  startedAt: number;
}

export const AUTO_DEFAULT_TARGET = 100;
export const AUTO_MAX_TARGET = 1000;
export const AUTO_MIN_INTERVAL_MS = 1000;
export const AUTO_MAX_INTERVAL_MS = 5000;
export const AUTO_DEFAULT_INTERVAL_MS = 1500;

/** Count derived from elapsed wall time; clamped to [startCount, target]. */
export function autoProgress(s: AutoSession, now: number): { count: number; done: boolean; ticksSinceStart: number } {
  const elapsed = Math.max(0, now - s.startedAt);
  const count = Math.min(s.target, s.startCount + Math.floor(elapsed / s.intervalMs));
  return { count, done: count >= s.target, ticksSinceStart: count - s.startCount };
}
