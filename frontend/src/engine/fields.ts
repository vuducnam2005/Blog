import {
  BufferAttribute, type BufferGeometry, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedBufferAttribute,
  InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, type Object3D,
  PlaneGeometry, type RawShaderMaterial, Vector3,
} from 'three';
import { shader, type Uniforms } from './material';
import debrisFrag from './shaders/debris.frag?raw';
import rock from './shaders/rock.glsl?raw';
import debrisVert from './shaders/debris.vert?raw';
import filamentFrag from './shaders/filament.frag?raw';
import filamentVert from './shaders/filament.vert?raw';
import glowFrag from './shaders/glow.frag?raw';
import glowVert from './shaders/glow.vert?raw';
import jetFrag from './shaders/jet.frag?raw';
import jetVert from './shaders/jet.vert?raw';
import ribbonFrag from './shaders/ribbon.frag?raw';
import ribbonVert from './shaders/ribbon.vert?raw';
import starFrag from './shaders/star.frag?raw';
import starVert from './shaders/star.vert?raw';
import streakFrag from './shaders/streak.frag?raw';
import streakVert from './shaders/streak.vert?raw';

/** Companion star, behind the hole as seen from the journey chapter. */
export const STAR = new Vector3(-9, 2.7, 24.7);

// Deterministic, so the sky looks the same on every visit.
let seed = 20050;
export function rnd(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const randoms = (n: number) => Float32Array.from({ length: n }, rnd);

export function mesh(geometry: BufferGeometry, material: RawShaderMaterial, order: number): Mesh {
  const m = new Mesh(geometry, material);
  m.frustumCulled = false; // positions exist only on the GPU
  m.matrixAutoUpdate = false;
  m.renderOrder = order;
  return m;
}

/** Quad with x in 0..1 (tail to head) and y in -1..1. */
export function quad(): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  return g;
}

/** Strip with x in 0..1 over `segments` and y in -1..1. */
function strip(segments: number): InstancedBufferGeometry {
  const plane = new PlaneGeometry(1, 2, segments, 1);
  plane.translate(0.5, 0, 0);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', plane.getAttribute('position'));
  g.setIndex(plane.getIndex());
  return g;
}

/** Gives every instance four random numbers. */
export function seeded(g: InstancedBufferGeometry, count: number): InstancedBufferGeometry {
  g.setAttribute('aSeed', new InstancedBufferAttribute(randoms(count * 4), 4));
  g.instanceCount = count;
  return g;
}

const MODES = { INFALL: 0, STREAM: 1, TOUCH: 2, DUST: 3, TAIL: 4, BLAST: 5 } as const;

export function streakMaterial(mode: keyof typeof MODES, uniforms: Uniforms, lib = ''): RawShaderMaterial {
  return shader(lib + streakVert, streakFrag, { uniforms, glow: true, defines: { ...MODES, MODE: MODES[mode] } });
}

/** 1. Dust and sparks spiralling in from all of space, spaghettified near the hole. */
export function createInfall(count: number, uniforms: Uniforms): Object3D {
  return mesh(seeded(quad(), count), streakMaterial('INFALL', uniforms), 6);
}

/** Motes in a box that wraps around the camera: flying through them is what reads as depth. */
export function createDust(count: number, uniforms: Uniforms): Object3D {
  return mesh(seeded(quad(), count), streakMaterial('DUST', uniforms), 6);
}

/** 2. The companion star, its corona, the silk of gas torn off it, and the hot grains inside. */
export function createTidalStar(count: number, uniforms: Uniforms): Object3D {
  const group = new Group();
  group.add(mesh(new IcosahedronGeometry(1, 14), shader(starVert, starFrag, { uniforms }), 1));

  group.add(mesh(new PlaneGeometry(2, 2), shader(glowVert, glowFrag, {
    uniforms: {
      ...uniforms,
      uCenter: { value: STAR },
      uSize: { value: 5.6 },
      uLens: { value: 0.12 },
      uInner: { value: 0.2 },
      uTint: { value: new Vector3(0.36, 0.52, 0.8) },
    },
    glow: true,
  }), 3));

  const silk = strip(110);
  silk.setAttribute('aStrand', new InstancedBufferAttribute(new Float32Array([0, 1, 2]), 1));
  silk.instanceCount = 3;
  const ribbon = shader(ribbonVert, ribbonFrag, { uniforms, glow: true });
  ribbon.side = 2;
  group.add(mesh(silk, ribbon, 4));

  group.add(mesh(seeded(quad(), count), streakMaterial('STREAM', uniforms), 6));
  return group;
}

/** A smooth ball with shared corners; rock.glsl gives every instance its own shape. */
export function rockGeometry(detail: number): InstancedBufferGeometry {
  const ball = new IcosahedronGeometry(1, detail).getAttribute('position');
  const corners = new Map<string, number>();
  const points: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < ball.count; i++) {
    const p = [ball.getX(i), ball.getY(i), ball.getZ(i)];
    const key = p.map((x) => x.toFixed(3)).join();
    if (!corners.has(key)) {
      corners.set(key, points.length / 3);
      points.push(...p);
    }
    index.push(corners.get(key)!);
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  g.setIndex(index);
  return g;
}

