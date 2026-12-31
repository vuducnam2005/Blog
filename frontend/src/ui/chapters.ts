/**
 * Maps scroll position to a chapter position (0 = hero, 6 = contact). Section
 * offsets are cached and re-read only when the layout changes, so the frame
 * loop reads nothing but scrollY.
 */
export class Chapters {
  readonly sections = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
  private stops: { y: number; s: number }[] = [];
  private tops: number[] = [];

  constructor() {
    this.measure();
    new ResizeObserver(() => this.measure()).observe(document.body);
  }

  /** Arrow function: handed to the engine as a callback. */
  readonly progress = (): number => {
    const stops = this.stops;
    const y = scrollY;
    if (y <= stops[0]!.y) return stops[0]!.s;
    for (let i = 1; i < stops.length; i++) {
      const b = stops[i]!;
      if (y > b.y) continue;
      const a = stops[i - 1]!;
      return a.s + ((b.s - a.s) * (y - a.y)) / Math.max(b.y - a.y, 1);
    }
    return stops[stops.length - 1]!.s;
  };

  /** Distance scrolled in screen heights. */
  readonly travel = (): number => scrollY / innerHeight;

  /** Index of the section under the reading line. */
  current(): number {
    const line = scrollY + innerHeight * 0.42;
    let k = 0;
    while (k + 1 < this.tops.length && this.tops[k + 1]! <= line) k++;
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) k = this.tops.length - 1;
    return k;
  }

  private measure(): void {
    const vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    this.tops = this.sections.map((el) => el.offsetTop);
    this.stops = [];
    this.sections.forEach((el, k) => {
      const top = el.offsetTop;
      const last = k === this.sections.length - 1;
      const arrive = k === 0 ? 0 : top - vh * 0.12;
      this.stops.push({ y: last ? Math.min(arrive, max) : arrive, s: k });
      // Tall sections keep drifting a little instead of racing to the next shot.
      const leave = top + el.offsetHeight - vh;
      if (!last && leave > arrive + vh * 0.3) this.stops.push({ y: leave, s: k + 0.22 });
    });
  }
}
