import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { box, column, worldUV } from './geometryKit.js';
import { createCollider } from './collision.js';
import { validate } from './validator.js';
import { MODULES } from './modules/index.js';
import { ROOMS, LINKS } from './data/rooms.js';
import { material } from '../render/materials.js';
import { bake } from '../render/lighting.js';
import { POOLS } from '../config.js';

const T = 0.15, HALF = 1.2, PITCH = 24, UP = new THREE.Vector3(0, 1, 0);
// свет из каталога: цвет и яркость
const LIGHTS = { 'бел': [0xf1f5ef, 1], 'жёлт': [0xffe6b0, 1], 'зел': [0xd8f4cc, 1], 'гол': [0xbfe2ff, 1], 'роз': [0xff8fc8, 1], 'тьма': [0xc8d4c0, 0.3], 'пересвет': [0xffffff, 1.7] };

const unit = (light, y) => ({ parts: {}, lamps: [], pools: [], doors: [], next: [], group: new THREE.Group(), y, light,
  color: new THREE.Color(LIGHTS[light][0]), power: LIGHTS[light][1] });

function tools(r) {
  const k = {
    add: (key, g) => (r.parts[key] ||= []).push(g),
    box: (key, ...a) => k.add(key, box(...a)),
    col: (key, x, z, radius, h, base = 0) => k.add(key, column(x, z, radius, h - base).translate(0, base, 0)),
    pools: (...rects) => r.pools.push(rects),
    rect: (...a) => k.pools(a),
    pool(margin, depth, side = margin, steps) {
      const mx = Math.min(side, (r.w - 1.6) / 2), mz = Math.min(margin, (r.d - 3) / 2);
      k.rect(r.x1 + mx, r.z1 + mz, r.x2 - mx, r.z2 - mz, depth, steps);
    },
    lamp: (x, y, z, power, down = true) => r.lamps.push({ pos: new THREE.Vector3(x, y + r.y, z), color: r.color, power: power * 0.65 * r.power, down }),
    glow(g, s = 4, color = r.color) {
      const m = new THREE.Mesh(g.translate(0, r.y, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(s * Math.min(1, r.power + 0.3)) }));
      r.group.add(m);
    },
    lights(nx, nz, w = 0.5, d = 0.5, power = 1.4) {
      for (let i = 1; i <= nx; i++) for (let j = 1; j <= nz; j++) {
        const x = r.x1 + r.w * i / (nx + 1), z = r.z1 + r.d * j / (nz + 1);
        k.glow(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(x, r.h - 0.006, z));
        k.lamp(x, r.h - 0.15, z, power * (r.h > 5 ? 2 : 1));
      }
    },
    well(x, z, radius, power) {
      k.glow(new THREE.CircleGeometry(radius, 24).rotateX(Math.PI / 2).translate(x, r.h - 0.008, z), 3);
      k.lamp(x, r.h - 0.2, z, power);
    },
    globe(x, y, z, turn, power) {
      k.glow(new THREE.CircleGeometry(0.18, 16).rotateY(turn).translate(x, y, z));
      k.lamp(x + Math.sin(turn) * 0.3, y, z + Math.cos(turn) * 0.3, power, false);
    },
    tube(a, b, radius = 0.028) {
      const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from), length = dir.length();
      const g = new THREE.CylinderGeometry(radius, radius, length, 6);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
      g.translate(...from.addScaledVector(dir, 0.5).toArray());
      k.add('metal', g.toNonIndexed());
    },
    rail(x1, z1, x2, z2, y = 0) {
      k.tube([x1, y + 0.95, z1], [x2, y + 0.95, z2]);
      const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.5);
      for (let i = 0; i <= n; i++) {
        const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
        k.tube([x, y, z], [x, y + 0.95, z]);
      }
    }
  };
  return k;
}
const lift = u => { for (const list of Object.values(u.parts)) for (const g of list) g.translate(0, u.y, 0); };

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
  const k = tools(r);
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
      if (b - a < 0.01 || y1 >= r.h) return;
      const outer = { x1: 1, x2: 0, z1: 5, z2: 4 }[side];
      const g = alongZ ? box(inner, y1, a, inner + T, r.h, b) : box(a, y1, inner, b, r.h, inner + T);
      k.add(r.tile, trim(g, y1 ? [outer, 2] : [outer, 2, 3]));
    };
    const door = r.doors.find(d => d.side === side), c = alongZ ? r.cz : r.cx;
    if (!door) piece(from, to, 0);
    else { piece(from, c - HALF, 0); piece(c - HALF, c + HALF, 2.4); piece(c + HALF, to, 0); }
  }
  lift(r);
}

