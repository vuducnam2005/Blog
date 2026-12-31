precision highp float;
in vec2 vUv;
in float vVis;
out vec4 fragColor;
uniform vec3 uTint;
uniform float uInner;      // radius of the dark centre, as a fraction of the sprite
void main() {
  float r = length(vUv);
  float e = max(r - uInner, 0.0) / (1.0 - uInner);
  float a = exp(-e * 5.2) * (1.0 - smoothstep(0.7, 1.0, r)) * smoothstep(uInner * 0.93, uInner, r);
  fragColor = vec4(uTint * a * vVis, 1.0);
}
