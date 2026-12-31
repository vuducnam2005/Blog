precision highp float;
in vec3 position;          // flat annulus, planet radii
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
out float vR;
out float vVis;
out vec3 vWorld;
void main() {
  vec3 c = planetAt(uFall);
  vec3 radial = normalize(c);
  float tide = smoothstep(0.34, 0.92, uFall);
  vec3 p = vec3(position.x * 0.93 - position.y * 0.10, position.x * 0.37 + position.y * 0.26, position.y * 0.96) * uSize;
  p += radial * dot(p, radial) * tide * 2.4; // the first thing the tide unravels
  vR = length(position.xy);
  vWorld = lensPoint(c, uCam, vVis) + p * (1.0 - smoothstep(0.0, 0.05, uSince));
  vVis = (1.0 - smoothstep(0.55, 0.95, uFall));
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