// коридор между соседними комнатами; между этажами - лестница
function corridor(a, b, h, alongX) {
  const u = unit(a.light, a.y), k = tools(u);
  const from = alongX ? a.x2 : a.z2, to = alongX ? b.x1 : b.z1, c = alongX ? a.cz : a.cx;
  const rise = b.y - a.y, top = Math.max(0, rise) + 2.4;
  // коробка в осях коридора: s - вдоль, t - поперёк
  const slab = (s1, s2, t1, t2, y1, y2) => alongX ? k.box(a.tile, s1, y1, c + t1, s2, y2, c + t2) : k.box(a.tile, c + t1, y1, s1, c + t2, y2, s2);
  const steps = Math.round(rise / 0.2), start = (from + to - steps * 0.3) / 2;
  if (!steps) slab(from, to, -HALF, HALF, -0.3, 0);
  else {
    slab(from, start, -HALF, HALF, -0.3, 0);
    for (let i = 1; i <= steps; i++) slab(start + (i - 1) * 0.3, i === steps ? to : start + i * 0.3, -HALF, HALF, -0.3, i * 0.2);
    slab(from, from + T, -HALF, HALF, 2.4, top);
  }
  slab(from, to, -HALF - T, -HALF, -0.3, top);
  slab(from, to, HALF, HALF + T, -0.3, top);
  slab(from, to, -HALF, HALF, top, top + 0.2);
  const mid = (from + to) / 2;
  const low = h < 2 && !steps; // на лестнице лаз не делаем
  if (low) slab(mid - 3, mid + 3, -HALF, HALF, h, top); // низкий участок: только присев
  const [x, z] = alongX ? [mid, c] : [c, mid];
  const lampY = low ? h : top;
  k.glow(new THREE.PlaneGeometry(0.35, 0.35).rotateX(Math.PI / 2).translate(x, lampY - 0.006, z));
  k.lamp(x, lampY - 0.15, z, 0.8);
  lift(u);
  Object.assign(u, { a, b, h, alongX, from, to, c });
  return u;
}

