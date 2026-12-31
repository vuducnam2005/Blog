// Every boulder gets its own shape from the noise volume: a lumpy body with
// dents where the cells sit.
precision highp sampler3D;
uniform sampler3D uVol;
float rockAt(vec3 n, vec3 id) {
  float body = textureLod(uVol, n * 0.17 + id, 0.0).r - 0.5;
  float dent = textureLod(uVol, n * 0.21 + id.zxy, 0.0).b;
  return 0.86 + 0.85 * body - 0.34 * smoothstep(0.5, 0.95, dent);
}
void rock(vec3 n, vec3 id, out vec3 p, out vec3 nor) {
  vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  vec3 n1 = normalize(n + t * 0.16), n2 = normalize(n + b * 0.16);
  p = n * rockAt(n, id);
  nor = normalize(cross(n1 * rockAt(n1, id) - p, n2 * rockAt(n2, id) - p));
  if (dot(nor, n) < 0.0) nor = -nor;
}
