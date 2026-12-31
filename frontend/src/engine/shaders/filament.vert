// Light paths from beyond the screen edge, bent onto the photon ring.
precision highp float;
in vec3 position;          // x: 0 outside .. 1 ring, y: -1..1
in vec4 aSeed;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform vec3 uRight, uUp;
uniform float uViewR;
uniform vec2 uRes;
uniform float uTime;
out vec2 vUv;
out float vGlow;
vec3 at(float t) {
  float rho = mix(uViewR * 1.2, 2.72, 1.0 - pow(1.0 - t, 1.6));
  float ang = aSeed.x * TAU + uTime * 0.015 + (1.1 + aSeed.y * 0.9) * log(uViewR * 1.2 / rho);
  return (uRight * cos(ang) + uUp * sin(ang)) * rho;
}
void main() {
  float t = position.x, vis;
  vec4 a = projectionMatrix * viewMatrix * vec4(lensPoint(at(t), uCam, vis), 1.0);
  vec4 b = projectionMatrix * viewMatrix * vec4(at(min(t + 0.01, 1.0)), 1.0);
  vec4 c = projectionMatrix * viewMatrix * vec4(at(max(t - 0.01, 0.0)), 1.0);
  vec2 d = (b.xy / b.w - c.xy / c.w) * uRes;
  d = normalize(d + 1e-6);
  vec2 n = vec2(-d.y, d.x) * 1.35;
  gl_Position = a + vec4(n * position.y / (uRes * 0.5) * a.w, 0.0, 0.0);
  float pulse = fract(t * 0.9 - uTime * (0.05 + 0.07 * aSeed.z) + aSeed.w);
  vGlow = (0.001 + 0.062 * exp(-pow((pulse - 0.5) * 8.0, 2.0)))
        * smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.93, 1.0, t)) * vis;
  vUv = vec2(t, position.y);
}
