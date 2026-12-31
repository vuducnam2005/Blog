// Camera-facing additive sprite: star corona, and the Eco tier's bloom stand-in.
precision highp float;
in vec3 position;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform vec3 uCenter;
uniform float uSize;
uniform float uLens;
out vec2 vUv;
out float vVis;
void main() {
  vec4 c = viewMatrix * vec4(lensPointK(uCenter, uCam, uLens, vVis), 1.0);
  c.xy += position.xy * uSize;
  vUv = position.xy;
  gl_Position = projectionMatrix * c;
}
