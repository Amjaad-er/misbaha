import { getPlatform } from '../platform/bridge';
import type { AppStore } from '../storage/appStore';
import type { Mode } from '../storage/store';
import { stopAuto } from './autoControls';
import { h } from './dom';
import { openSheet } from './sheet';

export const MODE_LABEL: Record<Mode, string> = { auto: '🔊 الجهاز يعد', bubble: '🫧 فقاعة عائمة', manual: '👆 عداد يدوي' };

const MODE_DESC: Record<Mode, string> = {
  auto: 'يزيد العداد لحاله بإيقاع هادي وأنت تسبّح معه، حتى لو طلعت تلعب أو ترد على رسائل.',
  bubble: 'دائرة صغيرة فوق أي تطبيق، تضغطها مع كل تسبيحة بدون ما تطلع من اللي أنت فيه.',
  manual: 'تضغط على الشاشة مع كل تسبيحة، مثل السبحة بالضبط.',
};

export function renderModePicker(root: HTMLElement, store: AppStore, onDone: () => void): void {
  const { isNative } = getPlatform();
  const current = store.get().settings;
  const list = h('div', { class: 'mode-list' });
  for (const m of ['auto', 'bubble', 'manual'] as Mode[]) {
    const unavailable = m === 'bubble' && !isNative;
    list.append(
      h(
        'button',
        {
          class: `mode-card${current.modeChosen && current.mode === m ? ' active' : ''}`,
          'data-mode': m,
          disabled: unavailable,
          onclick: () => {
            // Leaving auto mode ends its session, so no hidden counting continues.
            store.update((s) => ({ ...(m !== 'auto' && s.autoSession ? stopAuto(s, Date.now()) : s), settings: { ...s.settings, mode: m, modeChosen: true } }));
            onDone();
          },
        },
        h('strong', {}, MODE_LABEL[m]),
        h('span', { class: 'muted' }, unavailable ? 'متاحة في نسخة أندرويد' : MODE_DESC[m]),
      ),
    );
  }
  root.replaceChildren(list);
}

export function openModePicker(store: AppStore): void {
  const body = h('div');
  let close = () => {};
  renderModePicker(body, store, () => close());
  close = openSheet('كيف تبي تسبّح؟', body);
}
