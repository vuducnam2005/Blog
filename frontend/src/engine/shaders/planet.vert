precision highp float;
in vec3 position;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform float uTime;
out vec3 vN;
out vec3 vObj;
out vec3 vWorld;
void main() {
  vec3 c = planetAt(uFall);
  vec3 radial = normalize(c);
  float tide = smoothstep(0.40, 1.0, uFall);
  tide *= tide;
  vec3 n = normalize(position);
  float al = dot(n, radial);
  // tides pull both ends; the one facing the hole is drawn to a point
  float along = al * uSize * (1.0 + 0.62 * tide + (al < 0.0 ? 1.15 * tide * al * al * al * al : 0.0));
  vec3 side = (n - radial * al) * uSize * (1.0 - 0.24 * tide * (0.5 + 0.5 * abs(al)));
  vec3 p = radial * along + side;
  p += n * uSize * 0.05 * tide * sin(n.x * 9.0 + uTime * 11.0) * sin(n.y * 8.0 - uTime * 9.0);

  float vis;
  vec3 at = lensPoint(c, uCam, vis);
  p *= (1.0 - smoothstep(0.0, 0.07, uSince)) * smoothstep(1.2, 3.4, length(at - uCam));
  vWorld = at + p;
  vN = n;
  // spin about a leaning axis
  float a = uTime * 0.32, ca = cos(a), sa = sin(a);
  vec3 q = vec3(n.x * 0.93 + n.y * 0.37, n.y * 0.93 - n.x * 0.37, n.z);
  vObj = vec3(q.x * ca + q.z * sa, q.y, q.z * ca - q.x * sa);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
