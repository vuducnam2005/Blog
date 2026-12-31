import type { BlackHoleEngine } from '../engine';

const INTERACTIVE = 'a, button, input, dialog, .glass, .dock, .topbar';

/** Fingers and pointers feed photons to the hole; a double tap throws in a planet. */
export function initGestures(engine: BlackHoleEngine): void {
  const inSpace = (t: EventTarget | null) => !(t instanceof Element && t.closest(INTERACTIVE));
  let x = 0, y = 0, at = 0;

  const trail = (cx: number, cy: number, now: number, gap: number, count: number) => {
    if (now - at < 34 || Math.hypot(cx - x, cy - y) < gap) return;
    x = cx;
    y = cy;
    at = now;
    engine.suck(cx, cy, count);
  };

  // Touch events, not pointer events: they keep coming while the page scrolls.
  let tapT = 0, tapX = 0, tapY = 0, moved = false;
  addEventListener('touchstart', (e) => {
    const t = e.touches[0]!;
    moved = false;
    x = t.clientX;
    y = t.clientY;
    at = e.timeStamp;
    engine.suck(x, y, inSpace(e.target) ? 26 : 10);
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    moved = true;
    const t = e.touches[0]!;
    trail(t.clientX, t.clientY, e.timeStamp, 12, 6);
  }, { passive: true });
  addEventListener('touchend', (e) => {
    if (moved || !inSpace(e.target)) return;
    const t = e.changedTouches[0]!;
    if (e.timeStamp - tapT < 330 && Math.hypot(t.clientX - tapX, t.clientY - tapY) < 40) {
      engine.hurl(t.clientX, t.clientY);
      tapT = 0;
    } else {
      tapT = e.timeStamp;
      tapX = t.clientX;
      tapY = t.clientY;
    }
  }, { passive: true });

  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    engine.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    trail(e.clientX, e.clientY, e.timeStamp, 22, 4);
  }, { passive: true });
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && inSpace(e.target)) engine.suck(e.clientX, e.clientY, 34);
  }, { passive: true });
  addEventListener('dblclick', (e) => inSpace(e.target) && engine.hurl(e.clientX, e.clientY));
}
