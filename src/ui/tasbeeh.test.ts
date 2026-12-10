// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createAppStore } from '../storage/appStore';
import { defaultState } from '../storage/store';
import { renderTasbeeh } from './tasbeeh';

let root: HTMLElement;
beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="r"></div>';
  root = document.getElementById('r')!;
});

const tap = (n: number) => {
  const area = root.querySelector<HTMLElement>('[data-testid="tap-area"]')!;
  for (let i = 0; i < n; i++) area.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
};
const shown = () => root.querySelector('[data-testid="count"]')!.textContent;
const round = () => root.querySelector('[data-testid="round"]')!.textContent;
const pick = (id: string) => {
  root.querySelector<HTMLElement>('[data-testid="dhikr-button"]')!.click();
  document.querySelector<HTMLElement>(`[data-dhikr="${id}"]`)!.click();
};

describe('tasbeeh screen', () => {
  it('counts taps and records stats', () => {
    const store = createAppStore(defaultState());
    renderTasbeeh(root, store);
    tap(3);
    expect(shown()).toBe('3');
    expect(store.get().stats.total).toBe(3);
  });

  it('keeps a separate counter per dhikr', () => {
    const store = createAppStore(defaultState());
    renderTasbeeh(root, store);
    tap(3);
    pick('alhamdulillah');
    expect(shown()).toBe('0');
    pick('subhanallah');
    expect(shown()).toBe('3');
  });

  it('rolls into round 2 at the target', () => {
    const s = defaultState();
    s.counters.subhanallah.target = 33;
    const store = createAppStore(s);
    renderTasbeeh(root, store);
    tap(33);
    expect(shown()).toBe('0');
    expect(round()).toContain('2');
  });

  it('persists every tap', () => {
    const store = createAppStore(defaultState());
    renderTasbeeh(root, store);
    tap(2);
    expect(JSON.parse(localStorage.getItem('misbaha.v1')!).counters.subhanallah.count).toBe(2);
  });

  it('reset asks in-app and only resets after confirming', () => {
    const store = createAppStore(defaultState());
    renderTasbeeh(root, store);
    tap(5);
    root.querySelector<HTMLElement>('[data-testid="reset-button"]')!.click();
    document.querySelector<HTMLElement>('[data-testid="reset-cancel"]')!.click();
    expect(shown()).toBe('5');
    root.querySelector<HTMLElement>('[data-testid="reset-button"]')!.click();
    document.querySelector<HTMLElement>('[data-testid="reset-confirm"]')!.click();
    expect(shown()).toBe('0');
  });

  it('adds a custom dhikr and selects it', () => {
    const store = createAppStore(defaultState());
    renderTasbeeh(root, store);
    root.querySelector<HTMLElement>('[data-testid="dhikr-button"]')!.click();
    const input = document.querySelector<HTMLInputElement>('[data-testid="custom-input"]')!;
    input.value = 'يا حي يا قيوم';
    document.querySelector<HTMLFormElement>('[data-testid="custom-form"]')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(store.get().customDhikr).toHaveLength(1);
    expect(root.querySelector('[data-testid="dhikr-button"]')!.textContent).toContain('يا حي يا قيوم');
    tap(1);
    expect(shown()).toBe('1');
  });
});