/** 3. Tumbling rock that cracks open, glows and is stretched apart before the ISCO. */
export function createDebris(count: number, detail: number, uniforms: Uniforms): Object3D {
  const g = rockGeometry(detail);
  const spin = new Float32Array(count * 4);
  const shape = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    spin.set([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5 + 1e-3, 0.25 + rnd() * 1.1], i * 4);
    const size = 0.045 + 0.24 * rnd() ** 3.2;
    shape.set([size * (0.8 + rnd() * 0.7), size * (0.6 + rnd() * 0.4), size * (0.7 + rnd() * 0.5)], i * 3);
  }
  g.setAttribute('aSpin', new InstancedBufferAttribute(spin, 4));
  g.setAttribute('aShape', new InstancedBufferAttribute(shape, 3));
  return mesh(seeded(g, count), shader(rock + debrisVert, debrisFrag, { uniforms }), 1);
}

/** 4. Twin helical jets along the poles, and light paths bent in from the screen edge. */
export function createJets(uniforms: Uniforms): Object3D {
  const plane = new PlaneGeometry(2, 1, 1, 40);
  plane.translate(0, 0.5, 0);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', plane.getAttribute('position'));
  g.setIndex(plane.getIndex());
  g.setAttribute('aPole', new InstancedBufferAttribute(new Float32Array([1, -1]), 1));
  g.instanceCount = 2;
  const m = shader(jetVert, jetFrag, { uniforms, glow: true });
  m.side = 2;
  return mesh(g, m, 5);
}

export function createFilaments(count: number, uniforms: Uniforms): Object3D {
  const g = strip(56);
  const seeds = randoms(count * 4);
  for (let i = 0; i < count; i++) seeds[i * 4] = (i + seeds[i * 4]! * 0.8) / count;
  g.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4));
  g.instanceCount = count;
  const m = shader(filamentVert, filamentFrag, { uniforms, glow: true, depthTest: false });
  m.side = 2;
  return mesh(g, m, 5);
}

/** Eco tier: one soft sprite stands in for the bloom chain. */
export function createCorona(uniforms: Uniforms): Object3D {
  return mesh(new PlaneGeometry(2, 2), shader(glowVert, glowFrag, {
    uniforms: {
      ...uniforms,
      uCenter: { value: new Vector3(0, 0, 0) },
      uSize: { value: 11 },
      uLens: { value: 1 },
      uInner: { value: 0.245 },
      uTint: { value: new Vector3(0.34, 0.2, 0.1) },
    },
    glow: true,
    depthTest: false,
  }), 7);
}

const STRIDE = 12;

/**
 * 5. Photons drawn from the finger into the hole. The CPU writes each photon
 * once, when it is born; the ring buffer overwrites the oldest.
 */
export class TouchField {
  readonly object: Mesh;
  private readonly capacity = 1024;
  private readonly data = new Float32Array(this.capacity * STRIDE).fill(-1e3);
  private readonly buffer = new InstancedInterleavedBuffer(this.data, STRIDE);
  private readonly geometry = quad();
  private cursor = 0;
  private aliveUntil = 0;

  constructor(uniforms: Uniforms) {
    this.buffer.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute('aSeed', new InterleavedBufferAttribute(this.buffer, 4, 0));
    this.geometry.setAttribute('aOrigin', new InterleavedBufferAttribute(this.buffer, 3, 4));
    this.geometry.setAttribute('aNormal', new InterleavedBufferAttribute(this.buffer, 3, 7));
    this.geometry.setAttribute('aBirth', new InterleavedBufferAttribute(this.buffer, 2, 10));
    this.geometry.instanceCount = this.capacity;
    this.object = mesh(this.geometry, streakMaterial('TOUCH', uniforms), 8);
    this.object.visible = false;
  }

  /** @returns seconds until the burst reaches the hole */
  emit(origin: Vector3, normal: Vector3, now: number, count: number): number {
    const travel = 1.25 + Math.min(origin.length() * 0.055, 0.9);
    for (let i = 0; i < count; i++) {
      const o = this.cursor * STRIDE;
      this.data.set([
        Math.random(), Math.random(), Math.random(), Math.random(),
        origin.x, origin.y, origin.z,
        normal.x, normal.y, normal.z,
        now + Math.random() * 0.12, travel * (0.8 + Math.random() * 0.45),
      ], o);
      this.buffer.addUpdateRange(o, STRIDE);
      this.cursor = (this.cursor + 1) % this.capacity;
    }
    this.buffer.needsUpdate = true;
    this.aliveUntil = Math.max(this.aliveUntil, now + travel * 1.25 + 0.2);
    this.object.visible = true;
    return travel;
  }

  update(now: number): void {
    if (this.object.visible && now > this.aliveUntil) this.object.visible = false;
  }
}
