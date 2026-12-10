import { describe, expect, it } from 'vitest';
import { ADHKAR } from './adhkar';

describe('adhkar data', () => {
  it('has the four sections', () => {
    expect(ADHKAR.map((s) => s.id)).toEqual(['morning', 'evening', 'afterPrayer', 'sleep']);
  });

  it('every item has text and repeat >= 1', () => {
    for (const s of ADHKAR) {
      expect(s.items.length).toBeGreaterThan(3);
      for (const i of s.items) {
        expect(i.text.trim().length).toBeGreaterThan(0);
        expect(Number.isInteger(i.repeat) && i.repeat >= 1).toBe(true);
      }
    }
  });

  it('ids are unique across all sections', () => {
    const ids = ADHKAR.flatMap((s) => s.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
