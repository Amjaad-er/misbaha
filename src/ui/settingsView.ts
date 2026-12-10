import { getPlatform } from '../platform/bridge';
import type { AppStore } from '../storage/appStore';
import type { Settings } from '../storage/store';
import { h } from './dom';
import { MODE_LABEL, openModePicker } from './modePicker';

const clampFont = (x: number) => Math.round(Math.min(1.6, Math.max(0.9, x)) * 10) / 10;

export function renderSettings(root: HTMLElement, store: AppStore): () => void {
  const set = (patch: Partial<Settings>) => store.update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  const themeRow = h('div', { class: 'chip-row' });
  const themes: [Settings['theme'], string][] = [['system', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']];
  for (const [t, label] of themes) themeRow.append(h('button', { class: 'chip', 'data-theme-option': t, onclick: () => set({ theme: t }) }, label));

  const fontValue = h('span', { class: 'muted' });
  const fontRow = h(
    'div',
    { class: 'chip-row' },
    h('button', { class: 'chip', 'data-testid': 'font-down', 'aria-label': 'تصغير الخط', onclick: () => set({ fontScale: clampFont(store.get().settings.fontScale - 0.1) }) }, 'A−'),
    fontValue,
    h('button', { class: 'chip', 'data-testid': 'font-up', 'aria-label': 'تكبير الخط', onclick: () => set({ fontScale: clampFont(store.get().settings.fontScale + 0.1) }) }, 'A+'),
  );

  const modeBtn = h('button', { class: 'chip', onclick: () => openModePicker(store) });

  let vibrateToggle: HTMLInputElement | null = null;
  const rows: HTMLElement[] = [
    h('div', { class: 'setting card' }, h('span', {}, 'المظهر'), themeRow),
    h('div', { class: 'setting card' }, h('span', {}, 'حجم الخط'), fontRow),
    h('div', { class: 'setting card' }, h('span', {}, 'طريقة التسبيح'), modeBtn),
  ];
  if (getPlatform().isNative) {
    vibrateToggle = h('input', { type: 'checkbox', 'data-testid': 'vibrate-each', onchange: () => set({ vibrateEachTick: vibrateToggle!.checked }) });
    rows.push(h('label', { class: 'setting card row' }, h('span', {}, 'اهتزاز مع كل تسبيحة', h('br'), h('small', { class: 'muted' }, 'يساعدك تمشي على الإيقاع وأنت في تطبيق ثاني')), vibrateToggle));
  }

  root.replaceChildren(
    h('section', { class: 'screen' }, h('h1', { class: 'screen-title' }, 'الإعدادات'), ...rows, h('a', { class: 'setting card row link', href: '#/about' }, h('span', {}, 'عن التطبيق'), h('span', { class: 'muted' }, '‹'))),
  );

  const paint = () => {
    const s = store.get().settings;
    for (const b of themeRow.querySelectorAll<HTMLElement>('[data-theme-option]')) b.classList.toggle('active', b.dataset.themeOption === s.theme);
    fontValue.textContent = `${Math.round(s.fontScale * 100)}%`;
    modeBtn.textContent = MODE_LABEL[s.mode];
    if (vibrateToggle) vibrateToggle.checked = s.vibrateEachTick;
  };
  paint();
  return store.subscribe(paint);
}
