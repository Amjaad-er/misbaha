import { APP_NAME, APP_VERSION, DOWNLOAD_URL } from '../config';
import type { AppStore } from '../storage/appStore';
import { h } from './dom';

export function renderAbout(root: HTMLElement, _store: AppStore): void {
  root.replaceChildren(
    h(
      'section',
      { class: 'screen about' },
      h('div', { class: 'about-mark', 'aria-hidden': 'true' }, '📿'),
      h('h1', { class: 'screen-title' }, APP_NAME),
      h('p', { class: 'muted' }, 'النسخة ', h('span', { 'data-testid': 'version', dir: 'ltr' }, APP_VERSION)),
      h('p', { class: 'card' }, 'مجاني بالكامل، بدون إعلانات، وبياناتك على جهازك فقط. التطبيق ما يتصل بأي سيرفر.'),
      DOWNLOAD_URL ? h('p', { class: 'muted small' }, 'لتحميل آخر نسخة: ', h('span', { dir: 'ltr' }, DOWNLOAD_URL)) : null,
      h('p', { class: 'muted small' }, 'لا تنسانا من دعائك 🤍'),
      h('a', { class: 'chip', href: '#/settings' }, 'رجوع'),
    ),
  );
}
