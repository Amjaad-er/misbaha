import type { AppStore } from '../storage/appStore';
import { h } from './dom';

export type Route = '/' | '/adhkar' | '/stats' | '/settings' | '/about';
export type ScreenRenderer = (root: HTMLElement, store: AppStore) => (() => void) | void;

const NAV: { route: Route; label: string; icon: string }[] = [
  { route: '/', label: 'المسبحة', icon: '📿' },
  { route: '/adhkar', label: 'الأذكار', icon: '📖' },
  { route: '/stats', label: 'الإحصائيات', icon: '📊' },
  { route: '/settings', label: 'الإعدادات', icon: '⚙️' },
];

export function currentRoute(): Route {
  const r = location.hash.replace(/^#/, '') || '/';
  return (['/', '/adhkar', '/stats', '/settings', '/about'] as Route[]).includes(r as Route) ? (r as Route) : '/';
}

export function applyTheme(store: AppStore): void {
  const { theme, fontScale } = store.get().settings;
  const el = document.documentElement;
  if (theme === 'system') el.removeAttribute('data-theme');
  else el.setAttribute('data-theme', theme);
  el.style.setProperty('--font-scale', String(fontScale));
}

/** Mounts shell (main + bottom nav) and a hash router. */
export function mountApp(app: HTMLElement, store: AppStore, screens: Record<Route, ScreenRenderer>): void {
  const main = h('main', { class: 'main' });
  const nav = h('nav', { class: 'bottom-nav', 'aria-label': 'التنقل' });
  for (const n of NAV) {
    nav.append(h('a', { href: `#${n.route}`, class: 'nav-item', 'data-route': n.route }, h('span', { class: 'nav-icon', 'aria-hidden': 'true' }, n.icon), h('span', { class: 'nav-label' }, n.label)));
  }
  app.replaceChildren(main, nav);

  let cleanup: (() => void) | void;
  const go = () => {
    cleanup?.();
    const r = currentRoute();
    for (const a of nav.querySelectorAll<HTMLElement>('.nav-item')) a.classList.toggle('active', a.dataset.route === r);
    cleanup = screens[r](main, store);
    main.scrollTop = 0;
  };
  window.addEventListener('hashchange', go);
  applyTheme(store);
  store.subscribe(() => applyTheme(store));
  go();
}
