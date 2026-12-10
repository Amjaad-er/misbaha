import { increment, reset, setTarget } from '../core/counter';
import { addTaps } from '../core/stats';
import type { AppStore } from '../storage/appStore';
import { counterFor, type AppState } from '../storage/store';
import { allDhikr, openDhikrPicker } from './dhikrPicker';
import { fmt, h } from './dom';
import { vibrate } from './haptics';
import { openSheet } from './sheet';
import { renderAutoControls } from './autoControls';
import { MODE_LABEL, openModePicker } from './modePicker';

const RING_R = 46;
const RING_C = 2 * Math.PI * RING_R;

/** Hook so auto-count / native modes can take over a tap or the display (Tasks 6, 10). */
export interface TasbeehHooks {
  /** Return true when the tap was handled elsewhere (e.g. by a native session). */
  onTap?: () => boolean;
}

export function manualTap(store: AppStore): void {
  store.update((s) => {
    const id = s.activeDhikr;
    const { state, event } = increment(counterFor(s, id));
    vibrate(event, s.settings, { manual: true });
    return { ...s, counters: { ...s.counters, [id]: state }, stats: addTaps(s.stats, 1, new Date()) };
  });
}

/** Changing the target or resetting the dhikr that auto-count runs on ends that session. */
function dropAuto(s: AppState): AppState {
  return s.autoSession?.dhikrId === s.activeDhikr ? { ...s, autoSession: null } : s;
}

function targetLabel(t: number | null) {
  return t === null ? 'بدون هدف' : `الهدف ${fmt(t)}`;
}

function openTargetPicker(store: AppStore) {
  let close = () => {};
  const apply = (t: number | null) => {
    store.update((s) => ({ ...dropAuto(s), counters: { ...s.counters, [s.activeDhikr]: setTarget(counterFor(s, s.activeDhikr), t) } }));
    close();
  };
  const current = counterFor(store.get(), store.get().activeDhikr).target;
  const opts = h('div', { class: 'chip-row' });
  for (const t of [33, 100, 1000, null] as const) {
    opts.append(h('button', { class: `chip${current === t ? ' active' : ''}`, 'data-target': String(t), onclick: () => apply(t) }, t === null ? 'بدون' : fmt(t)));
  }
  const input = h('input', { type: 'number', min: 1, max: 100000, inputmode: 'numeric', placeholder: 'رقم مخصص', 'aria-label': 'هدف مخصص' });
  const form = h(
    'form',
    {
      class: 'custom-form',
      onsubmit: (e: Event) => {
        e.preventDefault();
        const n = Math.floor(Number(input.value));
        if (n >= 1 && n <= 100000) apply(n);
      },
    },
    input,
    h('button', { type: 'submit', class: 'btn' }, 'تم'),
  );
  close = openSheet('عدد التسبيحات في الدورة', h('div', {}, opts, form));
}

export function renderTasbeeh(root: HTMLElement, store: AppStore, hooks: TasbeehHooks = {}): () => void {
  const dhikrBtn = h('button', { class: 'dhikr-button', 'data-testid': 'dhikr-button', onclick: () => openDhikrPicker(store) });
  const count = h('div', { class: 'count', 'data-testid': 'count', 'aria-live': 'polite' });
  const roundEl = h('div', { class: 'round', 'data-testid': 'round' });
  const ringFg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'ring');
  svg.setAttribute('aria-hidden', 'true');
  const ringBg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  for (const [c, cls] of [[ringBg, 'ring-bg'], [ringFg, 'ring-fg']] as const) {
    c.setAttribute('cx', '50');
    c.setAttribute('cy', '50');
    c.setAttribute('r', String(RING_R));
    c.setAttribute('class', cls);
  }
  ringFg.setAttribute('stroke-dasharray', String(RING_C));
  svg.append(ringBg, ringFg);

  const tapArea = h(
    'div',
    {
      class: 'tap-area',
      'data-testid': 'tap-area',
      role: 'button',
      'aria-label': 'سبّح',
      onpointerdown: (e: Event) => {
        e.preventDefault();
        tapArea.classList.remove('pulse');
        void tapArea.offsetWidth;
        tapArea.classList.add('pulse');
        if (hooks.onTap?.()) return;
        const st = store.get();
        if (st.autoSession?.dhikrId === st.activeDhikr) return; // auto-count owns this counter
        manualTap(store);
      },
    },
    svg,
    h('div', { class: 'count-wrap' }, count, roundEl),
  );

  const targetBtn = h('button', { class: 'chip', 'data-testid': 'target-button', onclick: () => openTargetPicker(store) });
  const resetBtn = h(
    'button',
    {
      class: 'chip ghost',
      'data-testid': 'reset-button',
      onclick: () => {
        let close = () => {};
        const doReset = () => {
          store.update((s) => ({ ...dropAuto(s), counters: { ...s.counters, [s.activeDhikr]: reset(counterFor(s, s.activeDhikr).target) } }));
          close();
        };
        close = openSheet(
          'تصفير العداد لهذا الذكر؟',
          h(
            'div',
            { class: 'auto-buttons gap' },
            h('button', { class: 'btn big', 'data-testid': 'reset-confirm', onclick: doReset }, 'نعم، صفّر'),
            h('button', { class: 'btn big secondary', 'data-testid': 'reset-cancel', onclick: () => close() }, 'إلغاء'),
          ),
        );
      },
    },
    'تصفير',
  );

  const modeBtn = h('button', { class: 'chip', 'data-testid': 'mode-button', onclick: () => openModePicker(store) });
  const controlsSlot = h('div', { class: 'controls-slot' });
  let controlsMode: string | null = null;
  let controlsCleanup: (() => void) | null = null;
  const mountControls = (mode: string) => {
    if (mode === controlsMode) return;
    controlsCleanup?.();
    controlsCleanup = null;
    controlsSlot.replaceChildren();
    controlsMode = mode;
    if (mode === 'auto') controlsCleanup = renderAutoControls(controlsSlot, store);
  };

  root.replaceChildren(h('section', { class: 'screen tasbeeh' }, dhikrBtn, tapArea, h('div', { class: 'chip-row center' }, targetBtn, modeBtn, resetBtn), controlsSlot));

  const paint = (s: AppState) => {
    const d = allDhikr(s.customDhikr).find((x) => x.id === s.activeDhikr);
    dhikrBtn.textContent = d?.text ?? '';
    const c = counterFor(s, s.activeDhikr);
    count.textContent = fmt(c.count);
    count.classList.toggle('long', c.count >= 1000);
    roundEl.textContent = `الدورة ${fmt(c.round)}`;
    targetBtn.textContent = targetLabel(c.target);
    const frac = c.target ? c.count / c.target : (c.count % 33) / 33;
    ringFg.setAttribute('stroke-dashoffset', String(RING_C * (1 - frac)));
    modeBtn.textContent = MODE_LABEL[s.settings.mode];
    tapArea.classList.toggle('auto-running', s.autoSession?.dhikrId === s.activeDhikr);
    mountControls(s.settings.mode);
  };
  paint(store.get());
  const unsub = store.subscribe(paint);
  if (!store.get().settings.modeChosen) openModePicker(store);
  return () => {
    unsub();
    controlsCleanup?.();
  };
}
