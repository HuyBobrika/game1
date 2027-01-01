export const waterShader = {
  name: 'Water',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    tRefr: { value: null }, tDepth: { value: null }, tRipple: { value: null },
    rippleBox: { value: null }, time: { value: 0 }, near: { value: 0.05 }, far: { value: 100 }
  },
  vertexShader: `
uniform mat4 textureMatrix;
varying vec4 vMirror, vClip; varying vec3 vPos;
void main() {
  vMirror = textureMatrix * vec4(position, 1.0);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPos = world.xyz;
  gl_Position = vClip = projectionMatrix * viewMatrix * world;
}`,
  fragmentShader: `
#include <packing>
uniform sampler2D tDiffuse, tRefr, tDepth, tRipple;
uniform float time, near, far;
uniform vec4 rippleBox;
varying vec4 vMirror, vClip; varying vec3 vPos;
float waves(vec2 p) {
  return sin(p.x * 3.1 + time * 1.3) * 0.004 + sin(p.y * 2.3 - time * 1.1 + p.x) * 0.005
    + sin((p.x * 0.7 + p.y) * 7.0 + time * 2.0) * 0.0012;
}
float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
void main() {
  vec2 e = vec2(0.03, 0.0), px = vec2(1.0 / 96.0, 1.0 / 256.0);
  float h = waves(vPos.xz);
  vec2 g = vec2(waves(vPos.xz + e.xy) - h, waves(vPos.xz + e.yx) - h) / e.x;
  vec2 vPool = vec2((vPos.x - rippleBox.x) / rippleBox.z, (rippleBox.y - vPos.z) / rippleBox.w);
  float inside = step(abs(vPool.x - 0.5), 0.5) * step(abs(vPool.y - 0.5), 0.5);
  g += 6.0 * inside * vec2(
    texture2D(tRipple, vPool + vec2(px.x, 0.0)).r - texture2D(tRipple, vPool - vec2(px.x, 0.0)).r,
    texture2D(tRipple, vPool - vec2(0.0, px.y)).r - texture2D(tRipple, vPool + vec2(0.0, px.y)).r);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec2 screen = vClip.xy / vClip.w * 0.5 + 0.5, offset = n.xz * 0.05;
  float here = -perspectiveDepthToViewZ(gl_FragCoord.z, near, far);
  if (dist(screen + offset) < here) offset = vec2(0.0);
  vec3 behind = texture2D(tRefr, screen + offset).rgb;
  if (!gl_FrontFacing) { gl_FragColor = vec4(behind * vec3(0.7, 0.95, 0.9), 1.0); return; }
  float thick = max(dist(screen + offset) - here, 0.0);
  vec3 body = mix(vec3(0.004, 0.028, 0.022), behind, exp(-thick * vec3(0.7, 0.32, 0.38)));
  vec4 m = vMirror; m.xy += n.xz * 0.12 * m.w;
  float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(normalize(cameraPosition - vPos), n), 0.0), 5.0);
  gl_FragColor = vec4(mix(body, texture2DProj(tDiffuse, m).rgb, min(fresnel * 1.4, 1.0)), 1.0);
}`
};
