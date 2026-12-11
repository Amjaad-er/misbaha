import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BEAD_COUNT, beadLayout, demoView, DEMO_ADHKAR } from './demo';

describe('landing demo counter', () => {
  it('starts empty', () => {
    expect(demoView(0)).toEqual({ inRound: 0, rounds: 0 });
  });

  it('keeps all 33 beads lit on the 33rd tap and counts the round', () => {
    expect(demoView(33)).toEqual({ inRound: 33, rounds: 1 });
  });

  it('starts a new round of beads on the 34th tap', () => {
    expect(demoView(34)).toEqual({ inRound: 1, rounds: 1 });
    expect(demoView(99)).toEqual({ inRound: 33, rounds: 3 });
  });

  it('has 33 beads plus the marker bead gap, starting just after the top', () => {
    const beads = beadLayout();
    expect(beads).toHaveLength(BEAD_COUNT);
    expect(BEAD_COUNT).toBe(33);
    // design: angle = -90 + (i+1)*360/34 on a radius-112 circle centred at (130,130), bead 18px
    const a = ((-90 + 360 / 34) * Math.PI) / 180;
    expect(beads[0].left).toBeCloseTo(130 + 112 * Math.cos(a) - 9, 1);
    expect(beads[0].top).toBeCloseTo(130 + 112 * Math.sin(a) - 9, 1);
  });

  it('offers the four adhkar from the design', () => {
    expect(DEMO_ADHKAR).toEqual(['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله']);
  });
});

describe('home-screen launch', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const inline = html.match(/<script>([^<]*display-mode: standalone[^<]*)<\/script>/)?.[1] ?? '';
  const run = (standaloneMatch: boolean, iosStandalone?: boolean) => {
    let went: string | null = null;
    new Function('matchMedia', 'navigator', 'location', inline)(
      () => ({ matches: standaloneMatch }),
      { standalone: iosStandalone },
      { replace: (u: string) => { went = u; } },
    );
    return went;
  };

  it('runs before the page renders (inline in <head>, before any module script)', () => {
    expect(inline).not.toBe('');
    expect(html.indexOf(inline)).toBeLessThan(html.indexOf('type="module"'));
    expect(html.indexOf(inline)).toBeLessThan(html.indexOf('<body'));
  });

  it('opens the app when launched from the home screen', () => {
    expect(run(true)).toBe('./app/');
  });

  it('opens the app on iOS home-screen launches', () => {
    expect(run(false, true)).toBe('./app/');
  });

  it('stays on the landing page in a normal browser tab', () => {
    expect(run(false)).toBeNull();
  });
});

describe('manifest', () => {
  const m = JSON.parse(readFileSync(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'));

  it('opens the app, not the landing page, from the home screen', () => {
    expect(m.start_url).toBe('./app/');
    expect(m.scope).toBe('./');
  });

  it('keeps the same id as before so existing installs stay the same app', () => {
    // old manifest had start_url './' at /misbaha/ and no id, so its id was /misbaha/
    expect(m.id).toBe('/misbaha/');
  });
});
