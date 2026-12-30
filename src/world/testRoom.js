// Временная серая комната: проверка управления. В 2б заменится эталонной.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// [x1, y1, z1, x2, y2, z2] в метрах
const BOXES = [
  // пол вокруг бассейна и дно
  [-7,-1.4,-5, 1,0,5], [5,-1.4,-5, 7,0,5], [1,-1.4,-5, 5,0,-3], [1,-1.4,3, 5,0,5], [1,-1.4,-3, 5,-1.2,3],
  // стены и потолок
  [-7.3,0,-5.3, 7.3,4,-5], [-7.3,0,5, 7.3,4,5.3], [-7.3,0,-5, -7,4,5], [7,0,-5, 7.3,4,5], [-7.3,4,-5.3, 7.3,4.3,5.3],
  // низкий тоннель и колонна
  [-5.3,0,-2, -5,1.25,2], [-3,0,-2, -2.7,1.25,2], [-5.3,1.25,-2, -2.7,1.55,2], [-0.8,0,1.5, 0,4,2.3],
  // ступени на площадку
  [-0.2,0,-5, 0.2,0.2,-3.8], [0.2,0,-5, 0.6,0.4,-3.8], [0.6,0,-5, 1,0.6,-3.8], [1,0,-5, 7,0.8,-3.8]
];
// спуск в бассейн
for (let i = 1; i <= 5; i++) BOXES.push([1 + (i - 1) * 0.35, -1.2, -3, 1 + i * 0.35, -0.2 * i, -1]);

export function createTestRoom(scene) {
  const geometry = mergeGeometries(BOXES.map(([a, b, c, d, e, f]) =>
    new THREE.BoxGeometry(d - a, e - b, f - c).translate((a + d) / 2, (b + e) / 2, (c + f) / 2)));
  scene.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x9aa5a6, roughness: 0.8 })));
  scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0x3c4a4c })));
  scene.add(new THREE.HemisphereLight(0xbfe9ee, 0x202a2c, 0.9));
  const lamp = new THREE.PointLight(0xeafcff, 25, 0, 2);
  lamp.position.set(2, 3.5, 0);
  scene.add(lamp);
  return geometry;
}
