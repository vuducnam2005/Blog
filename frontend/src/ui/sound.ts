import type { SpaceAudio } from '../audio/spaceAudio';
import type { BlackHoleEngine } from '../engine';

const FULL = 0.9;

const KEY = 'sound';
/** Events that browsers accept as permission to make noise; scrolling is not one. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

// Storage can be blocked; the choice then lasts for this visit only.
const recall = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};
const remember = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* nothing to do */
  }
};

/**
 * Sound is on unless the visitor turned it off before. Browsers keep a page
 * silent until it is touched, so it starts at once where that is allowed and
 * otherwise on the first press, tap or key. Until then the button pulses.
 */
export function initSound(engine: () => BlackHoleEngine | undefined, depth: () => number) {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-sound]');
  let ctx: AudioContext | undefined;
  let space: SpaceAudio | undefined;
  let on = recall();
  let quiet = false;
  let timer = 0;

  // Nothing may be queued while the browser holds the page silent, or it would all play at once later.
  const audible = () => on && ctx?.state === 'running';
  const level = () => (on ? (quiet ? FULL * 0.3 : FULL) : 0);

  const paint = () =>
    buttons.forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('on', on);
    });

  const beat = () => {
    const e = engine();
    if (e) {
      e.onShock = (strength) => audible() && space?.boom(strength);
      e.onSuck = (seconds, pan) => audible() && space?.fall(seconds, pan);
    }
    if (audible()) space?.tick(e?.dive ?? 0, depth());
  };

  /** Browsers may also stop us later: a phone call, another app, a locked screen. */
  const watch = (c: AudioContext) => {
    const show = () => buttons.forEach((b) => b.classList.toggle('waiting', on && c.state !== 'running'));
    c.addEventListener('statechange', show);
    show();
    return c;
  };

  const play = async () => {
    clearTimeout(timer);
    // Created and resumed inside the gesture itself: Safari insists on it.
    ctx ??= watch(new AudioContext({ latencyHint: 'playback' }));
    void ctx.resume();
    if (!space) {
      const { createSpaceAudio } = await import('../audio/spaceAudio');
      space ??= createSpaceAudio(ctx, matchMedia('(pointer: coarse)').matches);
    }
    if (!on) return;
    space.setLevel(level(), 3.2);
    clearInterval(timer);
    timer = window.setInterval(beat, 50);
  };

  const stop = () => {
    clearInterval(timer);
    space?.setLevel(0, 0.9);
    timer = window.setTimeout(() => ctx?.suspend(), 1400);
  };

  const wake = (e: Event) => {
    const onButton = e.target instanceof Element && e.target.closest('[data-sound]');
    if (on && !onButton && !audible()) void play();
  };

  let heard = false;
  buttons.forEach((b) => b.addEventListener('pointerdown', () => (heard = audible())));
  buttons.forEach((b) => b.addEventListener('click', (e) => {
    // Shown as on but still held silent by the browser: this press is the permission.
    if (on && !(e.detail ? heard : audible())) return void play();
    on = !on;
    // An iPhone switched to silent mutes web pages, which is right for a sound that
    // starts by itself. Asking for it with the button is different.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = on ? 'playback' : 'auto';
    remember(on);
    paint();
    buttons.forEach((q) => q.classList.remove('waiting'));
    if (on) void play();
    else stop();
  }));
  paint();
  GESTURES.forEach((g) => addEventListener(g, wake, { capture: true, passive: true }));
  // Visitors the browser already trusts hear it without touching anything.
  setTimeout(() => {
    if (!on || ctx) return;
    ctx = watch(new AudioContext({ latencyHint: 'playback' }));
    void ctx.resume().then(() => {
      if (on) void play();
    });
  }, 1500);
  document.addEventListener('visibilitychange', () => {
    if (on) void (document.hidden ? ctx?.suspend() : ctx?.resume());
  });

  return {
    /** Steps back while an article is open. */
    hush(value: boolean) {
      quiet = value;
      if (on) space?.setLevel(level(), 0.9);
    },
  };
}
