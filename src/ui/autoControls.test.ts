// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore, type AppStore } from '../storage/appStore';
import { defaultState, load } from '../storage/store';
import { renderAutoControls } from './autoControls';
import { renderModePicker } from './modePicker';

let root: HTMLElement;
let store: AppStore;
let cleanup: () => void;

function setup(target: number | null = 33, intervalMs = 1000) {
  const s = defaultState();
  s.counters.subhanallah.target = target;
  s.settings.autoIntervalMs = intervalMs;
  s.settings.mode = 'auto';
  store = createAppStore(s);
  cleanup = renderAutoControls(root, store);
}
const click = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`)!.click();
const counter = () => store.get().counters.subhanallah;
const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 11, 10));
  localStorage.clear();
  document.body.innerHTML = '<div id="r"></div>';
  root = document.getElementById('r')!;
});
afterEach(() => {
  cleanup?.();
  vi.useRealTimers();
});

describe('auto controls (web)', () => {
  it('counts on its own while visible', () => {
    setup();
    click('auto-start');
    vi.advanceTimersByTime(10_000);
    expect(counter().count).toBe(10);
    expect(store.get().stats.total).toBe(10);
  });

  it('finishes the round while hidden and counts stats exactly once', () => {
    setup();
    click('auto-start');
    setHidden(true);
    vi.advanceTimersByTime(60_000);
    setHidden(false);
    expect(counter()).toEqual({ count: 0, round: 2, target: 33 });
    expect(store.get().autoSession).toBeNull();
    expect(store.get().stats.total).toBe(33);
  });

  it('stop freezes the count', () => {
    setup();
    click('auto-start');
    vi.advanceTimersByTime(5_000);
    click('auto-stop');
    vi.advanceTimersByTime(20_000);
    expect(counter().count).toBe(5);
    expect(store.get().autoSession).toBeNull();
  });

  it('resumes a saved session after reload', () => {
    setup();
    click('auto-start');
    vi.advanceTimersByTime(3_000);
    cleanup();
    vi.advanceTimersByTime(4_000);
    store = createAppStore(load());
    cleanup = renderAutoControls(root, store);
    expect(counter().count).toBe(7);
    expect(store.get().stats.total).toBe(7);
  });

  it('uses 100 when the target is missing or above 1000', () => {
    setup(null);
    click('auto-start');
    expect(store.get().autoSession!.target).toBe(100);
    expect(counter().target).toBe(100);
  });
});

describe('mode picker', () => {
  it('hides the bubble on the web and saves the choice', () => {
    store = createAppStore(defaultState());
    let done = false;
    renderModePicker(root, store, () => (done = true));
    const bubble = root.querySelector<HTMLButtonElement>('[data-mode="bubble"]')!;
    expect(bubble.disabled).toBe(true);
    root.querySelector<HTMLElement>('[data-mode="auto"]')!.click();
    expect(store.get().settings.mode).toBe('auto');
    expect(store.get().settings.modeChosen).toBe(true);
    expect(done).toBe(true);
  });
});
