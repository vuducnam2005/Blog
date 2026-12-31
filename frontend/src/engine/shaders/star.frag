precision highp float;
in vec3 vN;
in vec3 vWorld;
in float vTip;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform vec3 uCam;
uniform float uTime;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(uCam - vWorld);
  float mu = clamp(dot(n, v), 0.0, 1.0);
  vec2 q = vec2(atan(n.z, n.x) / TAU, asin(clamp(n.y, -1.0, 1.0)) / PI);
  vec4 g = textureLod(uNoise, q * 2.0 + vec2(uTime * 0.006, 0.0), 0.0);
  vec4 f = textureLod(uNoise, q * 5.0 - vec2(0.0, uTime * 0.011), 0.0);
  float gran = 0.30 + 1.15 * g.r * f.r + 0.6 * f.b;
  float k = mix(11.0, 6.2, vTip * 0.8 + (1.0 - mu) * 0.3) * (0.88 + 0.24 * g.r);
  vec3 c = blackbody(k) * gran * (0.22 + 0.78 * pow(mu, 0.8));
  c += blackbody(5.0) * pow(1.0 - mu, 4.0) * 0.7;
  fragColor = vec4(c * vec3(0.72, 0.92, 1.18) * 2.3, 1.0);
}
