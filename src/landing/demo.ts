// The "جرّبها الحين" demo misbaha on the landing page: 33 beads around a ring plus the marker bead at the top.

export const BEAD_COUNT = 33;
export const DEMO_ADHKAR = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله'] as const;

export interface DemoView {
  /** beads lit in the current round, 0–33 (33 stays lit until the next tap) */
  inRound: number;
  /** completed rounds of 33 */
  rounds: number;
}

export function demoView(count: number): DemoView {
  const inRound = count === 0 ? 0 : count % BEAD_COUNT === 0 ? BEAD_COUNT : count % BEAD_COUNT;
  return { inRound, rounds: Math.floor(count / BEAD_COUNT) };
}

/** Top-left px positions of the 18px beads inside the 260px tap button (design geometry). */
export function beadLayout(): { left: number; top: number }[] {
  const out = [];
  for (let i = 0; i < BEAD_COUNT; i++) {
    const a = ((-90 + ((i + 1) * 360) / (BEAD_COUNT + 1)) * Math.PI) / 180;
    out.push({ left: 130 + 112 * Math.cos(a) - 9, top: 130 + 112 * Math.sin(a) - 9 });
  }
  return out;
}
