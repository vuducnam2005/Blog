// Thousands of ringlets, a dark division, and the planet's own shadow across them.
precision highp float;
centroid in float vR;
centroid in float vVis;
centroid in vec3 vWorld;
flat in vec3 vBody;
out vec4 fragColor;
uniform sampler3D uVol;
uniform vec3 uCam;
uniform float uSize;
uniform float uPower;
void main() {
  float x = clamp((vR - 1.35) / 0.95, 0.0, 1.0);
  float broad = texture(uVol, vec3(x * 0.55, 0.31, 0.62)).r;
  float fine = texture(uVol, vec3(x * 2.3, 0.77, 0.18)).r;
  float hair = texture(uVol, vec3(x * 7.0, 0.13, 0.41)).a;
  float dens = clamp(0.18 + 1.5 * (broad - 0.3) + 0.7 * (fine - 0.45) + 0.35 * (hair - 0.5), 0.05, 0.96);
  dens *= smoothstep(0.0, 0.10, x) * (1.0 - smoothstep(0.95, 1.0, x));
  dens *= 1.0 - 0.93 * smoothstep(0.032, 0.014, abs(x - 0.64));

  vec3 l = normalize(-vWorld);
  vec3 q = vWorld - vBody;
  float back = dot(q, l);                                         // behind the planet, as the hole sees it?
  float off = length(q - l * back) / uSize;
  float shade = 1.0 - 0.93 * (1.0 - smoothstep(0.90, 1.08, off)) * step(back, 0.0);
  // ice grains scatter forwards: brighter when looking towards the light
  float phase = 0.55 + 0.65 * pow(max(dot(normalize(vWorld - uCam), l), 0.0), 3.0);
  vec3 c = mix(vec3(0.30, 0.215, 0.150), vec3(0.80, 0.70, 0.56), smoothstep(0.25, 0.75, broad * 0.6 + fine * 0.4));
  fragColor = vec4(c * (0.05 + shade * phase * 1.15) * (0.75 + 0.5 * hair) * uPower, dens * vVis);
}
