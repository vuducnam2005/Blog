precision highp float;
in vec3 position;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform float uTime;
out vec3 vN;
out vec3 vWorld;
out float vTip;
void main() {
  vec3 n = normalize(position);
  vec3 axis = normalize(-uStar);
  float c = dot(n, axis);
  // Roche lobe: round at the back, drawn to a point towards the hole
  float tip = pow(max(c, 0.0), 2.0);
  float rad = 1.5 * (1.0 + 0.18 * c + 1.35 * pow(max(c, 0.0), 6.0));
  rad *= 1.0 + 0.012 * sin(uTime * 0.9 + n.y * 5.0);
  vec3 p = n * rad;
  float along = dot(p, axis);
  p = axis * along + (p - axis * along) * (1.0 - 0.42 * tip);
  float vis;
  vec3 w = lensPointK(uStar + p, uCam, 0.12, vis);
  vN = n;
  vWorld = w;
  vTip = max(c, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
