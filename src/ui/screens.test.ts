// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../storage/appStore';
import { defaultState } from '../storage/store';
import { applyTheme } from './app';
import { renderAbout } from './aboutView';
import { renderSettings } from './settingsView';
import { renderStats } from './statsView';

let root: HTMLElement;
beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.body.innerHTML = '<div id="r"></div>';
  root = document.getElementById('r')!;
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 11, 12));
});

const text = (id: string) => root.querySelector(`[data-testid="${id}"]`)!.textContent;

describe('stats view', () => {
  it('shows today, week, total and streak', () => {
    const s = defaultState();
    s.stats = { total: 500, byDay: { '2026-12-11': 40, '2026-12-10': 60, '2026-12-09': 100, '2026-12-01': 300 } };
    renderStats(root, createAppStore(s));
    expect(text('today')).toBe('40');
    expect(text('week')).toBe('200');
    expect(text('total')).toBe('500');
    expect(text('streak')).toContain('3');
  });
});

describe('settings view', () => {
  it('theme toggle sets data-theme and persists', () => {
    const store = createAppStore(defaultState());
    store.subscribe(() => applyTheme(store));
    renderSettings(root, store);
    root.querySelector<HTMLElement>('[data-theme-option="dark"]')!.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(JSON.parse(localStorage.getItem('misbaha.v1')!).settings.theme).toBe('dark');
  });

  it('font buttons clamp between 0.9 and 1.6', () => {
    const store = createAppStore(defaultState());
    renderSettings(root, store);
    const up = root.querySelector<HTMLElement>('[data-testid="font-up"]')!;
    for (let i = 0; i < 20; i++) up.click();
    expect(store.get().settings.fontScale).toBeCloseTo(1.6);
    const down = root.querySelector<HTMLElement>('[data-testid="font-down"]')!;
    for (let i = 0; i < 20; i++) down.click();
    expect(store.get().settings.fontScale).toBeCloseTo(0.9);
  });

  it('hides vibrate-each-tick on the web', () => {
    renderSettings(root, createAppStore(defaultState()));
    expect(root.querySelector('[data-testid="vibrate-each"]')).toBeNull();
  });
});

describe('about view', () => {
  it('shows the version and the privacy promise', () => {
    renderAbout(root, createAppStore(defaultState()));
    expect(text('version')).toMatch(/\d+\.\d+\.\d+/);
    expect(root.textContent).toContain('بدون إعلانات');
  });
});
