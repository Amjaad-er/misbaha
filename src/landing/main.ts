// Landing page: wires the "جرّبها الحين" demo misbaha. No libraries.
import './landing.css';
import { registerServiceWorker } from '../registerSW';
import { beadLayout, demoView, DEMO_ADHKAR } from './demo';

const BEAD_BASE =
  'position: absolute; width: 18px; height: 18px; border-radius: 50%; transition: background 0.3s, transform 0.2s; box-shadow: 0 2px 3px rgba(74,24,32,0.25);';
const BEAD_ON = 'radial-gradient(circle at 35% 30%, #d47a86, #8e3b46 55%, #4a1820)';
const BEAD_OFF = 'radial-gradient(circle at 35% 30%, #fffaf2, #eadbc8 60%, #c8b096)';
const PICK_BASE = 'border-radius: 999px; padding: 10px 18px; font-size: 15px; min-height: 44px; ';
const PICK_ON = 'background: #8e3b46; color: #fffdfa; border: 1px solid #8e3b46';
const PICK_OFF = 'background: #fffdfa; color: #4a1820; border: 1px solid #d9c6b3';

function mountDemo(): void {
  const $ = (id: string) => document.getElementById(id);
  const picks = $('demo-adhkar');
  const beadsBox = $('demo-beads');
  const tap = $('demo-tap');
  const reset = $('demo-reset');
  const countEl = $('demo-count');
  const currentEl = $('demo-current');
  const roundsEl = $('demo-rounds');
  if (!picks || !beadsBox || !tap || !reset || !countEl || !currentEl || !roundsEl) return;

  let count = 0;
  let sel = 0;

  const beads = beadLayout().map(({ left, top }) => {
    const b = document.createElement('span');
    b.style.cssText = `${BEAD_BASE} left: ${left.toFixed(1)}px; top: ${top.toFixed(1)}px; background: ${BEAD_OFF}`;
    beadsBox.append(b);
    return b;
  });

  const buttons = DEMO_ADHKAR.map((text, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', () => {
      sel = i;
      count = 0;
      render();
    });
    picks.append(b);
    return b;
  });

  function render(): void {
    const { inRound, rounds } = demoView(count);
    beads.forEach((b, i) => {
      const on = i < inRound;
      b.style.background = on ? BEAD_ON : BEAD_OFF;
      b.style.transform = on && i === inRound - 1 ? 'scale(1.25)' : '';
    });
    countEl!.textContent = String(count);
    currentEl!.textContent = DEMO_ADHKAR[sel];
    roundsEl!.textContent = String(rounds);
    buttons.forEach((b, i) => {
      b.style.cssText = PICK_BASE + (i === sel ? PICK_ON : PICK_OFF);
      b.setAttribute('aria-pressed', String(i === sel));
    });
  }

  tap.addEventListener('click', () => {
    count++;
    render();
  });
  reset.addEventListener('click', () => {
    count = 0;
    render();
  });
  render();
}

mountDemo();
registerServiceWorker('./');
