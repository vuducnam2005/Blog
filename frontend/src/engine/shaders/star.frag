// A hot blue-white star: boiling granules, cooler spots, bright faculae, a darkened limb.
precision highp float;
precision highp sampler3D;
in vec3 vN;
in vec3 vWorld;
in float vTip;
out vec4 fragColor;
uniform sampler3D uVol;
uniform vec3 uCam;
uniform vec4 uBlast;
uniform float uTime;
void main() {
  vec3 n = normalize(vN);
  float mu = clamp(dot(n, normalize(uCam - vWorld)), 0.0, 1.0);
  vec3 drift = vec3(0.0, uTime * 0.004, 0.0);
  vec4 big = texture(uVol, n * 0.42 + drift);
  vec3 warp = (big.rgb - 0.5) * 0.10;
  float cell = texture(uVol, n * 1.35 + warp + drift * 2.0).b * 0.6 + texture(uVol, n * 3.1 - warp - drift * 3.0).b * 0.4;
  float storm = smoothstep(0.52, 0.80, big.r);
  float spot = smoothstep(0.78, 0.90, texture(uVol, n * 0.75 + 0.4 + drift * 0.5).b) * (1.0 - storm);
  float net = texture(uVol, n * 1.1 + warp * 2.0 + 0.2).g;

  float k = mix(12.5, 6.4, vTip * vTip * 0.9) * (0.80 + 0.34 * cell) * (1.0 - 0.36 * spot);
  float bright = (0.30 + 1.05 * cell * cell) * (1.0 - 0.72 * spot) * (1.0 + 0.9 * storm * net);
  float limb = 1.0 - 0.72 * (1.0 - pow(mu, 0.55));
  vec3 c = blackbody(k) * bright * limb;
  c += vec3(0.55, 0.75, 1.0) * storm * net * pow(1.0 - mu, 1.5) * 0.7;   // faculae show near the edge
  c += vec3(0.45, 0.62, 1.0) * pow(1.0 - mu, 5.0) * 0.55;                  // chromosphere
  fragColor = vec4(c * 2.5, 1.0);
}
