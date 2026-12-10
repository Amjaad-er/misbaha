import './styles.css';
import { createAppStore } from './storage/appStore';
import { load } from './storage/store';
import { mountApp } from './ui/app';
import { h } from './ui/dom';
import { renderTasbeeh } from './ui/tasbeeh';

const store = createAppStore(load());
const placeholder = (title: string) => (root: HTMLElement) => {
  root.replaceChildren(h('section', { class: 'screen' }, h('h1', { class: 'screen-title' }, title)));
};

mountApp(document.getElementById('app')!, store, {
  '/': (root, s) => renderTasbeeh(root, s),
  '/adhkar': placeholder('الأذكار'),
  '/stats': placeholder('الإحصائيات'),
  '/settings': placeholder('الإعدادات'),
  '/about': placeholder('عن التطبيق'),
});
