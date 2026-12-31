precision highp float;
in vec3 vColor;
in vec3 vCap;
out vec4 fragColor;
void main() {
  float over = max(-vCap.x, 0.0) + max(vCap.x - vCap.y, 0.0);
  float d2 = over * over + vCap.z * vCap.z;
  float a = max(exp(-3.6 * d2) - 0.027, 0.0);
  a *= mix(0.12, 1.0, clamp(vCap.x / max(vCap.y, 0.5), 0.0, 1.0));
  fragColor = vec4(vColor * a, 1.0);
}
