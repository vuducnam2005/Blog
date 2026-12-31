import { icon } from './icons';

const IDLE = 2600;

/**
 * "Ẩn thông tin": clears every word off the page and leaves the scene alone.
 * Scrolling still dives, taps still throw planets. The way back stays on
 * screen, only dimmer while nothing moves; Esc works too.
 */
export function initGaze(changed: (on: boolean) => void): void {
  const root = document.documentElement;
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-gaze]');
  let on = false;
  let timer = 0;

  const stir = () => {
    root.classList.remove('still');
    clearTimeout(timer);
    if (on) timer = window.setTimeout(() => root.classList.add('still'), IDLE);
  };
  const set = (value: boolean) => {
    on = value;
    root.classList.toggle('gazing', on);
    const label = on ? 'Hiện thông tin' : 'Ẩn thông tin';
    buttons.forEach((b) => {
      b.innerHTML = `${icon(on ? 'eye' : 'eyeOff', 20)}<span>${label}</span>`;
      b.setAttribute('aria-label', label);
      b.title = label;
    });
    stir();
    changed(on);
  };

  buttons.forEach((b) => b.addEventListener('click', () => set(!on)));
  addEventListener('keydown', (e) => {
    if (on && e.key === 'Escape') set(false);
  });
  for (const type of ['pointermove', 'pointerdown', 'touchstart', 'keydown']) {
    addEventListener(type, () => on && stir(), { passive: true });
  }
}
