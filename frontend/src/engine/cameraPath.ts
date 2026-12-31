import { CatmullRomCurve3, MathUtils, type PerspectiveCamera, Vector3 } from 'three';

interface Shot {
  /** Orbit angle, elevation and roll in degrees; distance in r_s. */
  az: number;
  /** Orbit angle on a narrow screen, where the companion star needs a closer line. */
  azTall?: number;
  el: number;
  roll: number;
  dist: number;
  fov: number;
  /** Half-width in r_s that must stay in frame on a narrow screen. */
  fit: number;
  /** Look-at offset from the hole: screen right, up. */
  aim: [number, number];
  /** Where the hole sits on screen, in NDC: landscape, then portrait. */
  at: [number, number];
  atTall: [number, number];
  exposure: number;
  /** Brightness of the gas torn off the companion star. */
  stream: number;
  /** Simulation speed; below 1 is time dilation. */
  time: number;
}

// One shot per chapter: hero, profile, skills, journey, projects, blog, contact.
// Distance and `fit` only ever shrink: scrolling down is falling in, scrolling
// up is climbing back out.
const SHOTS: Shot[] = [
  { az: 30, el: 11, roll: 8, dist: 23, fov: 42, fit: 7, aim: [0, 0], at: [0.42, 0.04], atTall: [0, 0.1], exposure: 1, stream: 0.2, time: 1 },
  { az: 56, el: 8, roll: 5, dist: 16.5, fov: 44, fit: 5.9, aim: [1.2, 0.1], at: [0.4, 0.05], atTall: [0, 0.46], exposure: 0.66, stream: 0.25, time: 0.95 },
  { az: 86, el: 1.9, roll: -3, dist: 13.2, fov: 47, fit: 5.1, aim: [0, 0.2], at: [0.2, 0.2], atTall: [0, 0.46], exposure: 0.66, stream: 0.4, time: 0.9 },
  { az: 122, azTall: 143, el: 11, roll: -6, dist: 11.4, fov: 50, fit: 4.6, aim: [-1.2, 0.3], at: [0.1, 0.24], atTall: [0.1, 0.4], exposure: 0.74, stream: 1, time: 0.85 },
  { az: 166, el: 28, roll: 5, dist: 9.6, fov: 50, fit: 4, aim: [0, 0], at: [0.24, 0.1], atTall: [0, 0.46], exposure: 0.48, stream: 0.5, time: 0.75 },
  { az: 204, el: 13, roll: 9, dist: 7.7, fov: 52, fit: 3.5, aim: [0, 0], at: [0.4, 0.06], atTall: [0, 0.46], exposure: 0.46, stream: 0.3, time: 0.5 },
  { az: 236, el: 8, roll: -6, dist: 5.9, fov: 56, fit: 3, aim: [0, 0], at: [0, 0.14], atTall: [0, 0.44], exposure: 0.48, stream: 0.3, time: 0.28 },
];

export const CHAPTERS = SHOTS.length;

const smooth = (t: number) => t * t * (3 - 2 * t);

export class CameraPath {
  exposure = 1;
  stream = 1;
  time = 1;
  /** 1 when no text shares the screen: the hole moves to the middle and nothing is dimmed for legibility. */
  open = 0;
  private curve!: CatmullRomCurve3;
  private readonly pos = new Vector3();
  private readonly aim = new Vector3();
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private tall = 0;
  private fovAdd = 0;

  constructor(private readonly camera: PerspectiveCamera) {
    this.frame(1.6);
  }

  /** Portrait auto-framing: back away until `fit` spans the narrow side. */
  frame(aspect: number): void {
    this.tall = smooth(MathUtils.clamp((1.05 - aspect) / 0.35, 0, 1));
    this.fovAdd = this.tall * 8;
    const points = SHOTS.map((s) => {
      const half = Math.tan(MathUtils.degToRad(s.fov + this.fovAdd) / 2);
      const dist = Math.max(s.dist, s.fit / (half * aspect));
      const az = MathUtils.degToRad(MathUtils.lerp(s.az, s.azTall ?? s.az, this.tall));
      // Backing away at the same angle would lift the edge-on shot off the disc.
      const el = Math.asin((Math.sin(MathUtils.degToRad(s.el)) * s.dist) / (s.el < 5 ? dist : s.dist));
      return new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist);
    });
    this.curve = new CatmullRomCurve3(points, false, 'centripetal');
    this.camera.aspect = aspect;
  }

  /**
   * @param s chapter position, 0..CHAPTERS-1
   * @param dolly extra distance factor, 1 = none
   * @param rush scroll momentum, 1 = diving in, -1 = pulling out
   */
  update(s: number, dolly: number, driftX: number, driftY: number, rush: number): void {
    const cam = this.camera;
    s = MathUtils.clamp(s, 0, CHAPTERS - 1);
    const i = Math.min(Math.floor(s), CHAPTERS - 2);
    const t = smooth(s - i);
    const a = SHOTS[i]!;
    const b = SHOTS[i + 1]!;
    const mix = (x: number, y: number) => x + (y - x) * t;

    this.exposure = mix(a.exposure, b.exposure);
    this.exposure += (Math.max(this.exposure, 0.8) - this.exposure) * this.open;
    this.stream = mix(a.stream, b.stream);
    this.time = mix(a.time, b.time);

    // Momentum lunges past the resting distance while the lens opens a little.
    // The lunge must outweigh the lens, or the hole would shrink as you dive.
    const lunge = rush > 0 ? 1 - 0.27 * rush : 1 - 0.24 * rush;
    this.curve.getPoint(s / (CHAPTERS - 1), this.pos).multiplyScalar(dolly * lunge);
    const dist = this.pos.length();
    this.right.set(this.pos.z, 0, -this.pos.x).normalize();
    this.up.crossVectors(this.pos, this.right).normalize();
    this.pos.addScaledVector(this.right, driftX * dist * 0.05).addScaledVector(this.up, driftY * dist * 0.035);

    const wide = 1 - this.tall;
    this.aim.set(0, 0, 0)
      .addScaledVector(this.right, mix(a.aim[0], b.aim[0]) * wide)
      .addScaledVector(this.up, mix(a.aim[1], b.aim[1]) * wide);

    cam.position.copy(this.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.aim);
    cam.rotateZ(MathUtils.degToRad(mix(a.roll, b.roll)));
    cam.fov = mix(a.fov, b.fov) + this.fovAdd + (rush > 0 ? 6 : 3) * rush;
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    // Lens shift: slides the hole across the screen without turning the camera.
    const e = cam.projectionMatrix.elements;
    const shift = 1 - this.open;
    e[8] = -(mix(a.at[0], b.at[0]) * wide + mix(a.atTall[0], b.atTall[0]) * this.tall) * shift;
    e[9] = -(mix(a.at[1], b.at[1]) * wide + mix(a.atTall[1], b.atTall[1]) * this.tall) * shift;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
}
