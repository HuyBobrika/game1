import { POOL } from '../../config.js';
export const causticGLSL = `
uniform float uTime; varying vec3 vWorld;
float caustic(vec2 p) {
  p *= 3.5;
  float a = 1.0 - abs(sin(p.x + sin(p.y * 1.3 + uTime)));
  float b = 1.0 - abs(sin(p.y * 1.2 - sin(p.x * 0.8 - uTime * 0.9)));
  return pow(a, 4.0) + pow(b, 4.0);
}
vec3 causticLight(vec3 albedo) {
  vec2 away = max(vec2(0.0), abs(vWorld.xz - vec2(1.5, -3.5)) - vec2(2.02, 5.52));
  float under = step(length(away), 0.001) * step(vWorld.y, float(${POOL.level}));
  float above = smoothstep(0.3, 1.5, vWorld.y) * (1.0 - smoothstep(0.0, 3.0, length(away)));
  return albedo * caustic(vWorld.xz + vWorld.y * 0.6) * (under * 0.22 + above * 0.035);
}
`;