export async function buildWorld(renderer, scene, progress) {
  const rooms = ROOMS.map(([id, type, floorNo, col, row, w, d, h, tile, light]) => {
    const r = unit(light, (floorNo - 1) * 4), cx = col * PITCH, cz = row * PITCH;
    return Object.assign(r, { id, type, w, d, h, tile, cx, cz, x1: cx - w / 2, x2: cx + w / 2, z1: cz - d / 2, z2: cz + d / 2 });
  });
  const byId = id => rooms.find(r => r.id === id);
  const passages = LINKS.split(' ').map(pair => {
    const [a, b] = pair.split('-').map(byId), alongX = a.cz === b.cz;
    const h = a.type === 'crouchTunnel' || b.type === 'crouchTunnel' ? 1.25 : 2.4; // низкий лаз: только присев
    a.next.push(b); b.next.push(a);
    a.doors.push({ side: alongX ? 'x2' : 'z2' }); b.doors.push({ side: alongX ? 'x1' : 'z1' });
    return [a, b, h, alongX];
  });
  validate(rooms);
  for (const r of rooms) {
    build(r);
    const side = r.doors[0].side, s = side[1] === '1' ? 0.9 : -0.9;
    r.spawn = side[0] === 'x' ? [r[side] + s, r.y + 0.05, r.cz] : [r.cx, r.y + 0.05, r[side] + s];
    for (const rects of r.pools) POOLS.push({ rects, y: r.y,
      box: [Math.min(...rects.map(p => p[0])), Math.min(...rects.map(p => p[1])), Math.max(...rects.map(p => p[2])), Math.max(...rects.map(p => p[3]))] });
  }
  const corridors = passages.map(p => corridor(...p));
  const units = [...rooms, ...corridors];
  for (const u of units) { u.group.visible = false; scene.add(u.group); }
  const collider = createCollider(mergeGeometries(units.flatMap(u => Object.values(u.parts).flat()).map(g => g.clone())));

  // отражения: по одному окружению на каждый цвет света
  const pmrem = new THREE.PMREMGenerator(renderer), envs = {}, materials = {};
  for (const [name, [color, power]] of Object.entries(LIGHTS)) {
    const room = new THREE.Scene(), basic = k => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k * power), side: THREE.DoubleSide });
    room.add(new THREE.Mesh(new THREE.BoxGeometry(12, 4, 12), basic(0.06)));
    for (const x of [-3, 0, 3]) room.add(new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2).rotateX(Math.PI / 2).translate(x, 1.9, x), basic(3)));
    envs[name] = pmrem.fromScene(room, 0.02).texture;
  }
  pmrem.dispose();
  const skin = (key, light) => materials[key + light] ||= Object.assign(material(key), { envMap: envs[light], envMapIntensity: 0.45 });

  // сетка, свет и тени комнаты; считается порциями, чтобы игра не замирала
  const tessellate = new TessellateModifier(0.9, 14);
  function* paint(u) {
    for (const [key, list] of Object.entries(u.parts)) {
      let geometry = mergeGeometries(list);
      if (key !== 'metal') {
        geometry = tessellate.modify(geometry);
        yield;
        yield* bake(geometry, collider.bvh, u.lamps, u.color.clone().multiplyScalar(0.035 * u.power), u.y);
      }
      const mesh = new THREE.Mesh(geometry, skin(key, u.light));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.baked = true;
      u.group.add(mesh);
      yield;
    }
    u.ready = true;
  }

  let current = null, job = null, queue = [];
  function enter(r) {
    current = r;
    const depth = new Map([[r, 0]]);
    for (const [room, d] of depth) if (d < 4) for (const n of room.next) if (!depth.has(n)) depth.set(n, d + 1);
    const level = u => u.a ? Math.min(depth.get(u.a) ?? 9, depth.get(u.b) ?? 9) : depth.get(u) ?? 9;
    for (const u of units) {
      u.level = level(u);
      u.group.visible = u.level <= (u.a ? 1 : 2);
      if (u.level > 3 && u.ready) { // освобождаем память
        for (const m of u.group.children.filter(m => m.userData.baked)) { m.geometry.dispose(); u.group.remove(m); }
        u.ready = false;
      }
    }
    queue = units.filter(u => u.group.visible && !u.ready && u !== job?.u).sort((a, b) => a.level - b.level);
  }
  function work(ms) {
    const until = performance.now() + ms;
    while (performance.now() < until) {
      if (!job) { const u = queue.shift(); if (!u) return false; job = { u, steps: paint(u) }; }
      if (job.steps.next().done) job = null;
    }
    return true;
  }

  const world = {
    rooms, corridors, collider, byId, floorY: 0, tone: new THREE.Color(),
    update(p, dt) {
      const r = rooms.find(r => p.x >= r.x1 && p.x <= r.x2 && p.z >= r.z1 && p.z <= r.z2);
      if (r && r !== current) enter(r);
      work(6);
      world.floorY = current.y;
      world.tone.lerp(current.color.clone().multiplyScalar(0.16 * current.power), 1 - Math.exp(-2 * dt));
    },
    atLift(p) { const r = byId('326'); return Math.abs(p.x - r.cx) < 0.6 && Math.abs(p.z - r.cz) < 0.6; }
  };
  scene.background = new THREE.Color(0x0c0e0a);
  scene.fog = new THREE.FogExp2(0x2b2e20, 0.022);
  enter(byId('101'));
  const total = queue.length;
  while (work(60)) { progress(total - queue.length, total); await new Promise(next => setTimeout(next)); }
  return world;
}
