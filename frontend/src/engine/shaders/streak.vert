// Instanced streaks. Every position is a closed-form function of time, so the
// CPU never touches a particle. MODE selects the trajectory.
precision highp float;
in vec3 position;          // x: 0 tail .. 1 head, y: -1 .. 1
in vec4 aSeed;
#if MODE == TOUCH
in vec3 aOrigin;
in vec3 aNormal;
in vec2 aBirth;            // start time, duration
#endif

uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam;
uniform vec2 uRes;
uniform float uTime;
uniform float uGain;
uniform float uStream;
uniform vec3 uCamVel;
#if MODE == TAIL || MODE == BLAST
uniform float uPower;
#endif

out vec3 vColor;
out vec3 vCap;             // along, length, across (px / width)

#if MODE == INFALL
float gDur;
float radiusAt(float tau) {
  float R0 = mix(8.5, 34.0, aSeed.x);
  return 1.0 + (R0 - 1.0) * pow(max(1.0 - tau, 1e-5), 0.66667); // free fall: r ~ (t_c - t)^2/3
}
vec3 pathAt(float tau) {
  float R0 = mix(8.5, 34.0, aSeed.x);
  float q = max(1.0 - tau, 1e-5);
  float r = radiusAt(tau);
  // integral of r^-1.35 along the fall, which is what winds the spiral
  float phi = aSeed.y * TAU + 6.0 * gDur * pow(R0, -1.35) * (1.0 - pow(q, 0.1)) * 10.0;
  float inc = (aSeed.z - 0.5);
  inc = sign(inc) * pow(abs(inc) * 2.0, 1.7) * 0.85;
  float y = r * inc * pow(r / R0, 0.85);
  return vec3(cos(phi) * r, y, sin(phi) * r);
}
#elif MODE == STREAM
vec3 pathAt(float tau) {
  vec3 p = streamPath(clamp(tau, 0.0, 1.0));
  float spread = 0.12 + 0.75 * sin(clamp(tau, 0.0, 1.0) * PI);
  vec3 j = vec3(aSeed.x - 0.5, aSeed.y - 0.5, aSeed.z - 0.5) * 2.0;
  return p + j * dot(j, j) * spread * 0.62;
}
#elif MODE == DUST
const float BOX = 15.0;
vec3 pathAt(float tau) {
  vec3 slow = vec3(sin(uTime * 0.05 + aSeed.w * TAU), uTime * 0.02, cos(uTime * 0.04 + aSeed.x * TAU)) * 0.6;
  return uCam + mod(aSeed.xyz * BOX + slow - uCam, BOX) - BOX * 0.5;
}
#elif MODE == TAIL
// Tidal arms: the near side races ahead and falls in, the far side trails and lags.
vec3 pathAt(float age) {
  float inner = step(aSeed.z, 0.62);
  vec3 c = planetAt(uFall);
  vec3 d = (aSeed.xyw - 0.5) * uSize;
  float w = 0.35 + 0.9 * aSeed.y;
  vec3 p = orbitTurn(c + d * (0.9 + 1.5 * age), (inner > 0.5 ? 1.55 : -1.25) * age * w);
  return p * (inner > 0.5 ? 1.0 - 0.52 * age * w : 1.0 + 0.40 * age * w);
}
#elif MODE == BLAST
vec3 pathAt(float t) {
  float k;
  return blastAt(aSeed, t, 1.0, 11.0, k);
}
#else
vec3 pathAt(float tau) {
  float q = 1.0 - clamp(tau, 0.0, 1.0);
  float rho = pow(q, 0.72);
  float ang = (1.0 - pow(q, 0.55)) * (4.6 + 2.6 * aSeed.x);
  vec3 u = aOrigin * mix(1.0, rho, 1.0);
  vec3 p = u * cos(ang) + cross(aNormal, u) * sin(ang);
  float spread = 0.9 * sin(q * PI * 0.5) * (0.25 + 0.75 * tau);
  return p + (aSeed.yzw - 0.5) * spread;
}
#endif

