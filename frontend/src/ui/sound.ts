import type { SpaceAudio } from '../audio/spaceAudio';
import type { BlackHoleEngine } from '../engine';

const FULL = 0.9;

/**
 * Sound is off until asked for: browsers forbid autoplay, and a recruiter's
 * open-plan office would too. The synth is only downloaded on the first press.
 */
export function initSound(engine: () => BlackHoleEngine | undefined, depth: () => number) {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-sound]');
  let ctx: AudioContext | undefined;
  let space: SpaceAudio | undefined;
  let on = false;
  let quiet = false;
  let timer = 0;

  const level = () => (on ? (quiet ? FULL * 0.3 : FULL) : 0);

  const paint = () =>
    buttons.forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('on', on);
    });

  const beat = () => {
    const e = engine();
    if (e) {
      e.onShock = (strength) => on && space?.boom(strength);
      e.onSuck = (seconds, pan) => on && space?.fall(seconds, pan);
    }
    space?.tick(e?.dive ?? 0, depth());
  };

  const toggle = async () => {
    on = !on;
    paint();
    clearTimeout(timer);
    if (on) {
      // Created and resumed inside the click itself: Safari insists on it.
      ctx ??= new AudioContext({ latencyHint: 'playback' });
      void ctx.resume();
      if (!space) {
        const { createSpaceAudio } = await import('../audio/spaceAudio');
        space ??= createSpaceAudio(ctx, matchMedia('(pointer: coarse)').matches);
      }
      if (!on) return;
      space.setLevel(level(), 3.2);
      clearInterval(timer);
      timer = window.setInterval(beat, 50);
    } else {
      clearInterval(timer);
      space?.setLevel(0, 0.9);
      timer = window.setTimeout(() => ctx?.suspend(), 1400);
    }
  };

  buttons.forEach((b) => b.addEventListener('click', () => void toggle()));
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
