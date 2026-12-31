precision highp float;
in vec3 position;          // x: 0..1 along the stream, y: -1..1 across
in float aStrand;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform float uTime;
out vec2 vUv;
out float vStrand;
out float vVis;
vec3 strand(float u) {
  vec3 p = streamPath(u);
  vec3 t = normalize(streamPath(u + 0.01) - p);
  vec3 a = normalize(cross(t, vec3(0.0, 1.0, 0.0)));
  vec3 b = cross(a, t);
  float ph = u * 15.0 - uTime * 0.55 + aStrand * 2.094;
  float amp = 0.34 * sin(clamp(u, 0.0, 1.0) * PI) * (0.4 + aStrand * 0.35);
  return p + (a * cos(ph) + b * sin(ph)) * amp;
}
void main() {
  float u = position.x;
  vec3 p = strand(u);
  vec3 t = strand(min(u + 0.012, 1.0)) - strand(max(u - 0.012, 0.0));
  vec3 side = normalize(cross(t, uCam - p) + 1e-5);
  float width = mix(0.26, 0.8, smoothstep(0.0, 0.55, u)) * (0.40 + 0.22 * aStrand);
  vec3 w = lensPointK(p + side * position.y * width, uCam, mix(0.12, 1.0, smoothstep(0.0, 0.6, u)), vVis);
  vUv = position.xy;
  vStrand = aStrand;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
