import {
  Group, MathUtils, type Mesh, RingGeometry, Vector3, Vector4,
} from 'three';
import { crustGeometry } from './crust';
import { mesh, quad, rnd, rockGeometry, seeded, streakMaterial } from './fields';
import { shader, type Uniforms } from './material';
import { fullscreenTriangle } from './post';
import type { Profile } from './quality';
import chunkVert from './shaders/chunk.vert?raw';
import debrisFrag from './shaders/debris.frag?raw';
import novaFrag from './shaders/nova.frag?raw';
import novaVert from './shaders/nova.vert?raw';
import path from './shaders/planet-path.glsl?raw';
import planetFrag from './shaders/planet.frag?raw';
import planetVert from './shaders/planet.vert?raw';
import rock from './shaders/rock.glsl?raw';
import ringFrag from './shaders/ring.frag?raw';
import ringVert from './shaders/ring.vert?raw';

const KINDS = [
  new Vector3(0.26, 0.52, 1.0), // ocean world
  new Vector3(0.95, 0.70, 0.44), // gas giant, with rings
  new Vector3(0.60, 0.62, 1.0), // ice moon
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
  private readonly after: Mesh[];
  private seconds = 8;
  private next = 0;

  /** @param blast lights everything else in the scene: position, and power in w */
  constructor(p: Profile, private readonly blast: { value: Vector4 }, shared: Uniforms) {
    const sparks = Math.round(p.infall * 0.17);
    const tail = Math.round(p.infall * 0.08);
    const chunks = Math.round(p.debris * 0.4);
    const uniforms: Uniforms = {
      ...shared,
      uFall: this.fall, uSince: this.since, uSize: this.size, uKind: this.kind, uTint: this.tint,
      uAxisX: this.axisX, uAxisY: this.axisY, uOrbit: this.orbit, uPower: this.power,
    };
    const crust = shader(path + planetVert, planetFrag, { uniforms });
    crust.side = 2; // the plates tumble
    const planet = mesh(crustGeometry(p.bloom ? 20 : 13, rnd), crust, 2);
    const ice = shader(path + ringVert, ringFrag, { uniforms });
    Object.assign(ice, { transparent: true, side: 2, depthWrite: false });
    this.ring = mesh(new RingGeometry(1.35, 2.3, 96, 4), ice, 3);
    const strands = mesh(seeded(quad(), tail), streakMaterial('TAIL', uniforms, path), 6);
    const pieces = mesh(seeded(rockGeometry(3), chunks), shader(path + rock + chunkVert, debrisFrag, { uniforms }), 2);
    const fire = mesh(seeded(quad(), sparks), streakMaterial('BLAST', uniforms, path), 6);
    const gas = shader(path + novaVert, path + novaFrag, { uniforms, defines: { VOL_STEPS: p.volume } });
    Object.assign(gas, { transparent: true, premultipliedAlpha: true, depthWrite: false });
    const nova = mesh(fullscreenTriangle(), gas, 5);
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

  /** Shows every part at once, so the driver builds them all before anyone is looking. */
  warm(on: boolean): void {
    this.object.visible = on;
    this.stage(on);
    this.ring.visible = on;
    this.fall.value = on ? 1 : 0;
    this.since.value = on ? 0.5 : -1;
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
    this.light();
    if (this.fall.value < 1) {
      this.fall.value = Math.min(this.fall.value + dt / this.seconds, 1);
      if (this.fall.value < 1) return false;
      this.since.value = 0;
      this.stage(true);
      return true;
    }
    this.since.value += dt;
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

  /** The planet glows as it cooks, then flares and dies down. */
  private light(): void {
    const t = this.since.value;
    const cook = MathUtils.smoothstep(this.fall.value, 0.6, 1) ** 3;
    const power = t < 0 ? 4 * cook : 95 * Math.exp(-4 * t) + 16 * Math.exp(-1.1 * t);
    const at = this.position(new Vector3());
    this.blast.value.set(at.x, at.y, at.z, power * this.size.value ** 2 * (t > AFTERMATH - 0.2 ? 0 : 1));
  }

  private stage(burst: boolean): void {
    this.after.forEach((m) => (m.visible = burst));
    this.ring.visible = !burst && this.kind.value === 1;
  }
}
