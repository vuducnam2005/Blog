// Baked once at start-up: tileable 4-channel FBM.
// R swirl, G stretched magnetic filaments, B hot flares, A dark dust lanes.
precision highp float;
in vec2 vNdc;
out vec4 fragColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash(mod(i, per));
  float b = hash(mod(i + vec2(1, 0), per));
  float c = hash(mod(i + vec2(0, 1), per));
  float d = hash(mod(i + vec2(1, 1), per));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 uv, vec2 per, float seed) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 5; i++) {
    s += a * vnoise(uv * per + seed, per);
    n += a;
    a *= 0.52;
    per *= 2.0;
    seed += 17.0;
  }
  return s / n;
}
float ridged(vec2 uv, vec2 per, float seed) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 4; i++) {
    float v = 1.0 - abs(2.0 * vnoise(uv * per + seed, per) - 1.0);
    s += a * v * v;
    n += a;
    a *= 0.55;
    per *= 2.0;
    seed += 11.0;
  }
  return s / n;
}
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  // seed offsets are whole periods away, so every channel stays seamless
  float w1 = fbm(uv, vec2(4.0, 4.0), 0.0) - 0.5;
  float w2 = fbm(uv, vec2(3.0, 5.0), 60.0) - 0.5;
  vec2 warp = vec2(w1, w2);
  float swirl = fbm(uv + warp * 0.22, vec2(4.0, 7.0), 0.0);
  float fil = ridged(uv + warp * vec2(0.16, 0.05), vec2(3.0, 26.0), 0.0);
  float hot = fbm(uv + warp * 0.1, vec2(9.0, 12.0), 0.0);
  float dust = fbm(uv + warp * vec2(0.2, 0.06), vec2(4.0, 18.0), 0.0);
  fragColor = vec4(
    smoothstep(0.22, 0.78, swirl),
    smoothstep(0.18, 0.92, fil),
    pow(smoothstep(0.42, 0.86, hot), 1.6),
    smoothstep(0.3, 0.72, dust));
}
