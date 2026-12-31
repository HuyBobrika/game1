export const causticGLSL = `
uniform float uTime; varying vec3 vWorld;
float caustic(vec2 p) {
  p *= 3.5;
  float a = 1.0 - abs(sin(p.x + sin(p.y * 1.3 + uTime)));
  float b = 1.0 - abs(sin(p.y * 1.2 - sin(p.x * 0.8 - uTime * 0.9)));
  return pow(a, 4.0) + pow(b, 4.0);
}
vec3 causticLight(vec3 albedo) {
  return albedo * caustic(vWorld.xz + vWorld.y * 0.6) * step(vWorld.y, -0.16) * 0.2;
}
`;
