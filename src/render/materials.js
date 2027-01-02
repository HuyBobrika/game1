import * as THREE from 'three';
import { tileTextures } from './textures.js';
import { causticGLSL } from './shaders/caustics.js';
export const clock = { value: 0 };

export const PRESETS = {
  white: { color: [214, 214, 196] },
  wet: { color: [200, 201, 184], gloss: 0.07 },
  teal: { color: [20, 112, 98], grout: [24, 66, 58], vary: 0.8 },
  big: { tile: [0.3, 0.3], cols: 4, rows: 4, color: [196, 198, 188] },
  hog: { tile: [0.12, 0.06], cols: 4, rows: 8, brick: true, color: [222, 222, 208] },
  blue: { color: [110, 170, 198], vary: 0.2 },
  dark: { color: [48, 56, 58], vary: 0.25 },
  yellow: { color: [204, 192, 124] },
  cream: { color: [224, 208, 164] }
};

// запечённый свет хранится в атрибуте вершин baked
const addBaked = shader => {
  shader.uniforms.uTime = clock;
  shader.vertexShader = 'attribute vec4 baked;\nvarying vec4 vBaked;\nvarying vec3 vWorld;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBaked = baked;\nvWorld = position;');
  shader.fragmentShader = 'varying vec4 vBaked;\n' + causticGLSL +
    shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vBaked.rgb + causticLight(diffuseColor.rgb) * vBaked.a;');
};

const cache = {};
export function material(key) {
  if (key === 'metal') return new THREE.MeshStandardMaterial({ color: 0xbfc4bd, metalness: 1, roughness: 0.25 });
  let m;
  if (key[0] === '#') m = new THREE.MeshStandardMaterial({ color: key, roughness: 0.4 });
  else {
    const [map, normalMap, roughnessMap] = cache[key] ||= tileTextures(PRESETS[key]);
    m = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1 });
  }
  m.onBeforeCompile = addBaked;
  return m;
}
