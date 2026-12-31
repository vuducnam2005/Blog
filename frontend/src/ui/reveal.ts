/** Cards surface once as they enter the screen, then give their layer back. */
export function initReveal(): void {
  const cards = document.querySelectorAll<HTMLElement>('.reveal');
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      seen.unobserve(el);
      el.style.willChange = 'opacity, transform';
      el.classList.add('in');
      el.addEventListener('transitionend', () => (el.style.willChange = ''), { once: true });
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  cards.forEach((c) => seen.observe(c));
}
