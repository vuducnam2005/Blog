// Baked once at start-up: one slice of a tileable 3D noise volume.
// R rolling FBM, G ridges and veins, B puffs (inverted cells: craters, granules, billows), A fine grain.
precision highp float;
in vec2 vNdc;
out vec4 fragColor;
uniform float uSlice;

vec3 h33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float g3(vec3 c, vec3 f, vec3 o, float per, float seed) {
  return dot(h33(mod(c + o, per) + seed) * 2.0 - 1.0, f - o);
}
float perlin(vec3 p, float per, float seed) {
  p *= per;
  vec3 i = floor(p), f = p - i;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 e = vec2(0.0, 1.0);
  return mix(
    mix(mix(g3(i, f, e.xxx, per, seed), g3(i, f, e.yxx, per, seed), u.x),
        mix(g3(i, f, e.xyx, per, seed), g3(i, f, e.yyx, per, seed), u.x), u.y),
    mix(mix(g3(i, f, e.xxy, per, seed), g3(i, f, e.yxy, per, seed), u.x),
        mix(g3(i, f, e.xyy, per, seed), g3(i, f, e.yyy, per, seed), u.x), u.y), u.z);
}
float cells(vec3 p, float per, float seed) {
  p *= per;
  vec3 i = floor(p), f = p - i;
  float d = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z);
    vec3 q = o + h33(mod(i + o, per) + seed) - f;
    d = min(d, dot(q, q));
  }
  return 1.0 - min(sqrt(d), 1.0);
}
void main() {
  vec3 p = vec3(vNdc * 0.5 + 0.5, uSlice);
  float f = 0.0, r = 0.0, a = 0.5, per = 4.0;
  for (int i = 0; i < 4; i++) {
    f += a * perlin(p, per, float(i) * 31.0);
    float v = 1.0 - abs(perlin(p, per, 200.0 + float(i) * 31.0)) * 2.4;
    r += a * v * v * sign(v);
    a *= 0.5;
    per *= 2.0;
  }
  float b = cells(p, 4.0, 7.0) * 0.55 + cells(p, 8.0, 71.0) * 0.30 + cells(p, 16.0, 171.0) * 0.15;
  float n = perlin(p, 12.0, 400.0) + 0.6 * perlin(p, 24.0, 431.0);
  fragColor = vec4(
    smoothstep(-0.46, 0.46, f),
    clamp(r * 1.05, 0.0, 1.0),
    smoothstep(0.12, 0.82, b),
    smoothstep(-0.62, 0.62, n));
}
