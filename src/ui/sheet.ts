import { h } from './dom';

/** Bottom sheet appended to body. Returns a close function. */
export function openSheet(title: string, content: HTMLElement): () => void {
  const close = () => backdrop.remove();
  const backdrop = h(
    'div',
    { class: 'sheet-backdrop', onclick: (e: Event) => e.target === backdrop && close() },
    h('div', { class: 'sheet', role: 'dialog', 'aria-label': title }, h('div', { class: 'sheet-handle' }), h('h2', { class: 'sheet-title' }, title), content),
  );
  document.body.append(backdrop);
  return close;
}
