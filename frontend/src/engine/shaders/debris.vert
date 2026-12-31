precision highp float;
in vec3 position;
in vec4 aSeed;
in vec4 aSpin;             // axis, rate
in vec3 aShape;            // per-axis size

uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform float uTime;

centroid out vec3 vWorld;
centroid out vec3 vObj;
centroid out vec3 vN;
centroid out float vHeat;
centroid out float vShade;

mat3 rot(vec3 a, float t) {
  float c = cos(t), s = sin(t), k = 1.0 - c;
  return mat3(
    c + a.x * a.x * k, a.x * a.y * k + a.z * s, a.x * a.z * k - a.y * s,
    a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.y * a.z * k + a.x * s,
    a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
}

void main() {
  float R0 = mix(11.0, 19.0, aSeed.x);
  float dur = mix(70.0, 130.0, aSeed.x);
  float tau = fract(uTime / dur + aSeed.w);
  float q = max(1.0 - tau, 1e-4);
  float r = 2.2 + (R0 - 2.2) * pow(q, 0.66667);
  float phi = aSeed.y * TAU + 3.4 * dur * pow(R0, -1.35) * (1.0 - pow(q, 0.1)) * 10.0;
  float inc = (aSeed.z - 0.5) * 0.34;
  vec3 c = vec3(cos(phi) * r, r * inc * (r / R0), sin(phi) * r);

  // tidal stretch along the line to the hole, then gone before the ISCO
  float tide = smoothstep(7.5, 3.0, r);
  float grow = smoothstep(0.0, 0.05, tau) * smoothstep(2.9, 3.8, r);
  float vis;
  vec3 at = lensPoint(c, uCam, vis);
  grow *= smoothstep(0.05, 0.4, vis) * smoothstep(1.6, 4.6, length(at - uCam));

  mat3 m = rot(normalize(aSpin.xyz), uTime * aSpin.w + aSeed.y * 40.0);
  vec3 body, nor;
  vec3 id = aSeed.xyz * 7.0;
  rock(position, id, body, nor);
  vec3 p = m * (body * aShape);
  vec3 radial = normalize(c);
  p += radial * dot(p, radial) * tide * 2.6;
  p -= (p - radial * dot(p, radial)) * tide * 0.35;

  vWorld = at + p * grow;
  vObj = body * (0.7 + 5.0 * aShape.x) + id;
  vN = m * normalize(nor / aShape);
  vHeat = smoothstep(6.4, 3.2, r);
  vShade = fract(aSeed.w * 17.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
