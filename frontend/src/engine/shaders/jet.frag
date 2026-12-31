precision highp float;
in vec2 vUv;
in vec3 vWorld;
out vec4 fragColor;
uniform sampler3D uVol;
uniform vec3 uCam;
uniform float uTime;
uniform float uGain;

void main() {
  float x = vUv.x, h = vUv.y;
  // Two depths of plasma sliding at different speeds; the filaments wind round the axis.
  float turn = 2.6 * log(h + 0.7);
  vec4 n = texture(uVol, vec3(x * 0.30 + 0.12 * sin(turn), h * 0.050 - uTime * 0.070, 0.2 + 0.12 * cos(turn)));
  vec4 m = texture(uVol, vec3(x * 0.62 + (n.r - 0.5) * 0.16, h * 0.085 - uTime * 0.125, 0.7));
  float bend = x + (n.r - 0.5) * 0.20;
  float core = exp(-bend * bend * 46.0) * (0.25 + 1.5 * m.g * m.g);
  float knots = exp(-bend * bend * 20.0) * smoothstep(0.62, 0.95, n.b) * 0.8;
  float sheath = max(exp(-x * x * 5.0) - 0.007, 0.0) * (0.10 + 1.5 * n.g * m.r * m.r);
  float walls = exp(-pow((abs(bend) - 0.42) / 0.16, 2.0)) * m.g * n.g * 0.8;

  float fall = smoothstep(2.6, 6.5, h) * exp(-h * 0.10) * (1.0 - smoothstep(22.0, 33.0, h));
  vec3 white = vec3(0.82, 0.92, 1.0), blue = vec3(0.22, 0.48, 0.92), violet = vec3(0.34, 0.24, 0.74);
  vec3 c = white * (core * 0.50 + knots * 0.28)
         + mix(blue, violet, smoothstep(3.0, 18.0, h)) * (sheath * 0.36 + walls * 0.24);

  // whatever stands behind the disc plane is covered by the disc
  float t = uCam.y / (uCam.y - vWorld.y + 1e-5);
  float vis = 1.0;
  if (t > 0.0 && t < 0.999) vis = 1.0 - 0.9 * discCover(length(mix(uCam, vWorld, t).xz));
  fragColor = vec4(c * fall * vis * uGain, 1.0);
}
