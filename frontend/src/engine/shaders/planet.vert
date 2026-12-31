precision highp float;
in vec3 position;
in vec4 aPlate;            // plate centre, random; w < 0 is the core
in vec2 aCrust;            // depth into the crust, distance to the nearest fracture
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform float uTime;
centroid out vec3 vN;
centroid out vec3 vObj;
centroid out vec3 vWorld;
centroid out vec2 vCrust;
centroid out float vCore;

vec3 radial;
float tide;
// object space -> world: spin about a leaning axis
vec3 spin(vec3 q) {
  float a = uTime * 0.32, ca = cos(a), sa = sin(a);
  q = vec3(q.x * ca - q.z * sa, q.y, q.z * ca + q.x * sa);
  return vec3(q.x * 0.93 - q.y * 0.37, q.y * 0.93 + q.x * 0.37, q.z);
}
// tides draw both ends out, the near one more
vec3 pull(vec3 n) {
  float al = dot(n, radial);
  float along = al * (1.0 + 0.55 * tide + (al < 0.0 ? 0.60 * tide * al * al : 0.0));
  return radial * along + (n - radial * al) * (1.0 - 0.20 * tide * (0.6 + 0.4 * al * al));
}
void main() {
  vec3 c = planetAt(uFall);
  radial = normalize(c);
  tide = smoothstep(0.40, 1.0, uFall);
  tide *= tide;
  bool core = aPlate.w < 0.0;
  float after = max(uSince, 0.0);
  vec3 n = spin(position);
  float vis, k = 0.0;
  vec3 at, p;

  if (core) {
    at = lensPoint(c, uCam, vis);
    p = pull(n * 0.90) * uSize * (1.0 + 0.5 * after) * (1.0 - smoothstep(0.10, 0.30, after));
  } else {
    vec3 mid = spin(aPlate.xyz);
    float thick = 0.13 + 0.10 * aPlate.w;
    vec3 local = pull(n * (1.0 - thick * aCrust.x)) - pull(mid * 0.92);
    // the shell loosens before it goes
    float loose = smoothstep(0.80, 1.0, uFall);
    vec3 seat = pull(mid * (0.92 + 0.11 * loose * loose * (0.3 + aPlate.w))) * uSize;
    float speed = (1.0 + 3.2 * fract(aPlate.w * 5.7)) * (0.5 + 0.5 * uSize);
    vec3 w = uSince > 0.0 ? flung(seat, normalize(seat) * speed, fract(aPlate.w * 9.1), after, k) : c + seat;
    // one image while whole; each plate is bent on its own path once loose
    vec3 own = lensPoint(w, uCam, vis);
    float v0;
    at = mix(lensPoint(c, uCam, v0) + w - c, own, smoothstep(0.0, 0.7, after));
    float a = after * (0.8 + 3.0 * fract(aPlate.w * 3.3));
    vec3 ax = normalize(cross(mid, vec3(0.3, 0.8, 0.5)) + mid * (aPlate.w - 0.5));
    float ca = cos(a), sa = sin(a);
    p = local * uSize;
    p = p * ca + cross(ax, p) * sa + ax * dot(ax, p) * (1.0 - ca);
    n = n * ca + cross(ax, n) * sa + ax * dot(ax, n) * (1.0 - ca);
    vec3 r = normalize(w);
    p += r * dot(p, r) * k * 1.1;
    p *= (1.0 - smoothstep(0.35, 0.90, k)) * smoothstep(0.02, 0.4, vis + step(uSince, 0.0));
  }
  p *= smoothstep(1.2, 3.4, length(at - uCam));
  vWorld = at + p;
  vN = n;
  vObj = position;
  vCrust = aCrust;
  vCore = float(core);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
