// Covers the screen at the depth of the blast, so plates nearer than it stay in front.
precision highp float;
in vec3 position;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
out vec3 vRay;
flat out vec3 vAt;         // where the planet appears once lensed
flat out vec3 vShift;
flat out float vVis;
void main() {
  vec3 c = planetAt(uFall);
  vAt = lensPoint(c, uCam, vVis);
  vShift = (vAt - c) * exp(-1.1 * max(uSince, 0.0));
  vec4 p = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  mat4 P = projectionMatrix;
  vec3 ray = vec3((position.x + P[2][0]) / P[0][0], (position.y + P[2][1]) / P[1][1], -1.0);
  vRay = transpose(mat3(viewMatrix)) * ray;
  gl_Position = vec4(position.xy, clamp(p.z / p.w, -1.0, 1.0), 1.0);
}
