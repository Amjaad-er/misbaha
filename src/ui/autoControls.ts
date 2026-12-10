import { AUTO_DEFAULT_TARGET, AUTO_MAX_INTERVAL_MS, AUTO_MAX_TARGET, AUTO_MIN_INTERVAL_MS, autoProgress } from '../core/autoCount';
import { addTaps } from '../core/stats';
import type { AppStore } from '../storage/appStore';
import { counterFor, type AppState } from '../storage/store';
import { h } from './dom';
import { vibrate } from './haptics';

/** The saved counter value is the last applied auto value, so the delta is persistent and never double-counted. */
export function syncAuto(s: AppState, now: number): AppState {
  const a = s.autoSession;
  if (!a) return s;
  const cur = counterFor(s, a.dhikrId);
  if (cur.round !== a.startRound || cur.target !== a.target) return { ...s, autoSession: null };
  const p = autoProgress(a, now);
  const delta = Math.max(0, p.count - cur.count);
  if (delta === 0 && !p.done) return s;
  const stats = addTaps(s.stats, delta, new Date(now));
  if (p.done) {
    vibrate('roundComplete', s.settings);
    return { ...s, stats, autoSession: null, counters: { ...s.counters, [a.dhikrId]: { count: 0, round: cur.round + 1, target: cur.target } } };
  }
  const crossed33 = Math.floor(p.count / 33) > Math.floor(cur.count / 33);
  vibrate(crossed33 ? 'milestone33' : 'tick', s.settings);
  return { ...s, stats, counters: { ...s.counters, [a.dhikrId]: { ...cur, count: p.count } } };
}

export function startAuto(s: AppState, now: number): { state: AppState; adjustedTarget: boolean } {
  const id = s.activeDhikr;
  let cur = counterFor(s, id);
  const adjustedTarget = cur.target === null || cur.target > AUTO_MAX_TARGET;
  if (adjustedTarget) cur = { ...cur, target: AUTO_DEFAULT_TARGET, count: Math.min(cur.count, AUTO_DEFAULT_TARGET - 1) };
  const autoSession = { dhikrId: id, startCount: cur.count, startRound: cur.round, target: cur.target as number, intervalMs: s.settings.autoIntervalMs, startedAt: now };
  return { state: { ...s, autoSession, counters: { ...s.counters, [id]: cur } }, adjustedTarget };
}

export function stopAuto(s: AppState, now: number): AppState {
  return { ...syncAuto(s, now), autoSession: null };
}

export function renderAutoControls(root: HTMLElement, store: AppStore): () => void {
  const note = h('p', { class: 'muted small', 'data-testid': 'auto-note' });
  const startBtn = h('button', {
    class: 'btn big',
    'data-testid': 'auto-start',
    onclick: () => {
      const { state, adjustedTarget } = startAuto(syncAuto(store.get(), Date.now()), Date.now());
      store.update(() => state);
      note.textContent = adjustedTarget ? 'العد التلقائي يحتاج هدف، فاخترنا 100.' : '';
    },
  }, '▶ ابدأ');
  const stopBtn = h('button', { class: 'btn big secondary', 'data-testid': 'auto-stop', onclick: () => store.update((s) => stopAuto(s, Date.now())) }, '⏸ إيقاف');

  const speedLabel = h('span', { class: 'muted' });
  const slider = h('input', {
    type: 'range',
    min: AUTO_MIN_INTERVAL_MS / 1000,
    max: AUTO_MAX_INTERVAL_MS / 1000,
    step: 0.5,
    'aria-label': 'سرعة العد',
    oninput: () => {
      const ms = Number(slider.value) * 1000;
      store.update((s) => ({ ...s, settings: { ...s.settings, autoIntervalMs: ms } }));
    },
  });

  const box = h(
    'div',
    { class: 'auto-box card' },
    h('div', { class: 'auto-buttons' }, startBtn, stopBtn),
    h('label', { class: 'speed' }, h('span', {}, 'تسبيحة كل'), slider, speedLabel),
    note,
  );
  root.replaceChildren(box);

  const paint = (s: AppState) => {
    const running = s.autoSession !== null;
    startBtn.hidden = running;
    stopBtn.hidden = !running;
    slider.disabled = running;
    slider.value = String(s.settings.autoIntervalMs / 1000);
    speedLabel.textContent = `${(s.settings.autoIntervalMs / 1000).toLocaleString('ar')} ث`;
  };

  const tick = () => {
    const s = store.get();
    if (!s.autoSession) return;
    const next = syncAuto(s, Date.now());
    if (next !== s) store.update(() => next);
  };
  const onVis = () => document.visibilityState === 'visible' && tick();
  document.addEventListener('visibilitychange', onVis);
  const timer = setInterval(() => document.visibilityState === 'visible' && tick(), 250);
  const unsub = store.subscribe(paint);
  tick();
  paint(store.get());

  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVis);
    unsub();
  };
}
