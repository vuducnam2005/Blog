precision highp float;
precision highp int;

in vec2 vNdc;
out vec4 fragColor;

uniform vec3 uCam;
uniform mat3 uCamRot;
uniform vec4 uProj;        // 1/P00, 1/P11, P02, P12
uniform float uPixel;      // radians per pixel
uniform float uTime;
uniform float uFeed;       // ring flash from swallowed photons and shockwaves
uniform sampler2D uNoise;
uniform sampler2D uSky;

const float R_B = 11.5;    // outside this sphere bending is handled in closed form
const float KERR = 1.0;    // image-plane distortion for spin a ~ 0.88

// Integral of cos^3: the closed-form bending along a straight segment.
float F(float t) { return t - t * t * t / 3.0; }

vec3 stars(vec3 d) {
  vec3 a = abs(d);
  vec2 uv;
  float face;
  if (a.x >= a.y && a.x >= a.z) { uv = d.yz / a.x; face = d.x > 0.0 ? 1.0 : 2.0; }
  else if (a.y >= a.z) { uv = d.xz / a.y; face = d.y > 0.0 ? 3.0 : 4.0; }
  else { uv = d.xy / a.z; face = d.z > 0.0 ? 5.0 : 6.0; }

  vec3 sum = vec3(0.0);
  float scale = 21.0;
  for (int i = 0; i < 3; i++) {
    vec2 g = uv * scale;
    vec2 id = floor(g);
    vec3 h = fract(vec3(id.xyx + face * 19.7 + float(i) * 47.3) * vec3(0.1031, 0.1030, 0.0973));
    h += dot(h, h.yxz + 33.33);
    h = fract((h.xxy + h.yzz) * h.zyx);
    vec2 off = (h.xy - 0.5) * 0.72;
    float dist = length(fract(g) - 0.5 - off) / scale;
    float mag = h.z * h.z * h.z;
    mag *= mag;
    mag *= step(0.42, h.y) * mag;               // most cells stay nearly empty
    float sz = uPixel * (0.55 + 0.6 * mag);
    float core = exp(-dist * dist / (sz * sz));
    float glow = mag * 0.035 * exp(-dist / (uPixel * 4.0));
    vec3 tint = mix(vec3(1.0, 0.72, 0.46), vec3(0.62, 0.8, 1.0), fract(h.x * 7.31 + h.y * 3.1));
    sum += tint * (core * (0.045 + 4.5 * mag) + glow);
    scale *= 1.92;
  }
  return sum;
}

vec3 background(vec3 d) {
  vec2 uv = vec2(atan(d.z, d.x) / TAU + 0.5, asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5);
  return textureLod(uSky, uv, 0.0).rgb + stars(d);
}

// Relativistic Doppler factor of disc gas at p, seen along photon direction d.
// `d` must be unit length: |v| grows inside the potential and would push this past 1.
float doppler(vec3 p, float r, vec3 d) {
  float beta = sqrt(0.5 / max(r - 1.0, 0.75));
  vec3 tang = vec3(-p.z, 0.0, p.x) / max(r, 1e-3);
  float gamma = inversesqrt(1.0 - min(beta * beta, 0.8));
  return sqrt(max(1.0 - 1.0 / r, 0.05)) * 1.16 / (gamma * (1.0 + beta * dot(tang, d)));
}

vec4 discNoise(float r, float phi, float fine, float lod) {
  // Keplerian shear winds a texture up forever, so two copies take turns: each
  // one is reset while its partner carries the full weight.
  const float T = 13.0;
  float om = 4.4 * pow(r, -1.5);
  float c = uTime / T;
  float p1 = fract(c), p2 = fract(c + 0.5);
  float w = abs(2.0 * p1 - 1.0);
  float u = phi / TAU;
  float v = log(r) * 0.62;
  vec2 uv1 = vec2(2.0 * (u - om * (p1 - 0.5) * T / TAU) + floor(c) * 0.37, v);
  vec2 uv2 = vec2(2.0 * (u - om * (p2 - 0.5) * T / TAU) + floor(c + 0.5) * 0.61 + 0.23, v + 0.41);
  vec4 n = mix(textureLod(uNoise, uv1 * fine, lod), textureLod(uNoise, uv2 * fine, lod), w);
  // restore the contrast that blending two layers averages away
  return clamp(0.45 + (n - 0.45) * inversesqrt(w * w + (1.0 - w) * (1.0 - w)), 0.0, 1.3);
}

