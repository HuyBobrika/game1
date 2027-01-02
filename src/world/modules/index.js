import * as THREE from 'three';
import { archWall } from '../geometryKit.js';
const { PlaneGeometry: Plane, CircleGeometry: Circle, TorusGeometry: Torus, SphereGeometry: Ball } = THREE;
const SIDE = Math.PI / 2;
const window1 = (k, r, y, h, s = 5) => k.glow(new Plane(r.d - 3, h).rotateY(SIDE).translate(r.x1 + 0.17, y, r.cz), s);
const quarters = (r, f) => { for (const x of [-1, 1]) for (const z of [-1, 1]) f(r.cx + x * r.w / 4, r.cz + z * r.d / 4); };
const stairs = (k, key, x, y, z, dx, dz, n = 8) => { for (let i = 0; i < n; i++) k.box(key, x + dx * i - 0.6, y + i * 0.22, z + dz * i - 0.2, x + dx * i + 0.6, y + i * 0.22 + 0.22, z + dz * i + 0.2); };
// шкафчики и кабинки вдоль стены, середину (дверь) оставляют свободной
const along = (r, step, f) => { for (let z = r.z1 + 0.6; z < r.z2 - 1; z += step) if (Math.abs(z + step / 2 - r.cz) > 1.8) f(z); };

