import * as THREE from 'three';
import { archWall } from '../geometryKit.js';

// k - инструменты строителя, r - комната. Бассейн: [x1, z1, x2, z2, глубина, ширина ступеней]
export const MODULES = {
  sportPool(k, r) {
    k.pool([3, 4, 9, 10, 1.2], [3, 10, 9, 15, 2.8]);
    k.rail(2.7, 6, 2.7, 13);
    k.panel(6, 9.5, 0.5, 9, 4);
    for (const z of [3, 9, 15]) { k.panel(1.6, z); k.panel(10.4, z); }
  },
  pillarPools(k, r) {
    for (const x of [r.cx - 3, r.cx + 3]) for (const z of [r.cz - 3, r.cz + 3]) {
      k.pool([x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0.6]);
      k.col('white', x, z, 0.55, r.h, -0.6); // колонна стоит на дне
      k.well(x, z, 1.4, 2.2);
    }
  },
  corridor(k, r) { k.globe(r.x1 + 0.17, 2.2, r.z2 - 1.5, Math.PI / 2, 1.6); k.panel(r.cx, r.z1 + 2, 0.4, 0.4, 0.7); },
  corridor111(k, r) {
    k.box('#6e1220', 9.2, 0, 30.4, 10, 0.55, 32.6);
    for (const x of [10.4, 11.6, 12.8]) k.box('#9a7428', x, 0, 30.15, x + 0.9, 2.1, 30.2);
    for (const x of [11, 15]) k.panel(x, r.cz, 0.5, 0.5, 1.2);
  },
  floodedCorridor(k, r) {
    k.pool([r.x1 + 0.15, r.z1 + 1, r.x2 - 0.15, r.z2 - 1, 0.3]);
    for (const z of [30, 36]) k.panel(r.cx, z, 2.6, 0.15, 1.6);
  },
  floodedRoom(k, r) {
    k.pool([r.x1 + 1.3, r.z1 + 1.3, r.x2 - 1.3, r.z2 - 1.3, 0.6, 5]);
    for (const x of [14, 17, 20]) k.box('white', x, 0, r.z2 - 0.55, x + 0.5, r.h, r.z2 - 0.15);
    for (const z of [43, 45, 47]) k.tube([r.x1, r.h - 0.4, z], [r.x2, r.h - 0.4, z], 0.09);
    k.panel(14.5, 45); k.panel(19.5, 45);
  },
  laneHall(k, r) {
    k.pool([-14, 43, 6, 46.5, 1.8]);
    k.box('teal', r.x1 + 0.15, 0, r.z2 - 0.18, r.x2 - 0.15, 0.9, r.z2 - 0.15);
    k.panel(-4, 44.7, 18, 0.45, 2);
    for (let x = -15; x <= 9; x += 6) { k.lamp(x, r.h - 0.2, 44.7, 1.6); k.panel(x, 41.5, 0.4, 0.4, 0.8); }
  },
  archGallery(k, r) {
    k.pool([5.4, 21, 8.85, 37, 1.2]);
    for (let z = 20; z <= 38; z += 3) {
      const x = r.x1 + 0.17, turn = Math.PI / 2;
      if (Math.abs(z - 28) < 2) continue; // здесь проход
      k.glow(new THREE.PlaneGeometry(1, 2).rotateY(turn).translate(x, 2, z), 2.4);
      k.glow(new THREE.CircleGeometry(0.5, 20, 0, Math.PI).rotateY(turn).translate(x, 3, z), 2.4);
      k.lamp(x + 0.3, 2.4, z, 0.9, false);
    }
  },
  mistArch(k, r) {
    k.pool([r.x1 + 2.6, r.z1 + 1.5, r.x2 - 3, r.z2 - 1.5, 2.2]);
    k.add('white', archWall(31, r.x1 + 0.15, r.x2 - 0.15, r.h, r.cx, 9, 2.5, 0.4));
    for (const x of [-9, -5, -1]) { k.well(x, 34, 0.9, 5); k.lamp(x, 3, 33.5, 2, false); }
    k.panel(r.cx, 24, 1, 1, 1.5);
  },
  lockerRoom(k, r) {
    for (let z = r.z1 + 1; z < r.z2 - 1.4; z += 0.55) k.box('#24558c', r.x2 - 0.65, 0.05, z, r.x2 - 0.15, 2, z + 0.5);
    k.box('#7a4a24', 14, 0.4, 17.5, 15.8, 0.5, 18);
    k.panel(r.cx, r.cz, 1.2, 0.3, 1.6);
  },
  showers(k, r) {
    for (let z = r.z1 + 1.5; z < r.z2 - 0.8; z += 1.5) {
      k.box('white', r.x1 + 0.15, 0, z, r.x1 + 1.3, 2, z + 0.08);
      k.tube([r.x1 + 0.2, 2.2, z - 0.7], [r.x1 + 0.6, 2.2, z - 0.7]);
    }
    k.panel(r.cx + 0.6, 24); k.panel(r.cx + 0.6, 28);
  },
  stairsFromWater(k, r) {
    k.pool([r.x1 + 1.3, 41, r.x2 - 1.3, 50, 1.8, 8]);
    for (const x of [23.6, 28.4]) for (const z of [38.5, 52.5]) k.col('white', x, z, 0.45, r.h);
    k.glow(new THREE.PlaneGeometry(8, 1).rotateY(-Math.PI / 2).translate(r.x2 - 0.17, 4, 46), 4);
    for (const z of [42, 46, 50]) k.lamp(r.x2 - 0.5, 4, z, 2.5, false);
    k.panel(r.cx, 39); k.panel(r.cx, 53);
  },
  roundPool(k, r) {
    k.pool([r.cx - 1.5, r.cz - 2.5, r.cx + 1.5, r.cz - 1.5, 1.2], [r.cx - 2.5, r.cz - 1.5, r.cx + 2.5, r.cz + 1.5, 1.2],
      [r.cx - 1.5, r.cz + 1.5, r.cx + 1.5, r.cz + 2.5, 1.2]);
    k.well(r.cx, r.cz, 2, 3.5);
  },
  windowHall(k, r) {
    k.pool([r.x1 + 1, 28, r.x2 - 4, 36, 1.2]);
    k.glow(new THREE.PlaneGeometry(10, 1.4).rotateY(Math.PI / 2).translate(r.x1 + 0.17, 3.9, 27), 6);
    for (const z of [23, 27, 31]) k.lamp(r.x1 + 0.6, 3.9, z, 5, false);
  },
  lockerPool(k, r) {
    k.pool([11, 35, 15, 38, 1.2], [15, 35, 16.5, 36.5, 1.2]);
    k.box('#7a4a24', r.x2 - 0.6, 0.4, 37, r.x2 - 0.2, 0.5, 39.5);
    k.glow(new THREE.CircleGeometry(0.35, 24).rotateY(-Math.PI / 2).translate(r.x2 - 0.17, 2.6, 35), 1);
    k.panel(r.cx, 34.2); k.panel(r.cx, 39);
  }
};
