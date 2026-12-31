// Dual-Kawase chain. PASS 0: bright pass + down, 1: down, 2: up, 3: anamorphic.
precision highp float;
in vec2 vNdc;
out vec4 fragColor;
uniform sampler2D uTex;
uniform vec2 uTexel;       // texel of the source
#if PASS == 2
uniform sampler2D uAdd;
#endif
vec3 tap(vec2 uv) { return textureLod(uTex, uv, 0.0).rgb; }
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
#if PASS == 0
  // Karis-weighted so single hot pixels do not flicker
  vec3 s = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0);
    vec3 c = min(max(tap(uv + o * uTexel), 0.0), 60.0); // one bad pixel must not spread
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(0.55, 1.9, l);
    float w = 1.0 / (1.0 + l * 0.35);
    s += c * w;
    wsum += w;
  }
  fragColor = vec4(s / wsum, 1.0);
#elif PASS == 1
  vec3 s = tap(uv) * 4.0;
  s += tap(uv + uTexel * vec2(-1, -1)) + tap(uv + uTexel * vec2(1, -1));
  s += tap(uv + uTexel * vec2(-1, 1)) + tap(uv + uTexel * vec2(1, 1));
  fragColor = vec4(s / 8.0, 1.0);
#elif PASS == 2
  vec3 s = tap(uv + uTexel * vec2(-2, 0)) + tap(uv + uTexel * vec2(2, 0));
  s += tap(uv + uTexel * vec2(0, -2)) + tap(uv + uTexel * vec2(0, 2));
  s += 2.0 * (tap(uv + uTexel * vec2(-1, 1)) + tap(uv + uTexel * vec2(1, 1)));
  s += 2.0 * (tap(uv + uTexel * vec2(-1, -1)) + tap(uv + uTexel * vec2(1, -1)));
  fragColor = vec4(s / 12.0 * 0.85 + textureLod(uAdd, uv, 0.0).rgb, 1.0);
#else
  vec3 s = vec3(0.0);
  float w = 0.0;
  for (int i = -8; i <= 8; i++) {
    float x = float(i);
    float g = exp(-x * x * 0.026);
    s += tap(uv + vec2(x * uTexel.x * 2.6, 0.0)) * g;
    w += g;
  }
  s /= w;
  float l = dot(s, vec3(0.3, 0.5, 0.2));
  fragColor = vec4(mix(vec3(0.24, 0.62, 1.0), vec3(1.0, 0.74, 0.38), smoothstep(0.1, 1.4, l)) * l, 1.0);
#endif
}
