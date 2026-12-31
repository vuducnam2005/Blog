precision highp float;
in vec3 vWorld;
in vec3 vObj;
in float vRadius;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform vec3 uCam;
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 v = normalize(uCam - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  vec3 l = normalize(-vWorld);
  float d2 = dot(vWorld, vWorld);

  float a = texture(uNoise, vObj.xy * 0.13).r;
  float b = texture(uNoise, vObj.yz * 0.13 + 0.37).r;
  float grain = texture(uNoise, vObj.xz * 0.3).a;
  // Cracks thinner than a pixel melt into an even glow instead of sparkling.
  float seam = a + b - 1.02;
  float px = fwidth(seam);
  float crack = (1.0 - smoothstep(0.0, 0.075 + 1.5 * px, abs(seam))) * 0.075 / (0.075 + 0.8 * px);
  float heat = smoothstep(17.0, 4.0, vRadius);

  vec3 rock = mix(vec3(0.020, 0.019, 0.021), vec3(0.060, 0.052, 0.050), grain);
  vec3 lit = rock * blackbody(4.4) * max(dot(n, l), 0.0) * 26.0 / d2;
  lit += rock * vec3(0.05, 0.08, 0.13);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * max(dot(n, l) + 0.35, 0.0);
  lit += vec3(1.0, 0.46, 0.16) * rim * 9.0 / vRadius * 0.16;

  vec3 lava = blackbody(1.5 + 1.9 * heat) * (crack * (0.30 + 3.6 * heat * heat) + heat * heat * 0.12);
  fragColor = vec4(lit + lava, 1.0);
}
