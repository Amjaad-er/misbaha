import { PRESET_DHIKR } from '../core/dhikrList';
import type { Dhikr } from '../core/types';
import type { AppStore } from '../storage/appStore';
import { counterFor } from '../storage/store';
import { fmt, h } from './dom';
import { openSheet } from './sheet';

export function allDhikr(customDhikr: Dhikr[]): Dhikr[] {
  return [...PRESET_DHIKR, ...customDhikr];
}

export function openDhikrPicker(store: AppStore): void {
  const s = store.get();
  let close = () => {};
  const choose = (id: string) => {
    store.update((st) => ({ ...st, activeDhikr: id }));
    close();
  };

  const list = h('div', { class: 'dhikr-list' });
  for (const d of allDhikr(s.customDhikr)) {
    const c = counterFor(s, d.id);
    list.append(
      h(
        'button',
        { class: `dhikr-item${d.id === s.activeDhikr ? ' active' : ''}`, 'data-dhikr': d.id, onclick: () => choose(d.id) },
        h('span', { class: 'dhikr-item-text' }, d.text),
        h('span', { class: 'dhikr-item-count' }, fmt(c.count)),
      ),
    );
  }

  const input = h('input', { type: 'text', maxlength: 80, placeholder: 'اكتب ذكراً خاصاً…', 'data-testid': 'custom-input', 'aria-label': 'ذكر جديد' });
  const form = h(
    'form',
    {
      class: 'custom-form',
      'data-testid': 'custom-form',
      onsubmit: (e: Event) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        const id = `custom-${Date.now().toString(36)}`;
        store.update((st) => ({ ...st, customDhikr: [...st.customDhikr, { id, text, custom: true }], activeDhikr: id }));
        close();
      },
    },
    input,
    h('button', { type: 'submit', class: 'btn' }, 'إضافة'),
  );

  close = openSheet('اختر الذكر', h('div', {}, list, form));
}
