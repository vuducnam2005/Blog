import { keepCodes } from './text';
import { articles } from '../data/articles';

/**
 * Bottom-sheet article reader. Native <dialog> supplies focus trapping, Escape
 * and an inert page behind it; this adds the slide, the reading progress and
 * swipe-down-to-dismiss.
 */
export function initReader(onToggle: (open: boolean) => void): void {
  const dialog = document.querySelector<HTMLDialogElement>('.reader')!;
  const sheet = dialog.querySelector<HTMLElement>('.sheet')!;
  const body = dialog.querySelector<HTMLElement>('.sheet-body')!;
  const title = dialog.querySelector<HTMLElement>('#reader-title')!;
  const tag = dialog.querySelector<HTMLElement>('.sheet-tag')!;
  const prose = dialog.querySelector<HTMLElement>('.prose')!;
  const bar = dialog.querySelector<HTMLElement>('.sheet-progress i')!;
  let closing = 0;

  const progress = () => {
    const max = body.scrollHeight - body.clientHeight;
    bar.style.transform = `scaleX(${max > 4 ? Math.min(body.scrollTop / max, 1) : 1})`;
  };

  const open = (index: number) => {
    const a = articles[index];
    if (!a) return;
    clearTimeout(closing);
    title.textContent = keepCodes(a.fullTitle);
    tag.textContent = `${a.tag}, ${a.minutes} phút đọc`;
    prose.innerHTML = keepCodes(a.body);
    sheet.style.transform = '';
    dialog.showModal();
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
    document.documentElement.classList.add('reading');
    requestAnimationFrame(() => dialog.classList.add('open'));
    progress();
    onToggle(true);
  };

  const close = () => {
    if (!dialog.open || !dialog.classList.contains('open')) return;
    dialog.classList.remove('open');
    sheet.style.transform = '';
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380;
    closing = window.setTimeout(() => {
      dialog.close();
      document.documentElement.classList.remove('reading');
      onToggle(false);
    }, wait);
  };

  document.querySelectorAll<HTMLButtonElement>('[data-article]').forEach((b) =>
    b.addEventListener('click', () => open(Number(b.dataset.article))));
  dialog.querySelector('.sheet-close')!.addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener('click', (e) => e.target === dialog && close());
  body.addEventListener('scroll', progress, { passive: true });

  // Swipe down: from the bar at any time, from the text only when it is at the top.
  let startY = 0, startX = 0, startT = 0, pull = 0;
  let state: 'idle' | 'armed' | 'dragging' = 'idle';
  sheet.addEventListener('touchstart', (e) => {
    const t = e.touches[0]!;
    const onBar = !!(e.target as Element).closest('[data-drag]');
    state = e.touches.length === 1 && (onBar || body.scrollTop <= 0) ? 'armed' : 'idle';
    startY = t.clientY;
    startX = t.clientX;
    startT = e.timeStamp;
    pull = 0;
  }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (state === 'idle') return;
    const t = e.touches[0]!;
    const dy = t.clientY - startY;
    if (state === 'armed') {
      if (Math.abs(dy) < 6 && Math.abs(t.clientX - startX) < 6) return;
      state = dy > Math.abs(t.clientX - startX) ? 'dragging' : 'idle';
      if (state === 'idle') return;
      dialog.classList.add('dragging');
    }
    e.preventDefault();
    pull = Math.max(dy, 0);
    sheet.style.transform = `translate3d(0, ${pull}px, 0)`;
  }, { passive: false });
  const release = (e: TouchEvent) => {
    if (state !== 'dragging') return;
    state = 'idle';
    dialog.classList.remove('dragging');
    const speed = pull / Math.max(e.timeStamp - startT, 1);
    if (pull > sheet.offsetHeight * 0.22 || (speed > 0.55 && pull > 40)) close();
    else sheet.style.transform = '';
  };
  sheet.addEventListener('touchend', release);
  sheet.addEventListener('touchcancel', release);
}
