// @vitest-environment jsdom
// Tests reproducing the final-review findings.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setTarget } from '../core/counter';
import { createAppStore } from '../storage/appStore';
import { STORAGE_KEY, defaultState, load } from '../storage/store';
import { startAuto } from '../ui/autoControls';
import { renderModePicker } from '../ui/modePicker';
import { renderTasbeeh } from '../ui/tasbeeh';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 11, 10));
  localStorage.clear();
  document.body.innerHTML = '<div id="r"></div>';
});
afterEach(() => vi.useRealTimers());

describe('F1: leaving auto mode stops the session', () => {
  it('switching to manual ends autoSession and taps count again', () => {
    const s = defaultState();
    s.settings = { ...s.settings, mode: 'auto', modeChosen: true, autoIntervalMs: 1000 };
    const store = createAppStore(s);
    store.update((st) => startAuto(st, Date.now()).state);
    vi.advanceTimersByTime(5000);
    const root = document.getElementById('r')!;
    renderModePicker(root, store, () => {});
    root.querySelector<HTMLElement>('[data-mode="manual"]')!.click();
    expect(store.get().autoSession).toBeNull();
    expect(store.get().counters.subhanallah.count).toBe(5);
    renderTasbeeh(root, store);
    root.querySelector('[data-testid="tap-area"]')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(store.get().counters.subhanallah.count).toBe(6);
  });
});

describe('F2: no count is cut when a smaller target applies', () => {
  it('startAuto on 5000 with no target folds into rounds', () => {
    const s = defaultState();
    s.counters.subhanallah = { count: 5000, round: 1, target: null };
    const { state } = startAuto(s, Date.now());
    expect(state.counters.subhanallah).toEqual({ count: 0, round: 51, target: 100 });
  });

  it('setTarget below the count folds the count into rounds', () => {
    expect(setTarget({ count: 70, round: 2, target: 100 }, 33)).toEqual({ count: 4, round: 4, target: 33 });
  });
});

describe('F3: another tab writing storage updates this tab', () => {
  it('reloads state on a storage event for our key', () => {
    const store = createAppStore(defaultState());
    const other = defaultState();
    other.counters.subhanallah.count = 9;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(other));
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    expect(store.get().counters.subhanallah.count).toBe(9);
  });
});

describe('F5: saved auto interval is range-checked', () => {
  it('clamps 0 and negative intervals into 1–5 s', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: { autoIntervalMs: 0 } }));
    expect(load().settings.autoIntervalMs).toBe(1000);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: { autoIntervalMs: -50 } }));
    expect(load().settings.autoIntervalMs).toBe(1000);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: { autoIntervalMs: 99999 } }));
    expect(load().settings.autoIntervalMs).toBe(5000);
  });

  it('drops a saved session whose startCount is outside [0, target)', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, autoSession: { dhikrId: 'subhanallah', startCount: 150, startRound: 1, target: 100, intervalMs: 1000, startedAt: 1 } }));
    expect(load().autoSession).toBeNull();
  });
});
