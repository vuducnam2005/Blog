// Weak-field lens for point-like geometry, evaluated per vertex. A point behind
// the hole is pushed out past its Einstein radius; `vis` is what is left of it
// after the shadow and the disc have covered their share.
// `k` scales the deflection: the companion star keeps its teardrop shape
// instead of being smeared into an arc.
vec3 lensPointK(vec3 p, vec3 cam, float k, out float vis) {
  float Dl = length(cam);
  vec3 n = -cam / Dl;
  vec3 rel = p - cam;
  float z = dot(rel, n);
  float Dls = z - Dl;
  vis = 1.0;
  if (Dls > 0.0) {
    vec3 perp = rel - n * z;
    float beta = max(length(perp) / z * Dl, 1e-3);
    float rE2 = 2.0 * k * Dl * Dls / z;
    float nb = 0.5 * (beta + sqrt(beta * beta + 4.0 * rE2));
    perp *= nb / beta;
    vis = smoothstep(2.55, 2.95, nb);
    p = cam + n * z + perp;
  }
  float t = cam.y / (cam.y - p.y + 1e-5);
  if (t > 0.0 && t < 0.995) {
    vec3 q = mix(cam, p, t);
    vis *= 1.0 - 0.86 * discCover(length(q.xz));
  }
  return p;
}
vec3 lensPoint(vec3 p, vec3 cam, out float vis) { return lensPointK(p, cam, 1.0, vis); }
