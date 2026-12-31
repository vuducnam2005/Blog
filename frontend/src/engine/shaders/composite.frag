precision highp float;
in vec2 vNdc;
out vec4 fragColor;
uniform sampler2D uScene;
#ifdef BLOOM
uniform sampler2D uBloom;
uniform sampler2D uFlare;
#endif
uniform vec2 uCenter;      // hole on screen, 0..1
uniform vec2 uShockAt;     // where the ripple starts, 0..1
uniform float uAspect;
uniform vec2 uShock;       // age 0..1, strength
uniform float uExposure;
uniform float uRush;       // scroll momentum, -1..1


vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  float lift = 0.0;
  if (uShock.y > 0.001) {
    vec2 d = (uv - uShockAt) * vec2(uAspect, 1.0);
    float r = length(d);
    float front = uShock.x * 1.5;
    float ring = exp(-pow((r - front) / 0.075, 2.0)) - 0.6 * exp(-pow((r - front + 0.12) / 0.06, 2.0));
    ring *= uShock.y * (1.0 - uShock.x) * smoothstep(0.02, 0.1, r);
    uv -= d / max(r, 1e-3) / vec2(uAspect, 1.0) * ring * 0.022;
    lift = max(ring, 0.0) * 0.5;
  }
  vec3 c = textureLod(uScene, uv, 0.0).rgb;
#ifdef BLOOM
  vec3 halo = textureLod(uBloom, uv, 0.0).rgb * 0.085;
  halo += textureLod(uFlare, uv, 0.0).rgb * 0.085 * (1.0 + abs(uRush));
#endif
#ifdef BLOOM
  if (abs(uRush) > 0.02) {
    // zoom blur towards the hole, nothing at the centre, strongest at the rim
    vec2 to = uCenter - uv;
    float rim = smoothstep(0.16, 0.95, length(to * vec2(uAspect, 1.0)));
    vec2 stp = to * uRush * rim * 0.013;
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 s = c;
    for (int i = 0; i < 5; i++) s += textureLod(uScene, uv + stp * (float(i) + j), 0.0).rgb;
    c = mix(c, s / 6.0, min(rim * 1.6, 1.0));
  }
  c += halo;
#endif
  c *= uExposure * (1.0 + lift);
  c = aces(c);
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  vec2 q = vNdc * vec2(0.78, 0.70);
  c *= 1.0 - 0.42 * smoothstep(0.25, 1.15, dot(q, q));
  // half an LSB of ordered noise: the nebula would band on 8-bit panels
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  fragColor = vec4(c + (dither - 0.5) / 255.0, 1.0);
}
