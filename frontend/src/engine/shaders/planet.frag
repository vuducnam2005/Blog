precision highp float;
in vec3 vN;
in vec3 vObj;
in vec3 vWorld;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform vec3 uCam;
uniform vec3 uTint;
uniform float uTime;
uniform float uFall;
uniform float uKind;       // 0 ocean world, 1 gas giant, 2 violet ice
uniform float uPower;

vec4 wrap(vec3 p, vec3 w, float s) {
  return texture(uNoise, p.yz * s + 0.17) * w.x + texture(uNoise, p.zx * s + 0.51) * w.y + texture(uNoise, p.xy * s) * w.z;
}
void main() {
  vec3 n = normalize(vN);
  vec3 o = normalize(vObj);
  vec3 v = normalize(uCam - vWorld);
  vec3 l = normalize(-vWorld);
  vec3 w = pow(abs(o), vec3(4.0));
  w /= w.x + w.y + w.z;
  vec4 a = wrap(o, w, 0.16);
  vec4 b = wrap(o, w, 0.43);
  float h = a.r * 0.68 + b.g * 0.32;

  vec3 c;
  float gloss = 0.0;
  if (uKind < 0.5) {
    float land = smoothstep(0.49, 0.53, h);
    vec3 sea = mix(vec3(0.008, 0.045, 0.17), vec3(0.02, 0.24, 0.38), smoothstep(0.38, 0.50, h));
    vec3 soil = mix(vec3(0.045, 0.17, 0.04), vec3(0.40, 0.27, 0.12), smoothstep(0.52, 0.66, h + b.a * 0.08));
    c = mix(sea, soil, land);
    c = mix(c, vec3(0.86, 0.93, 1.0), smoothstep(0.76, 0.86, abs(o.y) + (h - 0.5) * 0.4));
    float cloud = smoothstep(0.52, 0.74, wrap(o + vec3(uTime * 0.004), w, 0.29).g * 0.7 + b.r * 0.34);
    c = mix(c, vec3(0.95), cloud * 0.85);
    gloss = (1.0 - land) * (1.0 - cloud);
  } else if (uKind < 1.5) {
    float y = o.y + (h - 0.5) * 0.16;
    float band = texture(uNoise, vec2(0.13, y * 0.34)).r * 0.65 + 0.35 * (0.5 + 0.5 * sin(y * 24.0));
    c = mix(vec3(0.34, 0.13, 0.05), vec3(0.96, 0.78, 0.50), smoothstep(0.22, 0.75, band));
    c = mix(c, vec3(0.78, 0.22, 0.08), smoothstep(0.24, 0.12, length((o - normalize(vec3(0.8, -0.32, 0.5))) * vec3(1.0, 1.7, 1.0))));
  } else {
    c = mix(vec3(0.07, 0.03, 0.20), vec3(0.62, 0.36, 0.86), smoothstep(0.36, 0.64, h));
    c = mix(c, vec3(0.80, 0.95, 1.0), smoothstep(0.60, 0.72, b.b * 0.5 + h * 0.5));
  }

  // lit by the disc, with a little starlight on the far side
  float day = max(dot(n, l), 0.0);
  float mu = max(dot(n, v), 0.0);
  vec3 lit = c * (day * vec3(1.0, 0.84, 0.66) * 1.55 + vec3(0.20, 0.27, 0.40) * (0.25 + 0.75 * mu));
  lit += pow(max(dot(n, normalize(l + v)), 0.0), 50.0) * gloss * day * vec3(1.0, 0.85, 0.65) * 1.3;
  lit += uTint * pow(1.0 - mu, 3.0) * (0.45 + 1.1 * day);

  // the crust splits, then the whole world goes incandescent
  float heat = smoothstep(0.42, 0.98, uFall);
  float seam = a.g + b.b - 1.0;
  float px = fwidth(seam);
  float open = 0.006 + 0.085 * heat * heat;
  float crack = (1.0 - smoothstep(0.0, open + 1.5 * px, abs(seam))) * smoothstep(0.02, 0.2, heat);
  lit *= mix(1.0, 0.10, smoothstep(0.0, 0.62, heat)); // charred crust
  lit += blackbody(1.35 + 1.35 * heat) * crack * (0.7 + 3.6 * heat * heat);
  lit += blackbody(1.5) * (0.05 + pow(1.0 - mu, 2.0)) * heat * heat * 0.8;
  float melt = smoothstep(0.84, 0.985, uFall);
  lit += blackbody(1.25 + 1.25 * melt) * melt * melt * (0.25 + 2.6 * smoothstep(0.36, 0.66, h)) * (0.55 + 0.45 * mu);
  lit = mix(lit, blackbody(6.0) * 7.0, smoothstep(0.978, 1.0, uFall));
  fragColor = vec4(lit * uPower, 1.0);
}
