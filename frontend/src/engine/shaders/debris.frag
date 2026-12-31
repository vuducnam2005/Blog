// Bare rock: regolith, craters, a hard terminator. Only what comes close
// enough to the hole to be torn, or was just blown out of a planet, glows.
precision highp float;
precision highp sampler3D;
centroid in vec3 vWorld;
centroid in vec3 vObj;
centroid in vec3 vN;
centroid in float vHeat;            // 0 cold .. 1 molten
centroid in float vShade;           // this rock's own albedo
out vec4 fragColor;
uniform sampler3D uVol;
uniform vec3 uCam;
uniform vec3 uStar;
uniform vec4 uBlast;       // where a planet just burst, and how bright it still is

// Tilts the normal by the slope of the noise itself: smooth at any distance.
vec3 bump(vec3 n, vec3 p, float k) {
  const vec2 e = vec2(0.012, 0.0);
  float h = texture(uVol, p).r;
  vec3 g = vec3(texture(uVol, p + e.xyy).r, texture(uVol, p + e.yxy).r, texture(uVol, p + e.yyx).r) - h;
  return normalize(n - k * (g - n * dot(g, n)));
}
void main() {
  vec4 a = texture(uVol, vObj * 0.34);
  vec4 b = texture(uVol, vObj * 0.95 + 0.31);
  float pit = smoothstep(0.55, 0.92, a.b) * 0.7 + smoothstep(0.6, 0.95, b.b) * 0.3;
  float size = length(fwidth(vObj));
  vec3 n = bump(normalize(vN), vObj * 0.62, 3.2 * (1.0 - smoothstep(0.1, 0.6, size)));
  vec3 v = normalize(uCam - vWorld);
  vec3 l = normalize(-vWorld);
  float d2 = dot(vWorld, vWorld);

  vec3 dusty = mix(vec3(0.215, 0.180, 0.150), vec3(0.090, 0.086, 0.092), vShade);
  vec3 rock = dusty * (0.55 + 0.75 * b.a) * (0.65 + 0.6 * a.r) * (1.0 - 0.55 * pit);
  // the disc is a wide lamp, so its terminator is soft; the far side only sees starlight
  float day = max((dot(n, l) + 0.12) / 1.12, 0.0);
  vec3 lit = rock * vec3(1.0, 0.80, 0.58) * day * 150.0 / (d2 + 14.0);
  lit += rock * vec3(0.13, 0.18, 0.28) * (0.35 + 0.65 * max(dot(n, normalize(uStar - vWorld)), 0.0));
  vec3 q = uBlast.xyz - vWorld;
  float q2 = dot(q, q);
  lit += rock * vec3(1.0, 0.72, 0.42) * max(dot(n, q) * inversesqrt(q2), 0.0) * uBlast.w / (q2 + 1.5);

  float seam = 1.0 - abs(a.g - 0.62) * 5.0;
  float vein = smoothstep(0.35, 1.0, seam) + pit * 0.8;
  float hot = vHeat * vHeat;
  lit *= 1.0 - 0.6 * hot;
  lit += blackbody(1.1 + 1.0 * vHeat) * hot * (0.12 + 1.5 * vein * vein * vein) * (0.3 + 1.1 * vHeat);
  fragColor = vec4(lit, 1.0);
}
