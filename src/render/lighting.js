import * as THREE from 'three';

// свет и тени от ламп считаются один раз при загрузке, поэтому не проходят сквозь стены
export function* bake(geometry, bvh, lamps, ambient, floorY) {
  const p = geometry.attributes.position, n = geometry.attributes.normal;
  const out = new Float32Array(p.count * 4), cache = new Map();
  const ray = new THREE.Ray(), v = new THREE.Vector3(), N = new THREE.Vector3(), L = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    if (i % 500 === 499) yield;
    v.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i);
    const key = [v.x, v.y, v.z, N.x, N.y, N.z].map(a => Math.round(a * 50)).join();
    let c = cache.get(key);
    if (!c) {
      c = ambient.toArray();
      for (const lamp of lamps) {
        L.copy(lamp.pos).sub(v);
        const d = L.length(), facing = N.dot(L.divideScalar(d));
        if (facing <= 0 || d > 14) continue;
        ray.origin.copy(v).addScaledVector(N, 0.03); ray.direction.copy(L);
        if (bvh.raycastFirst(ray, THREE.DoubleSide, 0, d - 0.1)) continue;
        const f = lamp.power * facing * (lamp.down ? 0.2 + 0.8 * Math.max(L.y, 0) : 1) / (1 + d * d * 0.5);
        c[0] += lamp.color.r * f; c[1] += lamp.color.g * f; c[2] += lamp.color.b * f;
      }
      cache.set(key, c);
    }
    out.set(c, i * 4);
    out[i * 4 + 3] = v.y < floorY - 0.16 ? 1 : 0; // под водой нужна каустика
  }
  geometry.setAttribute('baked', new THREE.BufferAttribute(out, 4));
}
