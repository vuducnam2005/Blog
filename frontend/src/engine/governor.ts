const WINDOW = 45;
const BUDGET_MS = 18.5;
const STEP = 0.9;
const FLOOR = 0.5;

/**
 * Watches the average frame time and lowers the render scale by 10% whenever a
 * 45-frame window misses 60 fps. If three cuts in a row buy nothing, the limit
 * is not the GPU (a phone in low-power mode runs at 30 fps whatever we draw),
 * so the scale goes back up and the governor stands down.
 */
export class Governor {
  scale = 1;
  private sum = 0;
  private count = 0;
  private skip = 30;
  private last = 0;
  private futile = 0;
  private done = false;

  constructor(private readonly apply: (scale: number) => void) {}

  /** Ignore the next frames: they carry a resize, a compile or a tab switch. */
  settle(frames = 20): void {
    this.skip = frames;
    this.sum = 0;
    this.count = 0;
  }

  frame(ms: number): void {
    if (this.done || ms > 250) return;
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.sum += ms;
    if (++this.count < WINDOW) return;

    const mean = this.sum / WINDOW;
    this.sum = 0;
    this.count = 0;
    if (mean <= BUDGET_MS) {
      this.last = 0;
      this.futile = 0;
      return;
    }
    this.futile = this.last > 0 && mean > this.last * 0.97 ? this.futile + 1 : 0;
    this.last = mean;
    if (this.futile >= 3) {
      this.done = true;
      this.set(Math.min(1, this.scale / STEP ** 3));
    } else if (this.scale > FLOOR) {
      this.set(Math.max(FLOOR, this.scale * STEP));
    }
  }

  private set(scale: number): void {
    this.scale = scale;
    this.apply(scale);
    this.settle(6);
  }
}