// Emission (rgb) and opacity (a) where a ray pierces the equatorial plane.
vec4 shadeDisc(vec3 p, vec3 d, float path) {
  float r = length(p.xz);
  if (r < DISC_IN * 0.90 || r > DISC_OUT) return vec4(0.0);

  float foot = uPixel * path / max(abs(d.y), 0.06);
  float lod = clamp(log2(foot / r * 230.0), 0.0, 6.0);
  float phi = atan(p.z, p.x);
  vec4 n = discNoise(r, phi, 1.0, lod);

  // The gas has height: slide the hit along the ray to where it meets the crests.
  vec3 q = p - d * (n.r - 0.45) * 0.085 * r / max(abs(d.y), 0.22);
  r = length(q.xz);
  phi = atan(q.z, q.x);
  n = mix(n, discNoise(r, phi, 1.0, lod), 0.8);
  vec4 f = discNoise(r, phi, 3.0, lod + 1.58);  // threads too fine for the first layer

  float inner = smoothstep(DISC_IN * 0.94, DISC_IN + 0.30, r);
  float outer = 1.0 - smoothstep(4.4, DISC_OUT, r + (n.r - 0.5) * 3.0);
  float threads = n.g * n.g * (0.45 + 1.1 * f.g) + 0.45 * f.g * f.g * f.g;
  float fil = 0.07 + 1.30 * threads + 0.42 * n.r * n.r + 0.16 * f.r;
  float gaps = 1.0 - 0.80 * n.a * smoothstep(2.4, 4.2, r) * (0.55 + 0.45 * f.a);
  float dens = inner * outer * fil * gaps;

  float del = doppler(q, r, d);
  // Temperature of a thin accretion disc, falling to zero stress at its inner edge.
  float heat = pow(DISC_IN / r, 0.75);
  float k = 6.9 * heat * del * (0.86 + 0.30 * n.b + 0.16 * f.g);
  vec3 c = blackbody(k);
  c = mix(c, c * c, 0.55 * (1.0 - smoothstep(4.0, 7.0, k)));   // embers go red, not brown
  c = mix(c, vec3(0.62, 0.80, 1.0), 0.40 * smoothstep(7.5, 13.0, k));

  float power = pow(DISC_IN / r, 1.9) * (1.0 + 2.2 * n.b * n.b);
  float beam = pow(del, 3.0) + 0.07;            // floor keeps the receding side legible
  float e = dens * power * beam * 2.3;
  // a long shoulder, so the approaching side keeps its threads instead of going flat white
  e = e / (1.0 + 0.42 * e);
  return vec4(c * e, clamp(dens * 1.35, 0.0, 0.96));
}