void main() {
  float tau, dt, size, r;
  vec3 color;
  float alpha;
#if MODE == INFALL
  gDur = mix(9.0, 27.0, aSeed.x);
  tau = fract(uTime / gDur + aSeed.w);
  r = radiusAt(tau);
  float tidal = smoothstep(4.4, 1.35, r);
  dt = (0.012 + 0.07 * aSeed.y * smoothstep(11.0, 4.0, r)) * (1.0 + 2.4 * tidal) / gDur;
  size = mix(0.010, 0.030, aSeed.y * aSeed.y * aSeed.y) * mix(1.0, 0.6, tidal);
  float k = mix(2.1 + 2.2 * aSeed.z, 10.5, smoothstep(13.0, 3.0, r));
  color = blackbody(k);
  color = mix(color, vec3(0.32, 0.86, 1.0), step(0.70, fract(aSeed.w * 37.0)) * smoothstep(3.0, 9.0, r) * 0.85);
  color = mix(vec3(1.0, 0.16, 0.03), color, smoothstep(1.25, 2.3, r));   // gravitational redshift
  // mostly faint dust, a few real sparks
  alpha = smoothstep(0.0, 0.12, tau) * smoothstep(1.12, 2.1, r) * mix(0.10, 0.62, smoothstep(11.0, 3.0, r));
  alpha *= 0.30 + 1.5 * pow(fract(aSeed.w * 91.0), 5.0);
#elif MODE == STREAM
  tau = fract(uTime * mix(0.045, 0.085, aSeed.w) + aSeed.x * 13.7 + aSeed.z * 5.1);
  dt = 0.004 + 0.012 * tau;
  r = length(pathAt(tau).xz);
  size = mix(0.022, 0.055, aSeed.y);
  color = mix(blackbody(13.0), blackbody(5.0), smoothstep(0.05, 0.85, tau));
  alpha = smoothstep(0.0, 0.03, tau) * (1.0 - smoothstep(0.86, 1.0, tau)) * (0.12 + 0.8 * pow(fract(aSeed.w * 53.0), 4.0)) * uStream;
#elif MODE == DUST
  tau = 0.0;
  dt = 0.0;
  vec3 at = pathAt(0.0);
  float away = length(at - uCam);
  r = length(at);
  size = mix(0.005, 0.017, aSeed.w * aSeed.w);
  color = mix(vec3(0.60, 0.80, 1.0), vec3(1.0, 0.70, 0.40), step(0.55, aSeed.y));
  alpha = smoothstep(0.5, 2.0, away) * (1.0 - smoothstep(4.0, 7.4, away)) * smoothstep(1.4, 3.0, r) * 0.55;
#elif MODE == TAIL
  tau = fract(uTime * mix(0.35, 0.75, aSeed.x) + aSeed.w * 7.0);
  dt = 0.05 + 0.05 * tau;
  float shed = smoothstep(0.30, 0.95, uFall) * (1.0 - smoothstep(0.0, 0.5, uSince));
  r = length(pathAt(tau));
  size = mix(0.016, 0.05, aSeed.y) * (0.5 + 0.5 * uSize);
  color = mix(mix(uTint, blackbody(4.6), smoothstep(0.35, 0.8, uFall)), blackbody(2.3), tau * 0.8);
  alpha = smoothstep(0.0, 0.08, tau) * (1.0 - tau) * smoothstep(1.3, 2.4, r) * shed * 2.3 * uPower;
#elif MODE == BLAST
  tau = uSince;
  float gone;
  r = length(blastAt(aSeed, tau, 1.0, 11.0, gone));
  if (tau <= 0.0 || gone >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vColor = vec3(0.0); vCap = vec3(0.0); return; }
  dt = min(0.055 + 0.05 * gone, tau);
  size = mix(0.010, 0.062, pow(aSeed.y, 4.0)) * (0.5 + 0.5 * uSize);
  color = blackbody(mix(9.5, 2.2, clamp(tau * 0.55 + aSeed.z * 0.25, 0.0, 1.0)));
  color = mix(color, uTint, step(0.90, fract(aSeed.y * 13.0)) * 0.6);
  alpha = (0.35 + 2.6 * pow(fract(aSeed.x * 71.0), 3.0)) * (1.0 + 2.6 * exp(-tau * 2.0)) * (1.0 - smoothstep(0.72, 1.0, gone)) * smoothstep(1.3, 2.4, r) * uPower;
#else
  float age = uTime - aBirth.x;
  tau = age / aBirth.y;
  if (tau <= 0.0 || tau >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vColor = vec3(0.0); vCap = vec3(0.0); return; }
  r = length(aOrigin) * pow(1.0 - tau, 0.72);
  dt = 0.022 + 0.05 * tau;
  size = mix(0.030, 0.075, aSeed.y);
  color = mix(vec3(0.42, 0.93, 1.0), vec3(1.0, 0.78, 0.42), smoothstep(0.15, 0.85, tau + (aSeed.z - 0.5) * 0.3));
  alpha = smoothstep(0.0, 0.04, tau) * smoothstep(0.9, 2.2, r) * 2.4;
#endif

  float vh, vt, lk = 1.0;
#if MODE == STREAM
  lk = mix(0.12, 1.0, smoothstep(0.0, 0.6, tau));
#endif
  vec3 head = lensPointK(pathAt(tau), uCam, lk, vh);
  // A thirtieth of a second of shutter: near motes smear, far ones hold still.
  vec3 tail = lensPointK(pathAt(tau - dt) + uCamVel * 0.034, uCam, lk, vt);
  mat4 vp = projectionMatrix * viewMatrix;
  vec4 ch = vp * vec4(head, 1.0);
  vec4 ct = vp * vec4(tail, 1.0);
  if (ch.w < 0.4 || ct.w < 0.4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vColor = vec3(0.0); vCap = vec3(0.0); return; }

  vec2 hs = ch.xy / ch.w * uRes * 0.5;
  vec2 ts = ct.xy / ct.w * uRes * 0.5;
  vec2 dir = hs - ts;
  float len = length(dir);
  dir = len > 0.01 ? dir / len : vec2(1.0, 0.0);
  float want = size * projectionMatrix[1][1] * uRes.y * 0.5 / ch.w;
  float w = max(want, 1.15);
  alpha *= min(want / w + 0.25, 1.0);
  w = min(w, 9.0);
  len = min(len, uRes.y * 0.22);
  ts = hs - dir * len;

  vec2 p = mix(ts - dir * w, hs + dir * w, position.x) + vec2(-dir.y, dir.x) * position.y * w;
  gl_Position = vec4(p / (uRes * 0.5) * ch.w, ch.z, ch.w);
  vCap = vec3(position.x * (len + 2.0 * w) / w - 1.0, len / w, position.y);
  // keep the shadow black: nothing in front of it may wash it out
  vec3 fwd = -uCam / length(uCam);
  vec3 oh = head - uCam, ot = tail - uCam, om = oh + ot;
  float gh = length(oh / dot(oh, fwd) * length(uCam) + uCam);
  float gt = length(ot / dot(ot, fwd) * length(uCam) + uCam);
  float gm = length(om / dot(om, fwd) * length(uCam) + uCam);
  alpha *= smoothstep(2.45, 3.1, min(min(gh, gt), gm));
  vColor = color * alpha * min(vh, vt) * uGain;
}
