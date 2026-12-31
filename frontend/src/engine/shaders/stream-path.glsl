// The gas stream pulled off the companion star: Roche tip -> disc rim.
uniform vec3 uStar;
vec3 streamPath(float u) {
  float rs = length(uStar.xz);
  float ph = atan(uStar.z, uStar.x);
  float r = mix(rs - 3.1, 5.4, 1.0 - pow(1.0 - u, 1.35));
  float a = ph + 3.5 * pow(u, 1.75);
  float y = uStar.y * pow(1.0 - u, 1.7);
  return vec3(cos(a) * r, y, sin(a) * r);
}
