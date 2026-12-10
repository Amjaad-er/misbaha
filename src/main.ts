import './styles.css';
import { createAppStore } from './storage/appStore';
import { load } from './storage/store';
import { renderAbout } from './ui/aboutView';
import { mountApp } from './ui/app';
import { h } from './ui/dom';
import { renderSettings } from './ui/settingsView';
import { renderStats } from './ui/statsView';
import { renderTasbeeh } from './ui/tasbeeh';

const store = createAppStore(load());
const placeholder = (title: string) => (root: HTMLElement) => {
  root.replaceChildren(h('section', { class: 'screen' }, h('h1', { class: 'screen-title' }, title)));
};

mountApp(document.getElementById('app')!, store, {
  '/': (root, s) => renderTasbeeh(root, s),
  '/adhkar': placeholder('الأذكار'),
  '/stats': renderStats,
  '/settings': renderSettings,
  '/about': renderAbout,
});
