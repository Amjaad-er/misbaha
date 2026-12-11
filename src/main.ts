import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/700.css';
import './styles.css';
import { createAppStore } from './storage/appStore';
import { load } from './storage/store';
import { renderAbout } from './ui/aboutView';
import { renderAdhkar } from './ui/adhkarView';
import { mountApp } from './ui/app';
import { renderSettings } from './ui/settingsView';
import { renderStats } from './ui/statsView';
import { renderTasbeeh } from './ui/tasbeeh';
import { registerServiceWorker } from './registerSW';

const store = createAppStore(load());

mountApp(document.getElementById('app')!, store, {
  '/': (root, s) => renderTasbeeh(root, s),
  '/adhkar': renderAdhkar,
  '/stats': renderStats,
  '/settings': renderSettings,
  '/about': renderAbout,
});

registerServiceWorker('../');
