// Baked once at start-up: equirectangular nebula and galactic band.
precision highp float;
in vec2 vNdc;
out vec4 fragColor;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float n3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) {
    s += a * n3(p);
    p = p * 2.03 + vec3(7.1, 3.7, 5.9);
    a *= 0.5;
  }
  return s;
}
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  float ph = (uv.x - 0.5) * 6.28318530718;
  float th = (uv.y - 0.5) * 3.14159265359;
  vec3 d = vec3(cos(th) * cos(ph), sin(th), cos(th) * sin(ph));

  vec3 q = vec3(fbm(d * 1.7 + 3.0), fbm(d * 1.7 + 9.0), fbm(d * 1.7 + 21.0));
  float cloud = fbm(d * 2.4 + q * 2.1);
  float veil = fbm(d * 4.8 - q * 1.6 + 31.0);

  // a tilted galactic plane, cut by dust
  float lat = dot(d, normalize(vec3(0.42, 0.78, -0.46)));
  float band = exp(-lat * lat * 13.0);
  float lane = smoothstep(0.38, 0.66, fbm(d * 5.5 + q * 1.3 + 50.0)) * exp(-lat * lat * 70.0);

  vec3 indigo = vec3(0.030, 0.046, 0.115);
  vec3 teal = vec3(0.016, 0.105, 0.125);
  vec3 rust = vec3(0.150, 0.058, 0.026);
  vec3 violet = vec3(0.075, 0.030, 0.120);

  vec3 c = vec3(0.0016, 0.0022, 0.0048);
  c += indigo * pow(smoothstep(0.36, 0.86, cloud), 1.5) * 0.9;
  c += teal * pow(smoothstep(0.46, 0.84, veil), 2.0) * (0.25 + band * 0.9);
  c += violet * pow(smoothstep(0.44, 0.82, q.x), 2.0) * 0.7;
  c += rust * band * pow(smoothstep(0.38, 0.82, cloud), 1.3) * 1.1;
  c += vec3(0.052, 0.046, 0.044) * band * smoothstep(0.3, 0.75, veil);
  c *= (1.0 - 0.85 * lane) * 0.62;
  fragColor = vec4(c, 1.0);
}
