import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { box, column, worldUV } from './geometryKit.js';
import { createCollider } from './collision.js';
import { shared, validate } from './validator.js';
import { MODULES } from './modules/index.js';
import { ROOMS, EDGES } from './data/floor1.js';
import { material } from '../render/materials.js';
import { bake } from '../render/lighting.js';
import { POOLS } from '../config.js';

const T = 0.15, DOOR = 2.4, UP = new THREE.Vector3(0, 1, 0);

// у коробки без индексов по 6 вершин на грань: +x, -x, +y, -y, +z, -z
function trim(g, drop) {
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const size = 6 * a.itemSize;
    const data = [0, 1, 2, 3, 4, 5].filter(f => !drop.includes(f)).flatMap(f => [...a.array.slice(f * size, (f + 1) * size)]);
    out.setAttribute(name, new THREE.Float32BufferAttribute(data, a.itemSize));
  }
  return out;
}

function build(r) {
  const k = {
    add: (key, g) => (r.parts[key] ||= []).push(g),
    box: (key, ...a) => k.add(key, box(...a)),
    col: (key, x, z, radius, h, base = 0) => k.add(key, column(x, z, radius, h - base).translate(0, base, 0)),
    pool: (...rects) => r.pools.push(rects),
    lamp: (x, y, z, power, down = true) => r.lamps.push({ pos: new THREE.Vector3(x, y, z), color: r.color, power: power * 0.65, down }),
    glow: (g, s = 4) => r.group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: r.color.clone().multiplyScalar(s) }))),
    panel(x, z, w = 0.5, d = 0.5, power = 1.4) {
      k.glow(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(x, r.h - 0.006, z));
      k.lamp(x, r.h - 0.15, z, power);
    },
    well(x, z, radius, power) {
      k.glow(new THREE.CircleGeometry(radius, 32).rotateX(Math.PI / 2).translate(x, r.h - 0.008, z), 3);
      k.lamp(x, r.h - 0.2, z, power);
    },
    globe(x, y, z, turn, power) {
      k.glow(new THREE.CircleGeometry(0.18, 20).rotateY(turn).translate(x, y, z));
      k.lamp(x + Math.sin(turn) * 0.3, y, z + Math.cos(turn) * 0.3, power, false);
    },
    tube(a, b, radius = 0.028) {
      const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from), length = dir.length();
      const g = new THREE.CylinderGeometry(radius, radius, length, 8);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
      g.translate(...from.addScaledVector(dir, 0.5).toArray());
      k.add('metal', g.toNonIndexed());
    },
    rail(x1, z1, x2, z2) {
      k.tube([x1, 0.95, z1], [x2, 0.95, z2]);
      const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.3);
      for (let i = 0; i <= n; i++) {
        const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
        k.tube([x, 0, z], [x, 0.95, z]);
      }
    }
  };
  MODULES[r.type](k, r);

  // пол с вырезами под бассейны
  const rects = r.pools.flat().length ? r.pools.flatMap(p => p) : [];
  const cuts = (lo, hi, i) => [...new Set([lo, hi, ...rects.flatMap(p => [p[i], p[i + 2]])])].sort((a, b) => a - b);
  const xs = cuts(r.x1, r.x2, 0), zs = cuts(r.z1, r.z2, 1);
  const floorTile = r.tile === 'white' || r.tile === 'teal' ? 'wet' : r.tile;
  // только видимые поверхности: пол или дно каждой клетки и стенки к соседней клетке другой глубины
  const level = (x, z) => { const p = rects.find(p => x > p[0] && x < p[2] && z > p[1] && z < p[3]); return p ? -p[4] : 0; };
  const plane = (key, g) => k.add(key, worldUV(g.toNonIndexed()));
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
    const w = xs[i] - xs[i - 1], d = zs[j] - zs[j - 1], x = xs[i - 1] + w / 2, z = zs[j - 1] + d / 2, y = level(x, z);
    plane(y ? r.tile : floorTile, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z));
    if (i < xs.length - 1) {
      const other = level((xs[i] + xs[i + 1]) / 2, z);
      if (other !== y) plane(r.tile, new THREE.PlaneGeometry(d, Math.abs(y - other))
        .rotateY(y < other ? -Math.PI / 2 : Math.PI / 2).translate(xs[i], (y + other) / 2, z));
    }
    if (j < zs.length - 1) {
      const other = level(x, (zs[j] + zs[j + 1]) / 2);
      if (other !== y) plane(r.tile, new THREE.PlaneGeometry(w, Math.abs(y - other))
        .rotateY(y < other ? Math.PI : 0).translate(x, (y + other) / 2, zs[j]));
    }
  }
  // ступени, чтобы из каждого бассейна можно было выбраться
  for (const [[x1, z1, x2, , depth, width = 1.6]] of r.pools) {
    const w = Math.min(width, x2 - x1), cx = (x1 + x2) / 2;
    for (let i = 1; i * 0.2 < depth - 0.1; i++) k.box(r.tile, cx - w / 2, -depth, z1 + (i - 1) * 0.27, cx + w / 2, -0.2 * i, z1 + i * 0.27);
  }
  k.add(r.tile, worldUV(new THREE.PlaneGeometry(r.x2 - r.x1, r.z2 - r.z1).rotateX(Math.PI / 2).translate(r.cx, r.h, r.cz).toNonIndexed()));

  // стены с дверями
  for (const side of ['x1', 'x2', 'z1', 'z2']) {
    const alongZ = side[0] === 'x';
    const from = alongZ ? r.z1 : r.x1 + T, to = alongZ ? r.z2 : r.x2 - T;
    const inner = side[1] === '1' ? r[side] : r[side] - T;
    const piece = (a, b, y1) => {
      if (b - a < 0.01) return;
      // наружную грань, верх и низ стены игрок не видит
      const outer = { x1: 1, x2: 0, z1: 5, z2: 4 }[side];
      const g = alongZ ? box(inner, y1, a, inner + T, r.h, b) : box(a, y1, inner, b, r.h, inner + T);
      k.add(r.tile, trim(g, y1 ? [outer, 2] : [outer, 2, 3]));
    };
    let at = from;
    for (const d of r.doors.filter(d => d.side === side).sort((a, b) => a.c - b.c)) {
      piece(at, d.c - d.w / 2, 0);
      piece(d.c - d.w / 2, d.c + d.w / 2, DOOR);
      at = d.c + d.w / 2;
    }
    piece(at, to, 0);
  }
}

