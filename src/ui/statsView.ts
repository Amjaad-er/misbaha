import { streak, todayCount, weekCount } from '../core/stats';
import type { AppStore } from '../storage/appStore';
import { fmt, h } from './dom';

export function renderStats(root: HTMLElement, store: AppStore): void {
  const { stats } = store.get();
  const now = new Date();
  const n = streak(stats, now);
  const tile = (label: string, value: number, id: string) => h('div', { class: 'tile card' }, h('div', { class: 'tile-value', 'data-testid': id }, fmt(value)), h('div', { class: 'tile-label muted' }, label));

  root.replaceChildren(
    h(
      'section',
      { class: 'screen' },
      h('h1', { class: 'screen-title' }, 'الإحصائيات'),
      h(
        'div',
        { class: 'streak card' },
        h('div', { class: 'streak-fire', 'aria-hidden': 'true' }, n > 0 ? '🔥' : '🌱'),
        h('div', {}, h('div', { class: 'streak-value', 'data-testid': 'streak' }, `${fmt(n)} يوم متتالي`), h('div', { class: 'muted' }, n > 0 ? 'استمر، الله يثبتك' : 'سبّح اليوم وابدأ سلسلتك')),
      ),
      h('div', { class: 'tiles' }, tile('اليوم', todayCount(stats, now), 'today'), tile('هذا الأسبوع', weekCount(stats, now), 'week'), tile('المجموع', stats.total, 'total')),
    ),
  );
}
