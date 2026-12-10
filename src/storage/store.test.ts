// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY, counterFor, defaultState, load, save } from './store';

beforeEach(() => localStorage.clear());

describe('store', () => {
  it('round-trips through save and load', () => {
    const s = defaultState();
    s.counters.subhanallah = { count: 12, round: 3, target: 33 };
    s.stats = { total: 99, byDay: { '2026-12-11': 99 } };
    save(s);
    expect(load()).toEqual(s);
  });

  it('missing key gives defaults', () => {
    expect(load()).toEqual(defaultState());
  });

  it('garbage gives defaults without throwing', () => {
    localStorage.setItem(STORAGE_KEY, '{garbage');
    expect(load()).toEqual(defaultState());
  });

  it('unknown version gives defaults', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99, counters: { x: { count: 5, round: 1, target: null } } }));
    expect(load()).toEqual(defaultState());
  });

  it('partial data keeps counters and fills defaults', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, counters: { subhanallah: { count: 7, round: 2, target: 100 } } }));
    const s = load();
    expect(s.counters.subhanallah).toEqual({ count: 7, round: 2, target: 100 });
    expect(s.settings).toEqual(defaultState().settings);
    expect(s.counters.alhamdulillah).toEqual(defaultState().counters.alhamdulillah);
  });

  it('drops malformed counters instead of crashing', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, counters: { subhanallah: { count: 'x' } }, stats: 5 }));
    const s = load();
    expect(s.counters.subhanallah).toEqual(defaultState().counters.subhanallah);
    expect(s.stats).toEqual(defaultState().stats);
  });

  it('save swallows storage errors', () => {
    const bad = { setItem: () => { throw new Error('quota'); }, getItem: () => null } as unknown as Storage;
    expect(() => save(defaultState(), bad)).not.toThrow();
  });

  it('defaults: subhanallah active, target 100 everywhere, manual mode not chosen', () => {
    const s = defaultState();
    expect(s.activeDhikr).toBe('subhanallah');
    expect(Object.values(s.counters).every((c) => c.target === 100 && c.count === 0 && c.round === 1)).toBe(true);
    expect(s.settings.vibrateEachTick).toBe(false);
    expect(s.settings.modeChosen).toBe(false);
  });

  it('counterFor creates a fresh counter for an unknown custom dhikr', () => {
    expect(counterFor(defaultState(), 'custom-1')).toEqual({ count: 0, round: 1, target: 100 });
  });
});
