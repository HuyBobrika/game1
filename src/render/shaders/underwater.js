import { Uniform } from 'three';
import { Effect } from 'postprocessing';

export class UnderwaterEffect extends Effect {
  constructor() {
    super('UnderwaterEffect', `
uniform float amount;
void mainUv(inout vec2 uv) { uv += amount * 0.004 * vec2(sin(uv.y * 18.0 + time * 2.0), cos(uv.x * 15.0 + time * 1.7)); }
void mainImage(const in vec4 c, const in vec2 uv, out vec4 o) { o = vec4(c.rgb * mix(vec3(1.0), vec3(0.45, 0.85, 0.8), amount), c.a); }`,
      { uniforms: new Map([['amount', new Uniform(0)]]) });
  }
}
