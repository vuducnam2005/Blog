precision highp float;
in vec2 vUv;
in vec3 vWorld;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform vec3 uCam;
uniform float uTime;
uniform float uGain;

float strand(float x, float h, float ph, out float depth) {
  float a = 5.2 * log(h + 0.7) - uTime * 1.7 + ph;
  depth = cos(a);
  float d = (x - 0.50 * sin(a)) / 0.115;
  return exp(-d * d);
}
void main() {
  float x = vUv.x, h = vUv.y;
  vec4 n = texture(uNoise, vec2(x * 0.22 + 0.5, h * 0.055 - uTime * 0.13));
  vec4 m = texture(uNoise, vec2(x * 0.5 + 0.1, h * 0.11 - uTime * 0.21));
  float d1, d2;
  float s1 = strand(x + (n.r - 0.5) * 0.16, h, 0.0, d1);
  float s2 = strand(x + (n.r - 0.5) * 0.16, h, PI, d2);
  float helix = s1 * (0.60 + 0.40 * d1) + s2 * (0.60 + 0.40 * d2);
  float core = exp(-x * x * 34.0) * (0.55 + 0.9 * m.g);
  float sheath = max(exp(-x * x * 4.2) - 0.015, 0.0) * (0.25 + 0.9 * n.g * m.r);

  float fall = smoothstep(1.7, 4.4, h) * exp(-h * 0.085) * (1.0 - smoothstep(24.0, 33.0, h));
  vec3 white = vec3(0.80, 0.95, 1.0), cyan = vec3(0.16, 0.66, 0.92), violet = vec3(0.36, 0.20, 0.86);
  vec3 c = white * core * 0.62
         + mix(cyan, white, 0.25) * helix * 0.46 * (0.4 + 0.9 * m.r)
         + mix(cyan, violet, smoothstep(2.0, 15.0, h)) * sheath * 0.34;

  // whatever stands behind the disc plane is covered by the disc
  float t = uCam.y / (uCam.y - vWorld.y + 1e-5);
  float vis = 1.0;
  if (t > 0.0 && t < 0.999) vis = 1.0 - 0.9 * discCover(length(mix(uCam, vWorld, t).xz));
  fragColor = vec4(c * fall * vis * uGain, 1.0);
}
