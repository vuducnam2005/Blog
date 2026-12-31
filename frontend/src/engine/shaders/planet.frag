precision highp float;
precision highp sampler3D;
centroid in vec3 vN;
centroid in vec3 vObj;
centroid in vec3 vWorld;
centroid in vec2 vCrust;
centroid in float vCore;
out vec4 fragColor;
uniform sampler3D uVol;
uniform vec3 uCam;
uniform vec3 uStar;
uniform vec3 uTint;
uniform vec4 uBlast;
uniform float uTime;
uniform float uFall;
uniform float uSince;
uniform float uKind;       // 0 ocean world, 1 gas giant, 2 ice moon
uniform float uPower;

float fbm(vec3 p) {
  return texture(uVol, p).r * 0.60 + texture(uVol, p * 2.7 + 0.3).r * 0.27 + texture(uVol, p * 7.1 + 0.7).a * 0.13;
}
// Tilts the normal by the slope of the noise itself: smooth at any distance.
vec3 bump(vec3 n, vec3 p, float k) {
  const vec2 e = vec2(0.012, 0.0);
  float h = texture(uVol, p).r;
  vec3 g = vec3(texture(uVol, p + e.xyy).r, texture(uVol, p + e.yxy).r, texture(uVol, p + e.yyx).r) - h;
  return normalize(n - k * (g - n * dot(g, n)));
}
void main() {
  vec3 o = normalize(vObj);
  vec3 v = normalize(uCam - vWorld);
  float heat = smoothstep(0.42, 1.0, uFall);
  float after = max(uSince, 0.0);

  // Rock below the surface: broken faces of the crust, and the core itself.
  if (vCrust.x > 0.002) {
    vec3 face = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec4 a = texture(uVol, vObj * 0.55 + vec3(0.0, uTime * 0.01, 0.0));
    vec4 b = texture(uVol, vObj * 1.7 + vCrust.x * 0.4);
    float skin = smoothstep(0.34, 0.62, a.r * 0.55 + b.a * 0.45);      // darker crust floating on the melt
    float t = mix(1.45 + 1.0 * heat, 1.15, smoothstep(0.0, 1.8, after)) + 0.8 * vCore;
    float glow = mix(0.12, 1.0, vCrust.x * vCrust.x) * (1.0 - 0.88 * skin) + 0.35 * b.g * b.g * b.g;
    float cool = mix(1.0, 0.07, smoothstep(0.05, 2.0, after) * (1.0 - vCore));
    vec3 c = blackbody(t) * glow * (0.5 + (1.6 + 3.0 * vCore) * heat * heat) * cool;
    c += vec3(0.10, 0.075, 0.06) * (0.4 + 0.6 * b.r) * abs(dot(face, normalize(vWorld))) * 0.9;
    fragColor = vec4(c * uPower, 1.0);
    return;
  }

  vec3 n = normalize(vN);
  vec3 l = normalize(-vWorld);
  float px = length(fwidth(vObj));
  float fine = 1.0 - smoothstep(0.02, 0.10, px);
  vec3 c;
  float gloss = 0.0, cloud = 0.0, relief = 0.0, h;
  if (uKind < 0.5) {
    vec3 warp = texture(uVol, o * 0.23 + 0.2).rgb - 0.5;
    h = fbm(o * 0.33 + warp * 0.13 + 0.11);
    float dry = texture(uVol, o * 0.4 + 0.63).r;
    float land = smoothstep(0.525, 0.54, h);
    vec3 sea = mix(vec3(0.004, 0.018, 0.060), vec3(0.012, 0.115, 0.150), smoothstep(0.42, 0.53, h));
    vec3 soil = mix(vec3(0.030, 0.062, 0.018), vec3(0.290, 0.195, 0.105), smoothstep(0.40, 0.62, dry + 0.25 * (0.4 - abs(o.y))));
    soil = mix(soil, vec3(0.20, 0.17, 0.15), smoothstep(0.62, 0.74, h));
    soil *= 0.7 + 0.6 * texture(uVol, o * 2.9).a;
    c = mix(sea, soil, land);
    float ice = smoothstep(0.80, 0.86, abs(o.y) + (h - 0.5) * 0.35) + land * smoothstep(0.72, 0.78, h);
    c = mix(c, vec3(0.72, 0.78, 0.84), min(ice, 1.0));
    vec3 q = o + vec3(uTime * 0.0035, 0.0, uTime * 0.002);
    vec3 curl = texture(uVol, q * 0.37 + 0.4).rgb - 0.5;
    float w = fbm(q * vec3(0.52, 0.74, 0.52) + curl * 0.24);
    cloud = smoothstep(0.52, 0.73, w) * (0.75 + 0.25 * texture(uVol, q * 3.3).a);
    c = mix(c, vec3(0.80), cloud * 0.92);
    gloss = (1.0 - land) * (1.0 - cloud) * (1.0 - min(ice, 1.0));
    relief = land * (1.0 - cloud) * 3.4 + cloud * 1.2;
  } else if (uKind < 1.5) {
    vec3 e = texture(uVol, vec3(o.x * 0.55, o.y * 1.5, o.z * 0.55) + 0.2).rgb - 0.5;
    float y = o.y + e.r * 0.085 + e.b * 0.030;
    float zone = texture(uVol, vec3(0.37, y * 0.62, 0.21)).r;
    float thin = texture(uVol, vec3(0.11 + e.g * 0.05, y * 2.6, 0.63)).r;
    float wisp = texture(uVol, vec3(o.x * 0.7 + y * 2.0, y * 5.5, o.z * 0.7)).r;
    h = zone * 0.62 + thin * 0.26 + wisp * 0.12;
    c = mix(vec3(0.200, 0.082, 0.036), vec3(0.54, 0.35, 0.19), smoothstep(0.34, 0.51, h));
    c = mix(c, vec3(0.74, 0.62, 0.46), smoothstep(0.51, 0.66, h));
    vec3 s = o - normalize(vec3(0.8, -0.34, 0.5));
    float eye = length(s * vec3(1.0, 1.9, 1.0)) + e.r * 0.05;
    c = mix(c, mix(vec3(0.50, 0.13, 0.055), vec3(0.72, 0.42, 0.25), 0.5 + 0.5 * sin(eye * 70.0)), smoothstep(0.23, 0.19, eye) * 0.85);
    c *= mix(1.0, 0.72, smoothstep(0.75, 1.0, abs(o.y)));
    relief = 0.25;
  } else {
    vec3 warp = texture(uVol, o * 0.31).rgb - 0.5;
    h = fbm(o * 0.45 + warp * 0.10 + 0.4);
    float lines = smoothstep(0.80, 0.95, texture(uVol, o * 0.26 + warp * 0.06).g)
                + 0.7 * smoothstep(0.84, 0.97, texture(uVol, o * 0.61 + warp * 0.05 + 0.5).g);
    float pit = smoothstep(0.70, 0.95, texture(uVol, o * 0.95 + 0.2).b);
    c = mix(vec3(0.225, 0.215, 0.330), vec3(0.62, 0.64, 0.74), smoothstep(0.36, 0.64, h));
    c = mix(c, vec3(0.270, 0.105, 0.085), min(lines, 1.0) * 0.8);
    c *= 1.0 - 0.35 * pit;
    relief = 3.0;
    gloss = 0.25;
  }
  n = bump(n, o * 1.25, relief * fine);

  // The disc is a wide warm lamp, the companion star a faint blue one.
  float mu = max(dot(n, v), 0.0);
  float sun = dot(n, l);
  float day = smoothstep(-0.10, 1.0, sun) * 1.05;
  vec3 lit = c * (day * vec3(1.0, 0.86, 0.70) * 2.1 + vec3(0.16, 0.24, 0.42) * (0.16 + 0.5 * max(dot(n, normalize(uStar - vWorld)), 0.0)));
  lit += pow(max(dot(n, normalize(l + v)), 0.0), 90.0) * gloss * smoothstep(0.0, 0.3, sun) * vec3(1.0, 0.85, 0.65) * 2.4;
  // air: thick at the limb, blue by day, copper where the light grazes
  float limb = pow(1.0 - clamp(dot(normalize(vN), v), 0.0, 1.0), 3.2);
  float airy = uKind < 1.5 ? 1.0 : 0.25;
  vec3 air = mix(vec3(1.0, 0.42, 0.16), uTint, smoothstep(-0.05, 0.40, sun));
  lit = mix(lit, air * smoothstep(-0.25, 0.55, sun) * 1.15, limb * airy * 0.85);

  // Fractures open along the very lines the plates will part on.
  float vein = texture(uVol, o * 0.8 + 0.15).g;
  float web = texture(uVol, o * 1.9 + 0.55).g;
  float width = 0.004 + 0.020 * heat * heat;
  float seam = exp(-vCrust.y / width) * smoothstep(0.03, 0.25, heat);
  float small = smoothstep(0.95 - 0.14 * heat, 1.0, vein) * 0.55 + smoothstep(0.97 - 0.12 * heat, 1.0, web) * 0.3;
  small *= smoothstep(0.15, 0.7, heat);
  float scorch = smoothstep(0.05, 0.75, heat);
  float cool = mix(1.0, 0.22, smoothstep(0.0, 2.6, after));
  lit *= mix(1.0, 0.10 + 0.16 * h, scorch);
  lit += blackbody(1.25 + 1.5 * heat * cool) * (seam * 1.3 + small) * (0.5 + 3.4 * heat * heat) * cool;
  // the ground around a crack is baked red
  lit += blackbody(1.1) * exp(-vCrust.y / (width * 3.5)) * heat * heat * 0.30 * cool;

  vec3 q = uBlast.xyz - vWorld;
  float q2 = dot(q, q);
  lit += c * vec3(1.0, 0.72, 0.42) * max(dot(n, q) * inversesqrt(q2) + 0.1, 0.0) * uBlast.w * 0.6 / (q2 + 1.5);
  fragColor = vec4(lit * uPower, 1.0);
}
