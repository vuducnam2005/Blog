import { BufferAttribute, BufferGeometry, IcosahedronGeometry, Vector3 } from 'three';

const PLATES = 54;

/**
 * A planet that is already broken: an icosphere cut into irregular crust
 * plates with real thickness, around a molten core. Whole while the plates sit
 * in place, a shattered shell once the vertex shader lets go of them.
 *
 * aPlate: plate centre (unit), random; -1 marks the core.
 * aCrust: depth into the crust (0 surface .. 1 underside), distance to the nearest fracture.
 */
export function crustGeometry(detail: number, rnd: () => number): BufferGeometry {
  const seeds: { at: Vector3; reach: number; random: number }[] = [];
  for (let i = 0; i < PLATES; i++) {
    const z = 1 - (2 * (i + 0.5)) / PLATES;
    const a = i * 2.39996 + (rnd() - 0.5) * 0.9;
    const s = Math.sqrt(1 - z * z);
    seeds.push({
      at: new Vector3(Math.cos(a) * s, Math.sin(a) * s, z + (rnd() - 0.5) * 0.16).normalize(),
      reach: rnd() ** 2 * 0.17, // a few big plates among many small ones
      random: rnd(),
    });
  }
  // Wobbles the borders so they break like rock, not like a football.
  const jag = (v: Vector3) =>
    v.clone().add(new Vector3(
      Math.sin(v.y * 11 + v.z * 7) + 0.6 * Math.sin(v.z * 23 - v.x * 17),
      Math.sin(v.z * 12 - v.x * 8) + 0.6 * Math.sin(v.x * 25 + v.y * 15),
      Math.sin(v.x * 10 + v.y * 9) + 0.6 * Math.sin(v.y * 22 - v.z * 19),
    ).multiplyScalar(0.045));
  const nearest = (v: Vector3) => {
    const q = jag(v);
    let best = 0, d1 = 9, d2 = 9;
    seeds.forEach((s, i) => {
      const d = q.distanceTo(s.at) - s.reach;
      if (d < d1) [d2, d1, best] = [d1, d, i];
      else if (d < d2) d2 = d;
    });
    return { best, edge: d2 - d1 };
  };

  const ball = new IcosahedronGeometry(1, detail).getAttribute('position');
  const position: number[] = [], plate: number[] = [], crust: number[] = [];
  const put = (v: Vector3, p: number, depth: number, edge: number) => {
    const s = seeds[p];
    position.push(v.x, v.y, v.z);
    plate.push(s?.at.x ?? v.x, s?.at.y ?? v.y, s?.at.z ?? v.z, s?.random ?? -1);
    crust.push(depth, edge);
  };
  const key = (v: Vector3) => Math.round(v.x * 4e3) * 6.7e7 + Math.round(v.y * 4e3) * 8.2e3 + Math.round(v.z * 4e3);
  const edges = new Map<number, Map<number, number>>(); // vertex -> next vertex -> plate
  const tris: { v: Vector3[]; k: number[]; p: number }[] = [];
  const near = new Map<number, number>();
  for (let i = 0; i < ball.count; i += 3) {
    const v = [0, 1, 2].map((j) => new Vector3().fromBufferAttribute(ball, i + j).normalize());
    const k = v.map(key);
    const p = nearest(v[0]!.clone().add(v[1]!).add(v[2]!).normalize()).best;
    tris.push({ v, k, p });
    for (let j = 0; j < 3; j++) {
      const from = edges.get(k[j]!) ?? new Map<number, number>();
      from.set(k[(j + 1) % 3]!, p);
      edges.set(k[j]!, from);
      if (!near.has(k[j]!)) near.set(k[j]!, nearest(v[j]!).edge);
    }
  }
  for (const { v, k, p } of tris) {
    const [a, b, c] = v as [Vector3, Vector3, Vector3];
    const e = k.map((q) => near.get(q)!);
    put(a, p, 0, e[0]!); put(b, p, 0, e[1]!); put(c, p, 0, e[2]!);
    put(a, p, 1, e[0]!); put(c, p, 1, e[2]!); put(b, p, 1, e[1]!);
    for (let j = 0; j < 3; j++) {
      const n = (j + 1) % 3;
      if (edges.get(k[n]!)?.get(k[j]!) === p) continue;
      const s = v[j]!, t = v[n]!;
      put(s, p, 0, 0); put(s, p, 1, 0); put(t, p, 0, 0);
      put(t, p, 0, 0); put(s, p, 1, 0); put(t, p, 1, 0);
    }
  }
  const core = new IcosahedronGeometry(1, 7).getAttribute('position');
  for (let i = 0; i < core.count; i++) put(new Vector3().fromBufferAttribute(core, i).normalize(), -1, 1, 0);

  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('aPlate', new BufferAttribute(new Float32Array(plate), 4));
  g.setAttribute('aCrust', new BufferAttribute(new Float32Array(crust), 2));
  return g;
}
