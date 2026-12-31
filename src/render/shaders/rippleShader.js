import { Vector2, Vector3 } from 'three';
// r = высота волны, g = скорость
export const rippleShader = {
  uniforms: { tPrev: { value: null }, drop: { value: new Vector3() }, size: { value: new Vector2(4, 4) } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
uniform sampler2D tPrev; uniform vec3 drop; uniform vec2 size; varying vec2 vUv;
void main() {
  vec2 px = vec2(1.0 / 96.0, 1.0 / 256.0);
  vec2 d = texture2D(tPrev, vUv).rg;
  float avg = 0.25 * (texture2D(tPrev, vUv + vec2(px.x, 0.0)).r + texture2D(tPrev, vUv - vec2(px.x, 0.0)).r
    + texture2D(tPrev, vUv + vec2(0.0, px.y)).r + texture2D(tPrev, vUv - vec2(0.0, px.y)).r);
  d.g = (d.g + (avg - d.r) * 1.6) * 0.985;
  d.r = (d.r + d.g) * 0.996;
  d.r += drop.z * max(0.0, 1.0 - length((vUv - drop.xy) * size) / 0.3);
  gl_FragColor = vec4(d, 0.0, 1.0);
}`
};
