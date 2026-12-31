// Shared constants and helpers. Units: Schwarzschild radius r_s = 1.
#define TAU 6.28318530718
#define PI 3.14159265359

const float BC = 2.598076;     // critical impact parameter, 3*sqrt(3)/2
const float DISC_IN = 2.25;    // inner edge of the glowing disc
const float DISC_OUT = 9.8;    // outer edge, already faded to nothing

// Kelvin / 1000 -> linear RGB, unit peak. Smooth fit of the Planckian locus.
vec3 blackbody(float k) {
  float t = clamp(k, 1.0, 30.0) * 10.0;
  vec3 c;
  c.r = t <= 66.0 ? 1.0 : 1.292936 * pow(t - 60.0, -0.1332047592);
  c.g = t <= 66.0 ? 0.3900816 * log(t) - 0.6318414 : 1.1298909 * pow(t - 60.0, -0.0755148492);
  c.b = t >= 66.0 ? 1.0 : (t <= 19.0 ? 0.0 : 0.5432068 * log(t - 10.0) - 1.1962541);
  c = clamp(c, 0.0, 1.0);
  return c * c * (c * 0.305306 + 0.682171) + c * 0.012523; // sRGB -> linear
}

// How much of what lies behind the disc plane the disc blocks at radius r.
float discCover(float r) {
  return smoothstep(DISC_IN, DISC_IN + 0.7, r) * (1.0 - smoothstep(5.5, DISC_OUT, r));
}
