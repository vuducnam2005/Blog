precision highp float;
in vec2 vUv;
in float vStrand;
in float vVis;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform float uTime;
uniform float uStream;
void main() {
  float u = vUv.x, x = vUv.y;
  vec2 q = vec2(u * 2.4 - uTime * 0.075, x * 0.34 + vStrand * 0.31);
  vec4 n = texture(uNoise, q);
  vec4 m = texture(uNoise, q * vec2(1.7, 2.1) + vec2(-uTime * 0.05, 0.4));
  float cross0 = exp(-x * x * 3.4) - 0.033;
  float silk = 0.16 + 1.5 * n.g * m.g + 0.5 * n.r * m.r;
  vec3 c = mix(blackbody(12.5), blackbody(4.2), smoothstep(0.0, 0.85, u));
  float a = max(cross0, 0.0) * silk * smoothstep(0.0, 0.025, u) * (1.0 - smoothstep(0.80, 1.0, u));
  fragColor = vec4(c * a * vVis * uStream * mix(1.0, 0.42, u), 1.0);
}
