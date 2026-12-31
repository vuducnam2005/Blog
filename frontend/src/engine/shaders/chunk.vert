// Pieces of the planet, still molten. Shares its fragment shader with the debris.
precision highp float;
in vec3 position;
in vec4 aSeed;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
out vec3 vWorld;
out vec3 vObj;
out float vRadius;
void main() {
  float k, vis;
  vec3 c = blastAt(aSeed, uSince, 0.7, 4.6, k);
  vec3 at = lensPoint(c, uCam, vis);
  float big = uSize * mix(0.09, 0.40, fract(aSeed.w * 7.3) * fract(aSeed.w * 7.3));
  big *= smoothstep(0.0, 0.08, uSince) * (1.0 - smoothstep(0.55, 0.95, k)) * smoothstep(0.05, 0.4, vis);
  big *= smoothstep(1.2, 3.4, length(at - uCam)) * step(0.0, uSince);

  float a = uSince * (2.0 + 5.0 * aSeed.z) + aSeed.x * 40.0;
  vec3 ax = normalize(aSeed.xyz - 0.5 + 0.001);
  vec3 p = position * vec3(1.0, 0.72, 0.85);
  p = p * cos(a) + cross(ax, p) * sin(a) + ax * dot(ax, p) * (1.0 - cos(a));
  vec3 radial = normalize(c);
  p += radial * dot(p, radial) * k * 3.0;

  vWorld = at + p * big;
  vObj = position * 1.3 + aSeed.xyz * 9.0;
  vRadius = 3.0 + 3.2 * uSince; // hottest right after the blast
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