void main() {
  vec3 ro = uCam;
  vec3 rd = normalize(uCamRot * vec3((vNdc.x + uProj.z) * uProj.x, (vNdc.y + uProj.w) * uProj.y, -1.0));

  float Rc = length(ro);
  float sc = -dot(ro, rd);                      // path length to closest approach
  vec3 bp = ro + rd * sc;
  float b0 = length(bp);
  vec3 bn = bp / max(b0, 1e-4);

  // Kerr: the side rotating towards us is squeezed into a flat "D" edge.
  vec3 appr = normalize(cross(rd, vec3(0.0, 1.0, 0.0)) + vec3(1e-5, 0.0, 0.0));
  float side = dot(bn, appr);
  float near = exp(-pow(max(b0 - 2.2, 0.0) * 0.42, 2.0));
  float squeeze = KERR * near * (0.055 * side + 0.075 * side * max(side, 0.0));
  float b = b0 * (1.0 + squeeze);

  float tc = sc / Rc;
  float s2 = R_B * R_B - b * b;
  bool marched = s2 > 0.0 && sc > -sqrt(max(s2, 0.0));

  vec3 col = vec3(0.0);
  float trans = 1.0;
  vec3 dir = rd;
  bool captured = false;

  if (!marched) {
    // Early-out: one analytic Einstein deflection bends the whole sky.
    dir = normalize(rd - bn * (1.5 / b * (F(tc) + 2.0 / 3.0) * (1.0 + 1.47 / b)));
  } else {
    vec3 x = ro + bp * squeeze;
    vec3 v = rd;
    float path = 0.0;
    float s0 = sqrt(s2);
    float enter = sc - s0;
    if (enter > 0.0) {
      x += v * enter;
      path = enter;
      v = normalize(v - bn * (1.5 / max(b, 0.4) * (F(tc) - F(s0 / R_B))));
    }

    vec3 L = cross(x, v);
    float L2 = dot(L, L);
    float bEff = sqrt(L2);
    float stopR = bEff < BC ? DISC_IN * 0.9 : 1.02;

    float r = length(x);
    float ir2 = 1.0 / (r * r);
    vec3 acc = x * (-1.5 * L2 * ir2 * ir2 / r);

    for (int i = 0; i < STEPS; i++) {
      float dl = clamp(STEP_K * (r - 0.65), 0.045, STEP_MAX);
      vec3 xp = x;
      v += acc * (dl * 0.5);
      x += v * dl;
      path += dl;
      r = length(x);
      ir2 = 1.0 / (r * r);
      acc = x * (-1.5 * L2 * ir2 * ir2 / r);
      v += acc * (dl * 0.5);

      // Thin plasma haze around the plane, integrated exactly over the step so
      // it never bands no matter how long the step is.
      float ya = abs(xp.y), yb = abs(x.y);
      if (min(ya, yb) < 1.1 || xp.y * x.y < 0.0) {
        float rm = length((x.xz + xp.xz) * 0.5);
        if (rm > DISC_IN * 0.85 && rm < DISC_OUT) {
          float H = 0.050 * rm;
          float ea = exp(-ya / H), eb = exp(-yb / H);
          float cross0 = xp.y * x.y < 0.0 ? 2.0 - ea - eb : abs(ea - eb);
          float dy = abs(x.y - xp.y);
          float amount = dy > 1e-3 ? H * cross0 / dy * dl : ea * dl;
          float prof = smoothstep(DISC_IN * 0.85, 3.2, rm) * (1.0 - smoothstep(4.5, DISC_OUT, rm));
          float del = doppler(x, length(x.xz) + 0.01, normalize(v));
          float tau = amount * prof * (bEff < BC ? 0.035 : 0.11); // the shadow stays black
          col += trans * blackbody(6.0 * pow(DISC_IN / rm, 0.7) * del) * tau
               * (pow(del, 3.0) + 0.05) * pow(DISC_IN / rm, 1.3) * 1.1;
          trans *= exp(-tau * 0.55);
        }
      }

      if (xp.y * x.y <= 0.0) {
        float t = xp.y / (xp.y - x.y + (xp.y >= 0.0 ? 1e-6 : -1e-6));
        vec4 s = shadeDisc(mix(xp, x, t), normalize(v), path - dl * (1.0 - t));
        col += trans * s.rgb;
        trans *= 1.0 - s.a;
      }

      if (r < stopR) { captured = true; break; }
      if (r > R_B && dot(x, v) > 0.0) break;
      if (trans < 0.02) break;
    }

    if (!captured) {
      // Bending still to come after the last step, in closed form.
      vec3 vn = normalize(v);
      float along = dot(x, vn);
      vec3 perp = x - vn * along;
      float pb = max(length(perp), 0.6);
      dir = normalize(vn - perp / pb * (1.5 / pb * (2.0 / 3.0 - F(clamp(along / r, -1.0, 1.0)))));
      if (r < 2.0 && bEff < BC * 1.01) captured = true;
    }

    // Photon rings: light that circled the hole once (n=1) and twice (n=2).
    float px = uPixel * Rc;
    vec3 up = cross(appr, rd);
    float ang = atan(dot(bn, up), side);
    float ca = textureLod(uNoise, vec2(ang / TAU * 3.0 - uTime * 0.05, 0.3 + uTime * 0.013), 1.0).g;
    float cb = textureLod(uNoise, vec2(ang / TAU * 5.0 + uTime * 0.08, 0.7), 2.0).r;
    float w1 = max(0.0165, px * 0.80), w2 = max(0.0065, px * 0.55);
    float r1 = (bEff - 2.665) / w1, r2 = (bEff - 2.606) / w2;
    float beam = mix(0.16, 1.9, smoothstep(-1.0, 1.0, side));
    vec3 hot = mix(vec3(1.0, 0.52, 0.18), vec3(1.0, 0.93, 0.82), smoothstep(-0.8, 0.5, side));
    vec3 ring = hot * exp(-r1 * r1) * (0.9 + 4.2 * ca * ca) * min(1.0, 0.0165 / (px * 0.55)) + hot * exp(-r2 * r2) * (0.8 + 2.4 * cb * cb);
    float halo = exp(-abs(bEff - 2.67) * 6.5) * step(2.6, bEff) * 0.16;
    // the near side of the disc passes in front of it
    col += trans * trans * (ring + hot * halo) * beam * (1.0 + uFeed);
  }

  if (!captured) col += trans * background(dir);
  fragColor = vec4(min(col, vec3(14.0)), 1.0);
}
