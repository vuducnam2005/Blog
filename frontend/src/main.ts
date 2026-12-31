import './styles/index.css';
import type { BlackHoleEngine } from './engine';
import { Chapters } from './ui/chapters';
import { initFilter } from './ui/filter';
import { initGaze } from './ui/gaze';
import { initNav } from './ui/nav';
import { initReader } from './ui/reader';
import { initReveal } from './ui/reveal';
import { initSound } from './ui/sound';

const chapters = new Chapters();
let engine: BlackHoleEngine | undefined;
let reading = false;
let gazing = false;

initNav(chapters);
initFilter();
initReveal();
const sound = initSound(() => engine, () => chapters.progress() / (chapters.sections.length - 1));
initReader((open) => {
  reading = open;
  sound.hush(open);
  engine?.setPaused(open);
});

initGaze((on) => {
  gazing = on;
  engine?.setGaze(on);
});

/** The page is complete without this: three.js arrives after first paint. */
async function openSpace(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#space')!;
  try {
    const [{ BlackHoleEngine }, { initGestures }] = await Promise.all([import('./engine'), import('./ui/gestures')]);
    engine = new BlackHoleEngine({
      canvas,
      progress: chapters.progress,
      travel: chapters.travel,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    document.documentElement.dataset.tier = engine.profile.tier;
    engine.setPaused(reading);
    engine.setGaze(gazing);
    initGestures(engine);
    await engine.start();
    canvas.classList.add('lit');
    if (import.meta.env.DEV) Object.assign(window, { engine });
  } catch (error) {
    // No WebGL2 or no HDR targets: the painted backdrop in base.css stays.
    console.warn('Không dựng được cảnh 3D, dùng nền tĩnh.', error);
    canvas.remove();
    document.documentElement.classList.add('flat');
  }
}

const whenIdle = (run: () => void) =>
  'requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 600 }) : setTimeout(run, 120);
if (document.readyState === 'complete') whenIdle(openSpace);
else addEventListener('load', () => whenIdle(openSpace), { once: true });
