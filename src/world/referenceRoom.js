import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { box, column, archWall } from './geometryKit.js';
import { createCollider } from './collision.js';
import { tileMaterial } from '../render/materials.js';
import { bake } from '../render/lighting.js';

const H = 4.2;

export function createReferenceRoom(renderer, scene) {
  const parts = {
    wet: [ // пол вокруг бассейна и проход за аркой
      box(-6, -3.1, -12, -0.5, 0, 6), box(3.5, -3.1, -12, 6, 0, 6), box(-0.5, -3.1, 2, 3.5, 0, 6),
      box(-0.5, -3.1, -12, 3.5, 0, -9), box(-4, -0.3, -17, 4, 0, -12)],
    white: [
      box(-0.5, -3.1, -4, 3.5, -1.2, 2), box(-0.5, -3.1, -9, 3.5, -2.9, -4), // мелкая и глубокая части
      box(-6.3, 0, -12, -6, H, 6), box(6, 0, -12, 6.3, H, 6), box(-6.3, 0, 6, 6.3, H, 6.3), box(-6.3, H, -17.3, 6.3, H + 0.3, 6.3),
      archWall(-12.4, -6.3, 6.3, H, 0, 5, 1.2, 0.4),
      box(-4.3, 0, -17, -4, H, -12.4), box(4, 0, -17, 4.3, H, -12.4), box(-4.3, 0, -17.3, 4.3, H, -17),
      column(3.4, -10.4, 0.7, H), column(-3, -8, 0.45, H),
      box(4.3, 0, -3, 4.5, 1.25, 1), box(4.3, 1.25, -3, 6, 1.5, 1) // низкий тоннель
    ],
    teal: [box(5.97, 0, -12, 6, 0.9, -3), box(5.97, 0, 1, 6, 0.9, 6)]
  };
  for (const z of [-10, -7.5, -5, -2.5, 0, 2.5]) {
    parts.white.push(box(-6, 0, z - 0.25, -5.5, H, z + 0.25));
    parts.teal.push(box(-6, 0, z + 0.45, -5.97, 1, z + 2.05));
  }
  for (let i = 1; i <= 5; i++) parts.wet.push(box(-0.5, -1.2, 2 - i * 0.35, 1.5, -0.2 * i, 2 - (i - 1) * 0.35));

  const tube = (len, x, y, z, rx = 0) => new THREE.CylinderGeometry(0.028, 0.028, len, 12).rotateX(rx).translate(x, y, z).toNonIndexed();
  const rails = [tube(5, -0.65, 0.95, -4.5, Math.PI / 2)];
  for (let z = -7; z <= -2; z += 1.25) rails.push(tube(0.95, -0.65, 0.475, z));

  const lamps = [], add = (x, y, z, color, power, down = true) =>
    lamps.push({ pos: new THREE.Vector3(x, y, z), color: new THREE.Color(color), power: power * 0.65, down }); // 0.65 - общая яркость
  const glow = (geometry, color, k) => scene.add(new THREE.Mesh(geometry,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })));
  const panel = (x, z, w, d, color, k) => glow(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(x, H - 0.005, z), color, k);
  const warm = 0xfff1c4, cold = 0xd6f4ff;

  panel(1.5, -3.5, 0.5, 9, warm, 5);
  for (let z = -7.25; z < 1; z += 1.5) add(1.5, H - 0.15, z, warm, 1.7);
  for (const [x, z] of [[-3.2, -6], [-3.2, -2], [-3.2, 2], [4.8, -8], [4.8, -3], [4.8, 3]]) {
    panel(x, z, 0.45, 0.45, warm, 5); add(x, H - 0.15, z, warm, 1.3);
  }
  panel(-3.2, -10, 0.45, 0.45, 0x55584c, 0.2); // перегоревшая лампа: тёмный угол
  panel(0, -14.8, 1.4, 1.4, cold, 7); add(0, H - 0.2, -14.8, cold, 7);
  add(0, 2.5, -13.2, cold, 2, false);
  for (const z of [-7, -4, -1]) {
    glow(new THREE.CircleGeometry(0.16, 24).rotateY(-Math.PI / 2).translate(3.49, -0.55, z), warm, 4);
    add(3.3, -0.55, z, warm, 0.35, false);
  }

  const collider = createCollider(mergeGeometries([...Object.values(parts).flat(), ...rails].map(g => g.clone())));
  const tessellate = new TessellateModifier(0.55, 14), ambient = new THREE.Color(0.036, 0.038, 0.025);
  const materials = [];
  const addMesh = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh); materials.push(material);
  };
  for (const [name, list] of Object.entries(parts)) {
    const geometry = tessellate.modify(mergeGeometries(list));
    bake(geometry, collider.bvh, lamps, ambient);
    addMesh(geometry, tileMaterial(name));
  }
  addMesh(mergeGeometries(rails), new THREE.MeshStandardMaterial({ color: 0xbfc4bd, metalness: 1, roughness: 0.25 }));

  scene.background = new THREE.Color(0x14160e);
  scene.fog = new THREE.FogExp2(0x2b2e20, 0.022);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.02, 0.1, 60, { position: new THREE.Vector3(0.5, 1.6, -3) }).texture;
  pmrem.dispose();
  for (const m of materials) { m.envMap = env; m.envMapIntensity = 0.45; m.needsUpdate = true; }
  return collider;
}
