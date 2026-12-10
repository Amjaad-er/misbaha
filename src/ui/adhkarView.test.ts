// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore, type AppStore } from '../storage/appStore';
import { defaultState } from '../storage/store';
import { renderAdhkar } from './adhkarView';

let root: HTMLElement;
let store: AppStore;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 11, 8));
  localStorage.clear();
  document.body.innerHTML = '<div id="r"></div>';
  root = document.getElementById('r')!;
  Element.prototype.scrollIntoView = () => {};
  store = createAppStore(defaultState());
});
afterEach(() => vi.useRealTimers());

const open = (section: string) => root.querySelector<HTMLElement>(`[data-section="${section}"]`)!.click();
const card = (id: string) => root.querySelector<HTMLElement>(`[data-zikr="${id}"]`)!;
const remaining = (id: string) => card(id).querySelector('[data-testid="remaining"]')!.textContent;

describe('adhkar view', () => {
  it('a repeat-3 card is done after 3 taps', () => {
    renderAdhkar(root, store);
    open('morning');
    const id = 'm-ikhlas';
    expect(remaining(id)).toBe('3');
    for (let i = 0; i < 3; i++) card(id).click();
    expect(card(id).classList.contains('done')).toBe(true);
    card(id).click();
    expect(store.get().adhkarProgress.morning.remaining[id]).toBe(0);
  });

  it('progress resets on a new day', () => {
    renderAdhkar(root, store);
    open('morning');
    card('m-ikhlas').click();
    expect(remaining('m-ikhlas')).toBe('2');
    vi.setSystemTime(new Date(2026, 11, 12, 8));
    renderAdhkar(root, store);
    open('morning');
    expect(remaining('m-ikhlas')).toBe('3');
  });
});
