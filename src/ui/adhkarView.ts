import { dayKey } from '../core/stats';
import { ADHKAR, type AdhkarSection } from '../data/adhkar';
import type { AppStore } from '../storage/appStore';
import type { AppState } from '../storage/store';
import { fmt, h } from './dom';

const ICONS: Record<AdhkarSection['id'], string> = { morning: '🌅', evening: '🌙', afterPrayer: '🕌', sleep: '😴' };

function remainingFor(s: AppState, sec: AdhkarSection, today: string): Record<string, number> {
  const p = s.adhkarProgress[sec.id];
  const base: Record<string, number> = {};
  for (const i of sec.items) base[i.id] = i.repeat;
  if (!p || p.day !== today) return base;
  for (const i of sec.items) if (p.remaining[i.id] !== undefined) base[i.id] = Math.max(0, Math.min(i.repeat, p.remaining[i.id]));
  return base;
}

export function renderAdhkar(root: HTMLElement, store: AppStore): void {
  const list = h('div', { class: 'section-list' });
  const today = dayKey(new Date());
  for (const sec of ADHKAR) {
    const rem = remainingFor(store.get(), sec, today);
    const doneCount = sec.items.filter((i) => rem[i.id] === 0).length;
    list.append(
      h(
        'button',
        { class: 'section-card card', 'data-section': sec.id, onclick: () => renderSection(root, store, sec) },
        h('span', { class: 'section-icon', 'aria-hidden': 'true' }, ICONS[sec.id]),
        h('span', { class: 'section-title' }, sec.title),
        h('span', { class: 'muted' }, `${fmt(doneCount)} / ${fmt(sec.items.length)}`),
      ),
    );
  }
  root.replaceChildren(h('section', { class: 'screen' }, h('h1', { class: 'screen-title' }, 'الأذكار'), list));
}

function renderSection(root: HTMLElement, store: AppStore, sec: AdhkarSection): void {
  const today = dayKey(new Date());
  const cards = h('div', { class: 'zikr-list' });
  const doneMsg = h('div', { class: 'done-msg card', hidden: true }, 'تقبّل الله منك 🤍');

  const save = (rem: Record<string, number>) => store.update((s) => ({ ...s, adhkarProgress: { ...s.adhkarProgress, [sec.id]: { day: today, remaining: rem } } }));

  const paintCard = (el: HTMLElement, left: number) => {
    el.querySelector('[data-testid="remaining"]')!.textContent = fmt(left);
    el.classList.toggle('done', left === 0);
  };

  for (const item of sec.items) {
    const noteEl = item.note ? h('details', { class: 'zikr-note', onclick: (e: Event) => e.stopPropagation() }, h('summary', {}, 'الفضل'), h('p', {}, item.note)) : null;
    const el = h(
      'article',
      {
        class: 'zikr card',
        'data-zikr': item.id,
        role: 'button',
        tabindex: 0,
        onclick: () => {
          const rem = remainingFor(store.get(), sec, today);
          if (rem[item.id] === 0) return;
          rem[item.id] -= 1;
          save(rem);
          paintCard(el, rem[item.id]);
          try {
            navigator.vibrate?.(rem[item.id] === 0 ? 60 : 15);
          } catch {
            /* unsupported */
          }
          if (rem[item.id] === 0) {
            const next = el.nextElementSibling as HTMLElement | null;
            next?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          doneMsg.hidden = !sec.items.every((i) => rem[i.id] === 0);
        },
      },
      h('p', { class: 'zikr-text' }, item.text),
      h('div', { class: 'zikr-foot' }, noteEl, h('span', { class: 'zikr-count' }, h('span', { 'data-testid': 'remaining' }), h('small', { class: 'muted' }, ` / ${fmt(item.repeat)}`))),
    );
    cards.append(el);
  }

  root.replaceChildren(
    h('section', { class: 'screen' }, h('div', { class: 'section-head' }, h('button', { class: 'chip', onclick: () => renderAdhkar(root, store) }, '‹ رجوع'), h('h1', { class: 'screen-title' }, sec.title)), h('p', { class: 'muted small hint' }, 'اضغط على الذكر مع كل مرة تقوله'), cards, doneMsg),
  );
  const rem = remainingFor(store.get(), sec, today);
  for (const el of cards.querySelectorAll<HTMLElement>('[data-zikr]')) paintCard(el, rem[el.dataset.zikr!]);
  doneMsg.hidden = !sec.items.every((i) => rem[i.id] === 0);
}
