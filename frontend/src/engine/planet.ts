import {
  Group, IcosahedronGeometry, MathUtils, type Mesh, PlaneGeometry, RingGeometry, Vector3, Vector4,
} from 'three';
import { mesh, quad, rockGeometry, seeded, streakMaterial } from './fields';
import { shader, type Uniforms } from './material';
import chunkVert from './shaders/chunk.vert?raw';
import debrisFrag from './shaders/debris.frag?raw';
import novaFrag from './shaders/nova.frag?raw';
import novaVert from './shaders/nova.vert?raw';
import path from './shaders/planet-path.glsl?raw';
import planetFrag from './shaders/planet.frag?raw';
import planetVert from './shaders/planet.vert?raw';
import ringFrag from './shaders/ring.frag?raw';
import ringVert from './shaders/ring.vert?raw';

const KINDS = [
  new Vector3(0.30, 0.62, 1.0), // ocean world
  new Vector3(1.0, 0.66, 0.32), // gas giant, with rings
  new Vector3(0.80, 0.42, 1.0), // violet ice
];
const AFTERMATH = 5.2;

export interface Launch {
  axisX: Vector3;
  axisY: Vector3;
  radius: number;
  burstRadius: number;
  /** Orbit it drops to first, so the whole plunge stays on screen. */
  settle: number;
  angle: number;
  size: number;
  seconds: number;
}

/**
 * 6. A planet falls in: stretched, cracked open, blown apart, and its pieces
 * swallowed. The CPU moves two numbers per frame; the rest is vertex shaders.
 */
export class PlanetFall {
  readonly object = new Group();
  readonly power = { value: 1 };
  private readonly fall = { value: 0 };
  private readonly since = { value: -1 };
  private readonly size = { value: 1 };
  private readonly kind = { value: 0 };
  private readonly tint = { value: KINDS[0]!.clone() };
  private readonly axisX = { value: new Vector3(1, 0, 0) };
  private readonly axisY = { value: new Vector3(0, 1, 0) };
  private readonly orbit = { value: new Vector4() };
  private readonly ring: Mesh;
  private readonly before: Mesh[];
  private readonly after: Mesh[];
  private seconds = 8;
  private next = 0;

  constructor(sparks: number, tail: number, chunks: number, shared: Uniforms) {
    const uniforms: Uniforms = {
      ...shared,
      uFall: this.fall, uSince: this.since, uSize: this.size, uKind: this.kind, uTint: this.tint,
      uAxisX: this.axisX, uAxisY: this.axisY, uOrbit: this.orbit, uPower: this.power,
    };
    const planet = mesh(new IcosahedronGeometry(1, 18), shader(path + planetVert, planetFrag, { uniforms }), 2);
    const ice = shader(path + ringVert, ringFrag, { uniforms });
    Object.assign(ice, { transparent: true, side: 2, depthWrite: false });
    this.ring = mesh(new RingGeometry(1.35, 2.3, 96, 4), ice, 3);
    const strands = mesh(seeded(quad(), tail), streakMaterial('TAIL', uniforms, path), 6);
    const pieces = mesh(seeded(rockGeometry(), chunks), shader(path + chunkVert, debrisFrag, { uniforms }), 2);
    const fire = mesh(seeded(quad(), sparks), streakMaterial('BLAST', uniforms, path), 6);
    const nova = mesh(new PlaneGeometry(2, 2), shader(path + novaVert, novaFrag, { uniforms, glow: true, depthTest: false }), 7);
    this.before = [planet, strands];
    this.after = [pieces, fire];
    this.object.add(planet, this.ring, strands, pieces, fire, nova);
    this.object.visible = false;
  }

  get idle(): boolean {
    return !this.object.visible;
  }

  /** 0 at launch, 1 from the burst on. */
  get progress(): number {
    return this.fall.value;
  }

  launch(l: Launch): void {
    this.axisX.value.copy(l.axisX);
    this.axisY.value.copy(l.axisY);
    this.orbit.value.set(l.radius, l.burstRadius, l.angle, l.settle);
    this.size.value = l.size;
    this.seconds = l.seconds;
    this.kind.value = this.next;
    this.tint.value.copy(KINDS[this.next]!);
    this.next = (this.next + 1) % KINDS.length;
    this.fall.value = 0;
    this.since.value = -1;
    this.object.visible = true;
    this.stage(false);
  }

  /** @returns true on the frame the planet bursts */
  advance(dt: number): boolean {
    if (this.idle) return false;
    if (this.fall.value < 1) {
      this.fall.value = Math.min(this.fall.value + dt / this.seconds, 1);
      if (this.fall.value < 1) return false;
      this.since.value = 0;
      this.stage(true);
      return true;
    }
    this.since.value += dt;
    this.before[0]!.visible = this.since.value < 0.1;
    if (this.since.value > AFTERMATH) this.object.visible = false;
    return false;
  }

  /** Same curve as planetAt() in planet-path.glsl. */
  position(out: Vector3): Vector3 {
    const o = this.orbit.value;
    const q = 1 - MathUtils.clamp(this.fall.value, 0, 1);
    const r = o.y + (o.w - o.y) * q ** 0.8 + (o.x - o.w) * q ** 5;
    const a = o.z - 5.9 * (0.62 * (1 - q) + 0.38 * (1 - Math.sqrt(q)));
    return out.set(0, 0, 0)
      .addScaledVector(this.axisX.value, Math.cos(a) * r)
      .addScaledVector(this.axisY.value, Math.sin(a) * r);
  }

  private stage(burst: boolean): void {
    this.before.forEach((m) => (m.visible = true));
    this.after.forEach((m) => (m.visible = burst));
    this.ring.visible = !burst && this.kind.value === 1;
  }
}
