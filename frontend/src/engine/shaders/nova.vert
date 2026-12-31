precision highp float;
in vec3 position;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
out vec2 vUv;
out float vVis;
void main() {
  vec4 c = viewMatrix * vec4(lensPoint(planetAt(uFall), uCam, vVis), 1.0);
  c.xy += position.xy * uSize * 8.5;
  vUv = position.xy;
  gl_Position = projectionMatrix * c;
}
