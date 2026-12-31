// The light of the event: a halo while the planet cooks, then flash, fireball
// and a thin shock front opening like a hoop.
precision highp float;
in vec2 vUv;
in float vVis;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform vec3 uTint;
uniform float uFall;
uniform float uSince;
uniform float uPower;
void main() {
  float r = length(vUv);
  float edge = 1.0 - smoothstep(0.72, 1.0, r);
  if (edge <= 0.0) discard;
  float heat = smoothstep(0.5, 1.0, uFall);
  vec3 c = vec3(0.0);
  if (uSince < 0.0) {
    c = blackbody(2.0 + 2.0 * heat) * exp(-r * 13.0) * heat * heat * heat * 1.5;
  } else {
    float t = uSince;
    float hit = smoothstep(0.0, 0.05, t);
    c += vec3(0.86, 0.94, 1.0) * (exp(-r * r * 46.0) * 9.0 + exp(-r * 7.0) * 2.2) * exp(-t * 4.4) * hit;
    // four long spikes
    vec2 s = abs(vUv);
    c += (exp(-s.y * 85.0 - s.x * 3.6) + exp(-s.x * 85.0 - s.y * 5.6)) * vec3(0.75, 0.90, 1.0) * 3.4 * exp(-t * 5.0) * hit;

    float a = atan(vUv.y, vUv.x) / TAU;
    float n = texture(uNoise, vec2(a, t * 0.05)).r * 0.55 + texture(uNoise, vec2(a * 3.0, r * 1.1 - t * 0.22)).g * 0.45;
    float ball = 0.52 * (1.0 - exp(-t * 2.3)) * (0.72 + 0.62 * n);
    float shell = (r - ball) / (0.03 + 0.10 * t);
    float fire = exp(-shell * shell) + 0.24 * smoothstep(ball, ball * 0.25, r) * n * exp(-t * 1.6);
    c += blackbody(max(5.6 - 2.6 * t, 1.6)) * fire * 1.9 * exp(-t * 1.75) * hit;

    vec2 q = vec2(vUv.x * 0.88 + vUv.y * 0.47, (vUv.y * 0.88 - vUv.x * 0.47) / 0.36);
    float front = 0.93 * (1.0 - exp(-t * 1.9));
    float d = (length(q) - front) / (0.011 + 0.03 * t);
    c += mix(vec3(0.75, 0.92, 1.0), uTint, 0.55) * exp(-d * d) * 2.6 * exp(-t * 1.6) * hit;
  }
  fragColor = vec4(c * edge * mix(0.35, 1.0, vVis) * uPower, 1.0);
}