export const MODULES = {
  sportPool(k, r) { k.pool(2.2, 1.2); k.lights(2, 3); k.rail(r.x1 + 1.9, r.z1 + 2.5, r.x1 + 1.9, r.cz - 1.5); },
  pillarPools(k, r) { quarters(r, (x, z) => { k.rect(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 0.6); k.col(r.tile, x, z, 0.45, r.h, -0.6); k.well(x, z, 1.1, 2); }); },
  corridor(k, r) { k.lights(1, 2, 0.4, 0.4, 0.8); k.glow(new Circle(0.18, 16).translate(r.x1 + 1, 2.2, r.z1 + 0.17)); },
  floodedCorridor(k, r) { k.pool(1, 0.3); k.lights(1, 3, 2, 0.15); },
  floodedRoom(k, r) { k.pool(1.3, 0.6); k.lights(2, 1); for (const z of [-2, 0, 2]) k.tube([r.x1, r.h - 0.4, r.cz + z], [r.x2, r.h - 0.4, r.cz + z], 0.09); },
  laneHall(k, r) { k.pool(2, 1.8, r.w / 2 - 1.6); k.lights(1, 1, 0.45, r.d - 4, 3); k.lights(2, 3, 0.4, 0.4, 0.8); },
  archGallery(k, r) {
    k.pool(2.5, 1.2, 2.6);
    along(r, 3, z => { k.glow(new Plane(1, 1.8).rotateY(SIDE).translate(r.x1 + 0.17, 1.8, z + 1.5), 2.4); k.glow(new Circle(0.5, 16, 0, Math.PI).rotateY(SIDE).translate(r.x1 + 0.17, 2.7, z + 1.5), 2.4); k.lamp(r.x1 + 0.5, 2.2, z + 1.5, 0.9, false); });
  },
  mistArch(k, r) {
    const w = Math.min(r.w - 2, 2 * (r.h - 0.8));
    k.pool(2, 2.2, (r.w - w) / 2 + 1.3);
    k.add('white', archWall(r.cz + 2, r.x1 + 0.15, r.x2 - 0.15, r.h, r.cx, w, Math.max(0.2, r.h - 0.5 - w / 2), 0.4));
    k.well(r.cx, r.z2 - 2, 1.2, 6); k.lights(1, 1, 1, 1, 1.2);
  },
  lockerRoom(k, r) { along(r, 0.55, z => k.box('#24558c', r.x2 - 0.65, 0.05, z, r.x2 - 0.15, 2, z + 0.5)); k.box('#7a4a24', r.cx - 1, 0.4, r.cz + 1.6, r.cx + 1, 0.5, r.cz + 2.1); k.lights(1, 2); },
  showers(k, r) { along(r, 1.5, z => { k.box(r.tile, r.x1 + 0.15, 0, z, r.x1 + 1.3, 2, z + 0.08); k.tube([r.x1 + 0.2, 2.2, z + 0.7], [r.x1 + 0.6, 2.2, z + 0.7]); }); k.lights(1, 2); },
  stairsFromWater(k, r) { k.pool(2, 1.8, 1.4, 12); quarters(r, (x, z) => k.col(r.tile, x < r.cx ? r.x1 + 0.7 : r.x2 - 0.7, z, 0.4, r.h)); window1(k, r, r.h - 1.2, 1, 4); k.lights(1, 2); },
  roundPool(k, r) {
    const u = Math.min(r.w, r.d) / 10;
    k.pools([r.cx - 1.5 * u, r.cz - 2.5 * u, r.cx + 1.5 * u, r.cz - 1.5 * u, 1.2], [r.cx - 2.5 * u, r.cz - 1.5 * u, r.cx + 2.5 * u, r.cz + 1.5 * u, 1.2], [r.cx - 1.5 * u, r.cz + 1.5 * u, r.cx + 1.5 * u, r.cz + 2.5 * u, 1.2]);
    k.well(r.cx, r.cz, 2 * u, 3.5);
  },
  windowHall(k, r) { k.pool(2, 1.2, 2); window1(k, r, r.h - 1.1, 1.3, 6); for (const z of [-3, 0, 3]) k.lamp(r.x1 + 0.6, r.h - 1.1, r.cz + z, 3, false); },
  lockerPool(k, r) { k.pools([r.x1 + 2, r.z1 + 2, r.cx + 1, r.z2 - 2, 1.2], [r.cx + 1, r.z1 + 2, r.x2 - 2, r.cz, 1.2]); k.glow(new Circle(0.35, 24).rotateY(-SIDE).translate(r.x2 - 0.17, 2.6, r.cz - 2), 1); k.lights(2, 2); },
  railedAtrium(k, r) {
    quarters(r, (x, z) => { k.rect(x - 1.4, z - 1.4, x + 1.4, z + 1.4, 1); k.rail(x - 1.7, z - 1.7, x + 1.7, z - 1.7); });
    for (const x of [r.x1 + 0.15, r.x2 - 1.4]) { k.box(r.tile, x, 4, r.z1 + 0.15, x + 1.25, 4.2, r.z2 - 0.15); k.rail(x + 0.6, r.z1, x + 0.6, r.z2, 4.2); }
    k.lights(2, 2, 1, 1, 3);
  },
  skylightHangar(k, r) { quarters(r, (x, z) => { k.rect(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 1.2); k.glow(new Plane(3, 1.8).rotateX(SIDE).translate(x, r.h - 0.01, z), 1.5, 0x6fa8ff); k.lamp(x, r.h - 0.3, z, 4); }); },
  shallowHall(k, r) { k.pool(0.8, 0.12); k.glow(new Circle(1, 32).translate(r.x1 + 2.5, 2, r.z1 + 0.17), 0.8, 0x1a6fb0); for (const x of [-2.5, 2.5]) k.rail(r.cx + x, r.cz - 2, r.cx + x, r.cz + 2); k.lights(2, 2); },
  balconyChannel(k, r) { k.pool(1.2, 2.4, r.w / 2 - 1.3); for (const z of [-4, 4]) { k.globe(r.x1 + 0.17, 0.5, r.cz + z, SIDE, 0.8); k.globe(r.x2 - 0.17, 0.5, r.cz + z, -SIDE, 0.8); } k.rail(r.cx + 1.5, r.z1 + 1.5, r.cx + 1.5, r.z2 - 1.5); },
  columnForest(k, r) { k.pool(1.5, 2.2); for (const x of [-0.28, 0.28]) for (const z of [-0.3, -0.1, 0.1, 0.3]) k.col(r.tile, r.cx + x * r.w, r.cz + z * r.d, 0.35, r.h, -2.2); k.well(r.cx, r.cz, 0.35, 2.5); },
  tunnel(k, r) { k.pool(1, 0.35); for (let z = r.z1 + 2; z < r.z2 - 1; z += 2.5) { k.glow(new Torus(1.9, 0.07, 6, 32, Math.PI).translate(r.cx, 0.6, z), 1.6); k.lamp(r.cx, 2.4, z, 0.35); } },
  divePassage(k, r) { k.pool(1.8, 2.8, 1.8); k.box(r.tile, r.x1 + 1.8, -0.55, r.cz - 0.4, r.x2 - 1.8, r.h, r.cz + 0.4); k.lights(2, 2); },
  dotHall(k, r) {
    k.pool(2, 0.5);
    for (let y = 1; y < r.h - 1; y += 0.8) for (let t = 0.8; t < r.d - 0.5; t += 0.8) for (const [x, turn] of [[r.x1 + 0.17, SIDE], [r.x2 - 0.17, -SIDE]]) if (Math.abs(r.z1 + t - r.cz) > 1.5 || y > 3) k.glow(new Plane(0.14, 0.14).rotateY(turn).translate(x, y, r.z1 + t), 5, 0xffb52e);
    for (const z of [-3, 3]) { k.add('#d8a410', new Ball(1, 20, 14).translate(r.x1 + 2.5, 0.5, r.cz + z).toNonIndexed()); k.add('#d8a410', new Ball(0.55, 16, 12).translate(r.x1 + 2.9, 1.8, r.cz + z).toNonIndexed()); }
    k.lights(2, 2, 0.5, 0.5, 0.8);
  },
  crouchTunnel(k) { k.lights(1, 1); },
  serviceRoom(k, r) { for (const y of [0.4, 0.8]) k.tube([r.x1 + 0.3, r.h - y, r.z1], [r.x1 + 0.3, r.h - y, r.z2], 0.12); k.box('#55605c', r.x2 - 0.9, 0, r.z2 - 0.9, r.x2 - 0.15, 1.1, r.z2 - 0.15); k.lights(1, 1); },
  atrium(k, r) {
    k.pool(2.5, 1.2);
    quarters(r, (x, z) => k.col(r.tile, x, z, 0.5, r.h, -1.2));
    for (let y = 3.6; y < r.h - 2; y += 3.4) for (const x of [r.x1 + 0.15, r.x2 - 1.4]) { k.box(r.tile, x, y, r.z1 + 0.15, x + 1.25, y + 0.2, r.z2 - 0.15); k.rail(x + 0.6, r.z1, x + 0.6, r.z2, y + 0.2); }
    stairs(k, r.tile, r.cx - 3, 3.6, r.cz, 0.4, 0, 16); k.lights(2, 2, 1.2, 1.2, 4);
  },
  impossibleStairs(k, r) {
    stairs(k, r.tile, r.x1 + 1, 2.8, r.z1 + 1, 0.4, 0, 14); stairs(k, r.tile, r.x2 - 1, 3.4, r.z1 + 2, 0, 0.4, 14);
    stairs(k, r.tile, r.cx + 3, 4.6, r.z2 - 1, -0.4, 0, 14); stairs(k, r.tile, r.x1 + 1, 5.4, r.z2 - 2, 0, -0.4, 12);
    for (const [x, y] of [[-3, 3], [2, 5.5], [0, 2.9]]) { k.box('#050706', r.cx + x, y, r.z1 + 0.15, r.cx + x + 1, y + 1.8, r.z1 + 0.2); k.glow(new Plane(0.9, 1.1).translate(r.cx - x + 1, y + 1, r.z1 + 0.17)); }
    k.lights(2, 2, 0.8, 0.8, 2.5);
  },
  stairwell(k, r) { stairs(k, r.tile, r.x1 + 0.8, 2.6, r.z1 + 1, 0, 0.35, Math.floor(r.d * 2)); k.lights(1, 2); },
  ramp(k, r) { k.pool(1.8, 1.2, 1.6, 12); k.lights(1, 3); },
  slideHall(k, r) {
    k.pool(2.4, 1.2);
    ['#c8401c', '#d9b019', '#2f9d35'].forEach((c, i) => k.add(c, new Torus(2.4, 0.5, 10, 24, Math.PI / 2).rotateY(SIDE).translate(r.cx + (i - 1) * 1.6, 0.5, r.z2 - 2.8).toNonIndexed()));
    for (const z of [-3, 3]) { k.glow(new Circle(0.8, 24).scale(0.7, 1.5, 1).rotateY(SIDE).translate(r.x1 + 0.17, 3, r.cz + z)); k.lamp(r.x1 + 0.6, 3, r.cz + z, 2, false); }
    k.lights(2, 3);
  },
  elevator(k, r) {
    const x = r.cx, z = r.cz;
    k.box('#8d938c', x - 1.1, 0, z - 1.1, x - 1, 2.6, z + 1.1); k.box('#8d938c', x + 1, 0, z - 1.1, x + 1.1, 2.6, z + 1.1);
    k.box('#8d938c', x - 1, 0, z + 1, x + 1, 2.6, z + 1.1); k.box('#8d938c', x - 1.1, 2.6, z - 1.1, x + 1.1, 2.7, z + 1.1);
    k.glow(new Plane(0.8, 0.8).rotateX(SIDE).translate(x, 2.59, z)); k.lamp(x, 2.4, z, 1.2); k.lights(2, 2, 0.4, 0.4, 0.5);
  }
};
