// Pieces of the planet, still molten. Shares its fragment shader with the debris.
precision highp float;
in vec3 position;
in vec4 aSeed;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
centroid out vec3 vWorld;
centroid out vec3 vObj;
centroid out vec3 vN;
centroid out float vHeat;
centroid out float vShade;
void main() {
  float k, vis;
  vec3 c = blastAt(aSeed, uSince, 0.7, 4.6, k);
  vec3 at = lensPoint(c, uCam, vis);
  float big = uSize * mix(0.04, 0.20, fract(aSeed.w * 7.3) * fract(aSeed.w * 7.3));
  big *= smoothstep(0.0, 0.08, uSince) * (1.0 - smoothstep(0.55, 0.95, k)) * smoothstep(0.05, 0.4, vis);
  big *= smoothstep(1.2, 3.4, length(at - uCam)) * step(0.0, uSince);

  float a = uSince * (2.0 + 5.0 * aSeed.z) + aSeed.x * 40.0;
  vec3 ax = normalize(aSeed.xyz - 0.5 + 0.001);
  vec3 body, nor;
  vec3 id = aSeed.xyz * 7.0;
  rock(position, id, body, nor);
  vec3 p = body * vec3(1.0, 0.62, 0.8);
  nor = normalize(nor / vec3(1.0, 0.62, 0.8));
  float ca = cos(a), sa = sin(a);
  p = p * ca + cross(ax, p) * sa + ax * dot(ax, p) * (1.0 - ca);
  vN = nor * ca + cross(ax, nor) * sa + ax * dot(ax, nor) * (1.0 - ca);
  vec3 radial = normalize(c);
  p += radial * dot(p, radial) * k * 3.0;

  vWorld = at + p * big;
  vObj = body * 1.2 + id;
  vShade = aSeed.y;
  vHeat = mix(1.0, 0.30, smoothstep(0.0, 2.6, uSince)) + 0.5 * k * k; // cools, then heats up again on the way in
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
