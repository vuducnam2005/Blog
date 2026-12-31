precision highp float;
in float vR;
in float vVis;
in vec3 vWorld;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform float uPower;
void main() {
  float x = (vR - 1.35) / 0.95;
  float grain = texture(uNoise, vec2(vR * 0.55, 0.31)).r;
  float a = smoothstep(0.0, 0.05, x) * (1.0 - smoothstep(0.93, 1.0, x)) * (0.25 + 0.95 * smoothstep(0.3, 0.7, grain));
  a *= 1.0 - 0.9 * smoothstep(0.05, 0.0, abs(x - 0.62) - 0.02);
  vec3 c = mix(vec3(0.62, 0.42, 0.24), vec3(1.0, 0.88, 0.68), grain);
  fragColor = vec4(c * 1.15 * uPower, a * vVis);
}
