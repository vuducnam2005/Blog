import type { Chapters } from './chapters';

/** Keeps the dock pill and the top bar on the section being read. */
export function initNav(chapters: Chapters): void {
  const dock = document.querySelector<HTMLElement>('.dock')!;
  const dockLinks = [...dock.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
  const all = document.querySelectorAll<HTMLAnchorElement>('[data-nav]');
  let shown = -1;
  let queued = false;

  const update = () => {
    queued = false;
    const k = chapters.current();
    if (k === shown) return;
    shown = k;
    const id = chapters.sections[k]!.id;
    all.forEach((a) => (a.dataset.nav === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    // "Hành trình" has no slot of its own in the dock: stay on the last one passed.
    const ids = chapters.sections.slice(0, k + 1).map((s) => s.id);
    const slot = dockLinks.map((a) => ids.includes(a.dataset.nav!)).lastIndexOf(true);
    dock.style.setProperty('--slot', String(slot));
    dockLinks.forEach((a, i) => a.classList.toggle('on', i === slot));
  };

  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });
  update();
}
