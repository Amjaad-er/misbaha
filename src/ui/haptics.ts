import type { TickEvent } from '../core/types';
import type { Settings } from '../storage/store';

const PATTERNS: Record<TickEvent, number | number[]> = {
  tick: 15,
  milestone33: 60,
  roundComplete: [200, 80, 200],
};

/** In-app taps always give a light tick; `vibrateEachTick` governs auto/background counting. */
export function vibrate(kind: TickEvent, settings: Settings, opts: { manual?: boolean } = {}): void {
  if (kind === 'tick' && !opts.manual && !settings.vibrateEachTick) return;
  try {
    navigator.vibrate?.(PATTERNS[kind]);
  } catch {
    /* unsupported */
  }
}