export async function buildWorld(renderer, scene, progress) {
  const rooms = ROOMS.map(([id, type, x1, z1, x2, z2, h, tile, light, tone]) => ({
    id, type, x1, z1, x2, z2, h, tile, tone: new THREE.Color(tone), color: new THREE.Color(light),
    cx: (x1 + x2) / 2, cz: (z1 + z2) / 2, parts: {}, lamps: [], pools: [], doors: [], next: [], group: new THREE.Group()
  }));
  const byId = id => rooms.find(r => r.id === id);
  const links = EDGES.split(' ').flatMap(chain => chain.split('-').slice(1).map((id, i) => [byId(chain.split('-')[i]), byId(id)]));
  for (const [a, b] of links) { a.next.push(b); b.next.push(a); }
  validate(rooms, links);
  for (const [a, b] of links) {
    const d = shared(a, b);
    if (d) for (const r of [a, b]) r.doors.push({ ...d, side: d.axis + (r[d.axis + '1'] === d.at ? '1' : '2') });
  }
  for (const r of rooms) {
    build(r);
    scene.add(r.group);
    const d = r.doors[0];
    r.spawn = d.axis === 'x' ? [d.at + (r.cx > d.at ? 0.8 : -0.8), 0.05, d.c] : [d.c, 0.05, d.at + (r.cz > d.at ? 0.8 : -0.8)];
  }
  const collider = createCollider(mergeGeometries(rooms.flatMap(r => Object.values(r.parts).flat()).map(g => g.clone())));

  const tessellate = new TessellateModifier(0.7, 14);
  let done = 0;
  for (const r of rooms) {
    progress(++done, rooms.length);
    await new Promise(next => setTimeout(next));
    r.materials = [];
    for (const [key, list] of Object.entries(r.parts)) {
      let geometry = mergeGeometries(list);
      if (key !== 'metal') {
        geometry = tessellate.modify(geometry);
        bake(geometry, collider.bvh, r.lamps, r.color.clone().multiplyScalar(0.035));
      }
      const mesh = new THREE.Mesh(geometry, material(key));
      mesh.castShadow = mesh.receiveShadow = true;
      r.group.add(mesh); r.materials.push(mesh.material);
    }
    for (const rects of r.pools) {
      const box = [Math.min(...rects.map(p => p[0])), Math.min(...rects.map(p => p[1])), Math.max(...rects.map(p => p[2])), Math.max(...rects.map(p => p[3]))];
      POOLS.push({ rects, box, group: r.group });
    }
  }

  scene.background = new THREE.Color(0x14160e);
  scene.fog = new THREE.FogExp2(rooms[0].tone.getHex(), 0.022);
  const pmrem = new THREE.PMREMGenerator(renderer);
  for (const r of rooms) {
    for (const other of rooms) other.group.visible = other === r;
    const env = pmrem.fromScene(scene, 0.02, 0.1, 50, { size: 128, position: new THREE.Vector3(r.cx, 1.6, r.cz) }).texture;
    for (const m of r.materials) { m.envMap = env; m.envMapIntensity = 0.45; m.needsUpdate = true; }
  }
  pmrem.dispose();

  let current = null;
  const world = {
    rooms, collider, tone: rooms[0].tone.clone(),
    update(p, dt) {
      const r = rooms.find(r => p.x >= r.x1 && p.x <= r.x2 && p.z >= r.z1 && p.z <= r.z2) || current || rooms[0];
      if (r !== current) { // рисуем только эту комнату и соседей через одну дверь-две
        current = r;
        const near = new Set([r, ...r.next, ...r.next.flatMap(n => n.next)]);
        for (const other of rooms) other.group.visible = near.has(other);
      }
      world.tone.lerp(r.tone, 1 - Math.exp(-2 * dt));
    }
  };
  return world;
}
