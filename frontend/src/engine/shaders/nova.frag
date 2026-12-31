// The blast as a real volume: hot gas marched front to back, glowing where it is
// hot, turning to soot as it cools, then sheared into an arc by the orbit and
// wound into the hole.
precision highp float;
precision highp sampler3D;
in vec3 vRay;
flat in vec3 vAt;
flat in vec3 vShift;
flat in float vVis;
out vec4 fragColor;
uniform sampler3D uVol;
uniform vec3 uCam;
uniform float uPower;

vec3 origin;               // the burst, about the hole
float grown, wound, sunk;  // radius of the cloud, how far it has orbited, how far it has fallen

// Undoes orbit, infall and growth: where in the original fireball does this gas come from?
vec3 unwind(vec3 y, float r) {
  float turn = wound * pow(uOrbit.y / max(r / sunk, 1.0), 1.5);
  return (orbitTurn(y / sunk, -turn) - origin) / grown;
}
// density, and temperature in thousands of kelvin
vec2 gas(vec3 q, float t) {
  float l = length(q);
  if (l > 1.16) return vec2(0.0);
  float slow = 1.0 - exp(-1.4 * t);
  vec3 out1 = q / max(l, 0.05) * slow;                             // billows roll outwards
  vec4 a = textureLod(uVol, q * 0.33 - out1 * 0.10 + 0.13, 0.0);
  vec4 b = textureLod(uVol, q * 0.86 - out1 * 0.17 + (a.rgb - 0.5) * 0.10 + 0.57, 0.0);
  float skin = 0.42 + 0.46 * a.b + 0.34 * b.b;                     // cauliflower surface
  if (l > skin + 0.10) return vec2(0.0);
  vec4 c = textureLod(uVol, q * 2.15 - out1 * 0.22 + (b.rgb - 0.5) * 0.12 + 0.31, 0.0);
  float d = smoothstep(0.0, 0.13, skin + 0.16 * (c.b - 0.55) - l);
  d *= 0.10 + 1.7 * smoothstep(0.38, 0.66, a.r * 0.35 + b.r * 0.35 + c.r * 0.30);
  d *= mix(1.0, smoothstep(0.10, 0.62, l + 0.30 * (b.r - 0.5)), slow * 0.85); // the middle blows itself empty
  float deep = clamp((skin - l) * 2.4, 0.0, 1.0);
  float vein = smoothstep(0.34, 0.68, b.r * 0.55 + c.r * 0.45);
  float hot = 1.0 + 8.0 * exp(-2.6 * t) * (0.35 + 0.65 * deep)
            + 2.7 * exp(-0.42 * t) * smoothstep(0.0, 0.7, deep + 0.15) * vein;
  return vec2(d, hot);
}
void main() {
  vec3 rd = normalize(vRay), ro = uCam;
  vec3 to = vAt - ro;
  float along = dot(to, rd);
  float miss = length(to - rd * along) / uSize;                   // closest approach, in planet radii
  vec3 glow = vec3(0.0);
  float heat = smoothstep(0.5, 1.0, uFall);

  if (uSince < 0.0) {
    // light leaking out of the cracks
    glow = blackbody(1.7 + 2.6 * heat * heat) * exp(-max(miss - 0.8, 0.0) * 1.9) * pow(heat, 5.0) * 0.55;
    fragColor = vec4(glow * mix(0.35, 1.0, vVis) * uPower, 0.0);
    return;
  }

  float t = uSince;
  float hit = smoothstep(0.0, 0.04, t);
  glow += vec3(1.0, 0.96, 0.90) * (16.0 * exp(-miss * miss * 0.55) + 3.2 * exp(-miss * 0.75)) * exp(-t * 8.0) * hit;
  glow += blackbody(1.6 + 4.0 * exp(-1.8 * t)) * exp(-miss * 0.62) * 0.75 * exp(-t * 2.1) * hit;
  // the shock front: a bubble of light, seen where the line of sight grazes it
  float front = 1.0 + 11.0 * (1.0 - exp(-1.25 * t));
  float rim = miss / front;
  if (rim < 1.0) {
    vec3 side = normalize(rd * along - to + 1e-4);
    float torn = textureLod(uVol, side * 0.35 + 0.2, 0.0).r;
    glow += vec3(0.62, 0.80, 1.0) * pow(rim, 22.0) * smoothstep(1.0, 0.975, rim) * (0.04 + 1.6 * torn * torn * torn) * exp(-t * 2.6) * 0.5 * hit;
  }
  // the shadow stays black: the flare only grazes it
  glow *= mix(0.35, 1.0, vVis) * mix(0.12, 1.0, smoothstep(1.9, 3.1, length(cross(ro, rd))));

  origin = planetAt(1.0);
  grown = uSize * (0.80 + 2.75 * (1.0 - exp(-1.55 * t)) + 0.16 * t);
  wound = 0.42 * t * t / (0.45 + t) + 0.05 * t * t;
  float s = clamp(t / 5.0, 0.0, 1.0);
  sunk = 1.0 - 0.50 * s * s;
  float fade = 1.0 - smoothstep(2.9, 5.0, t);

  // Tight bounds: the slab the orbit lies in, and a ball around the hole that holds the arc.
  ro -= vShift;
  vec3 nrm = cross(uAxisX, uAxisY);
  float half0 = grown * 1.05 * sunk;
  float dn = dot(rd, nrm), on = dot(ro, nrm);
  float ta = (-half0 - on) / dn, tb = (half0 - on) / dn;
  float R = (uOrbit.y + grown * 1.05) * sunk;
  float m = -dot(ro, rd), disc = m * m - dot(ro, ro) + R * R;
  float t0 = max(min(ta, tb), 0.2), t1 = max(ta, tb);
  if (disc > 0.0) { float q = sqrt(disc); t0 = max(t0, m - q); t1 = min(t1, m + q); } else t1 = -1.0;
  // and, while it is young, a ball around the blast itself
  float R2 = grown * 1.15 + uOrbit.y * wound * 1.9;
  float m2 = -dot(ro - origin, rd), disc2 = m2 * m2 - dot(ro - origin, ro - origin) + R2 * R2;
  if (disc2 > 0.0) { float q = sqrt(disc2); t0 = max(t0, m2 - q); t1 = min(t1, m2 + q); } else t1 = -1.0;

  vec3 col = vec3(0.0);
  float trans = 1.0;
  if (t1 > t0 && fade > 0.0) {
    vec3 view = normalize(uCam);
    float dt = (t1 - t0) / float(VOL_STEPS);
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + 0.618034 * floor(t * 60.0)); // new every frame, so the eye averages it out
    float thick = (24.0 * exp(-0.22 * t)) / grown * fade;
    for (int i = 0; i < VOL_STEPS; i++) {
      vec3 y = ro + rd * (t0 + dt * (float(i) + j));
      float r = length(y);
      vec3 q = unwind(y, r);
      vec2 g = gas(q, t);
      if (g.x <= 0.002) continue;
      // swallowed at the horizon; hidden when it passes behind the shadow
      float z = dot(y, view), b = length(y - view * z);
      float seen = smoothstep(1.5, 2.6, r) * mix(smoothstep(2.4, 2.9, b), mix(0.25, 1.0, smoothstep(2.1, 2.9, b)), step(0.0, z));
      float ty = uCam.y / (uCam.y - y.y + 1e-4);
      if (ty > 0.0 && ty < 1.0) seen *= 1.0 - 0.80 * discCover(length(mix(uCam, y, ty).xz));
      float a = 1.0 - exp(-g.x * thick * seen * dt);
      float e = g.y * g.y * g.y * g.y;
      vec3 light = blackbody(g.y) * min(0.026 * e, 15.0);
      // soot, lit by the disc from the hole's side and tinted by the fire within
      float lit = clamp(0.5 - 0.5 * dot(normalize(q + 1e-4), normalize(origin)), 0.0, 1.0);
      light += vec3(0.115, 0.080, 0.058) * (0.18 + 1.5 * lit * lit);
      col += trans * a * light;
      trans *= 1.0 - a;
      if (trans < 0.02) break;
    }
  }
  fragColor = vec4((col + glow * mix(0.45, 1.0, trans)) * uPower, 1.0 - trans);
}
