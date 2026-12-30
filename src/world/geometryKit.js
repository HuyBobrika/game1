import * as THREE from 'three';

const flat = g => g.index ? g.toNonIndexed() : g;

export function worldUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    if (y >= x && y >= z) uv.setXY(i, p.getX(i), p.getZ(i));
    else uv.setXY(i, x > z ? p.getZ(i) : p.getX(i), p.getY(i));
  }
  return g;
}

export const box = (x1, y1, z1, x2, y2, z2) => worldUV(flat(
  new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1).translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2)));

export function column(x, z, r, h) {
  const g = new THREE.CylinderGeometry(r, r, h, 40, 1, true), uv = g.attributes.uv;
  const around = Math.round(2 * Math.PI * r / 0.8) * 0.8; // целое число плиток, без кривого шва
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, uv.getY(i) * h);
  return flat(g.translate(x, h / 2, z));
}

// стена от x1 до x2 с арочным проходом шириной w
export function archWall(z, x1, x2, h, cx, w, spring, depth) {
  const s = new THREE.Shape();
  s.moveTo(x1, 0); s.lineTo(cx - w / 2, 0); s.lineTo(cx - w / 2, spring);
  s.absarc(cx, spring, w / 2, Math.PI, 0, true);
  s.lineTo(cx + w / 2, 0); s.lineTo(x2, 0); s.lineTo(x2, h); s.lineTo(x1, h);
  return worldUV(flat(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, z)));
}
