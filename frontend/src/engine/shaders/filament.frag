precision highp float;
in vec2 vUv;
in float vGlow;
out vec4 fragColor;
uniform float uGain;
void main() {
  vec3 c = mix(vec3(0.30, 0.74, 0.92), vec3(1.0, 0.80, 0.50), smoothstep(0.45, 0.95, vUv.x));
  fragColor = vec4(c * vGlow * (1.0 - vUv.y * vUv.y) * uGain, 1.0);
}
