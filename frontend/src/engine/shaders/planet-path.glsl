// The doomed planet: one plunging orbit, then the blast. All closed form.
uniform vec3 uAxisX, uAxisY;   // orbit plane, fixed at launch
uniform vec4 uOrbit;           // start radius, burst radius, start angle, radius it settles to
uniform float uFall;           // 0 at launch .. 1 at the burst
uniform float uSince;          // seconds since the burst, negative before it
uniform float uSize;           // planet radius
uniform vec3 uTint;            // its atmosphere

vec3 planetAt(float tau) {
  float q = 1.0 - clamp(tau, 0.0, 1.0);
  float r = uOrbit.y + (uOrbit.w - uOrbit.y) * pow(q, 0.8) + (uOrbit.x - uOrbit.w) * pow(q, 5.0);
  float a = uOrbit.z - 5.9 * (0.62 * (1.0 - q) + 0.38 * (1.0 - sqrt(q)));
  return (uAxisX * cos(a) + uAxisY * sin(a)) * r;
}
// Turns p about the orbit's axis; positive is the way the planet travels.
vec3 orbitTurn(vec3 p, float a) {
  vec3 n = cross(uAxisX, uAxisY);
  float c = cos(a), s = -sin(a);
  return p * c + cross(n, p) * s + n * dot(n, p) * (1.0 - c);
}
// Something thrown out by the blast from `start` (relative to the planet), slowed,
// then wound back into the hole. `k` runs 0..1 as gravity takes over.
vec3 flung(vec3 start, vec3 v, float lag, float t, out float k) {
  vec3 o = planetAt(1.0);
  vec3 ahead = orbitTurn(normalize(o), PI * 0.5);
  vec3 p = o + start + (v + ahead * 1.6 * uSize) * (1.0 - exp(-1.7 * max(t, 0.0))) / 1.7;
  k = clamp((t - 0.35) / (2.0 + 2.6 * lag), 0.0, 1.0);
  float r = length(p);
  p = orbitTurn(p, k * k * (3.4 + 3.0 * lag));
  return p / r * mix(r, 1.1, k * k * k);
}
vec3 blastAt(vec4 seed, float t, float slow, float fast, out float k) {
  float z = seed.x * 2.0 - 1.0, a = seed.y * TAU;
  vec3 d = vec3(sqrt(1.0 - z * z) * vec2(cos(a), sin(a)), z);
  float v = mix(slow, fast, seed.w * seed.w * seed.w) * (0.5 + 0.5 * uSize);
  return flung(d * uSize * 0.5, d * v, seed.z, t, k);
}
