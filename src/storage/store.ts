import { AUTO_DEFAULT_INTERVAL_MS, AUTO_MAX_INTERVAL_MS, AUTO_MIN_INTERVAL_MS, type AutoSession } from '../core/autoCount';
import { PRESET_DHIKR } from '../core/dhikrList';
import type { Stats } from '../core/stats';
import type { CounterState, Dhikr, DhikrId } from '../core/types';

export type Mode = 'auto' | 'bubble' | 'manual';

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  /** 0.9–1.6 */
  fontScale: number;
  vibrateEachTick: boolean;
  autoIntervalMs: number;
  modeChosen: boolean;
  mode: Mode;
}

export interface AppState {
  version: 1;
  activeDhikr: DhikrId;
  customDhikr: Dhikr[];
  counters: Record<DhikrId, CounterState>;
  stats: Stats;
  settings: Settings;
  autoSession: AutoSession | null;
  nativeApplied: { seq: number; ticks: number } | null;
  adhkarProgress: Record<string, { day: string; remaining: Record<string, number> }>;
}

export const STORAGE_KEY = 'misbaha.v1';
const DEFAULT_TARGET = 100;

export function defaultState(): AppState {
  const counters: Record<DhikrId, CounterState> = {};
  for (const d of PRESET_DHIKR) counters[d.id] = { count: 0, round: 1, target: DEFAULT_TARGET };
  return {
    version: 1,
    activeDhikr: 'subhanallah',
    customDhikr: [],
    counters,
    stats: { total: 0, byDay: {} },
    settings: {
      theme: 'system',
      fontScale: 1,
      vibrateEachTick: false,
      autoIntervalMs: AUTO_DEFAULT_INTERVAL_MS,
      modeChosen: false,
      mode: 'manual',
    },
    autoSession: null,
    nativeApplied: null,
    adhkarProgress: {},
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function isCounter(v: unknown): v is CounterState {
  return isObj(v) && isNum(v.count) && v.count >= 0 && isNum(v.round) && v.round >= 1 && (v.target === null || (isNum(v.target) && v.target > 0));
}

function isStats(v: unknown): v is Stats {
  return isObj(v) && isNum(v.total) && isObj(v.byDay) && Object.values(v.byDay).every(isNum);
}

function isDhikr(v: unknown): v is Dhikr {
  return isObj(v) && typeof v.id === 'string' && typeof v.text === 'string';
}

function isAutoSession(v: unknown): v is AutoSession {
  return (
    isObj(v) && typeof v.dhikrId === 'string' && isNum(v.target) && v.target > 0 && isNum(v.startCount) && v.startCount >= 0 && v.startCount < v.target &&
    isNum(v.startRound) && isNum(v.intervalMs) && v.intervalMs >= AUTO_MIN_INTERVAL_MS && v.intervalMs <= AUTO_MAX_INTERVAL_MS && isNum(v.startedAt)
  );
}

function mergeSettings(def: Settings, raw: unknown): Settings {
  if (!isObj(raw)) return def;
  const s = { ...def };
  if (raw.theme === 'system' || raw.theme === 'light' || raw.theme === 'dark') s.theme = raw.theme;
  if (isNum(raw.fontScale)) s.fontScale = Math.min(1.6, Math.max(0.9, raw.fontScale));
  if (typeof raw.vibrateEachTick === 'boolean') s.vibrateEachTick = raw.vibrateEachTick;
  if (isNum(raw.autoIntervalMs)) s.autoIntervalMs = Math.min(AUTO_MAX_INTERVAL_MS, Math.max(AUTO_MIN_INTERVAL_MS, raw.autoIntervalMs));
  if (typeof raw.modeChosen === 'boolean') s.modeChosen = raw.modeChosen;
  if (raw.mode === 'auto' || raw.mode === 'bubble' || raw.mode === 'manual') s.mode = raw.mode;
  return s;
}

export function load(storage: Storage = localStorage): AppState {
  const def = defaultState();
  let raw: unknown;
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return def;
    raw = JSON.parse(text);
  } catch {
    return def;
  }
  if (!isObj(raw) || raw.version !== 1) return def;

  const state = def;
  if (Array.isArray(raw.customDhikr)) state.customDhikr = raw.customDhikr.filter(isDhikr).map((d) => ({ id: d.id, text: d.text, custom: true }));
  if (isObj(raw.counters)) for (const [id, c] of Object.entries(raw.counters)) if (isCounter(c)) state.counters[id] = { count: c.count, round: c.round, target: c.target };
  if (typeof raw.activeDhikr === 'string' && (PRESET_DHIKR.some((d) => d.id === raw.activeDhikr) || state.customDhikr.some((d) => d.id === raw.activeDhikr))) state.activeDhikr = raw.activeDhikr;
  if (isStats(raw.stats)) state.stats = { total: raw.stats.total, byDay: { ...raw.stats.byDay } };
  state.settings = mergeSettings(def.settings, raw.settings);
  if (isAutoSession(raw.autoSession)) state.autoSession = raw.autoSession;
  if (isObj(raw.nativeApplied) && isNum(raw.nativeApplied.seq) && isNum(raw.nativeApplied.ticks)) state.nativeApplied = { seq: raw.nativeApplied.seq, ticks: raw.nativeApplied.ticks };
  if (isObj(raw.adhkarProgress)) {
    for (const [k, v] of Object.entries(raw.adhkarProgress)) {
      if (isObj(v) && typeof v.day === 'string' && isObj(v.remaining) && Object.values(v.remaining).every(isNum)) {
        state.adhkarProgress[k] = { day: v.day, remaining: { ...(v.remaining as Record<string, number>) } };
      }
    }
  }
  return state;
}

export function save(state: AppState, storage: Storage = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked: keep running with in-memory state
  }
}

export function counterFor(state: AppState, id: DhikrId): CounterState {
  return state.counters[id] ?? { count: 0, round: 1, target: DEFAULT_TARGET };
}
