precision highp float;
in vec3 position;          // x: -1..1 across, y: 0..1 along
in float aPole;            // +1 north, -1 south
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
out vec2 vUv;
out vec3 vWorld;
void main() {
  float h = 0.9 + 33.0 * position.y * (0.25 + 0.75 * position.y);
  float halfW = 0.62 + 0.098 * h;
  vec3 axisPt = vec3(0.0, h * aPole, 0.0);
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), uCam - axisPt));
  vWorld = axisPt + side * position.x * halfW;
  vUv = vec2(position.x, h);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
