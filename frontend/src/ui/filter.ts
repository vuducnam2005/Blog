export function initFilter(): void {
  const grid = document.querySelector<HTMLElement>('.projects')!;
  const cards = [...grid.querySelectorAll<HTMLElement>('[data-tags]')];
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const id = button.dataset.filter!;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      button.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      grid.dataset.view = id;
      for (const card of cards) {
        card.hidden = id !== 'all' && !card.dataset.tags!.split(' ').includes(id);
        card.classList.add('in');
      }
    });
  }
}
