import * as THREE from 'three';
const S = 512;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// Плитка: размер в метрах, UV геометрии тоже в метрах, поэтому она не растягивается
export function tileTextures({ tile = [0.1, 0.1], cols = 8, rows = 8, color, grout = [128, 128, 112], vary = 0.08, gloss = 0.16, brick = false }) {
  const data = [0, 1, 2].map(() => new Uint8Array(S * S * 4));
  const tw = S / cols, th = S / rows;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.floor(y / th), xs = (x + (brick && r % 2 ? tw / 2 : 0)) % S;
    const c = Math.floor(xs / tw), u = xs - c * tw, v = y - r * th;
    const dx = Math.min(u, tw - u), dy = Math.min(v, th - v), d = Math.min(dx, dy);
    const seam = d < 1.5, k = seam ? 1 : 1 + (hash(c, r) - 0.5) * vary;
    const bevel = d < 6 ? (6 - d) / 12 : 0;
    const nx = (dx < dy ? (u < tw / 2 ? -bevel : bevel) : 0) + (hash(c + 9, r) - 0.5) * 0.06;
    const ny = (dy <= dx ? (v < th / 2 ? -bevel : bevel) : 0) + (hash(c, r + 9) - 0.5) * 0.06;
    const i = (y * S + x) * 4, base = seam ? grout : color, rough = seam ? 215 : gloss * 255;
    data[0].set([base[0] * k, base[1] * k, base[2] * k, 255], i);
    data[1].set([128 + nx * 127, 128 + ny * 127, 255, 255], i);
    data[2].set([rough, rough, rough, 255], i);
  }
  return data.map((pixels, n) => {
    const t = new THREE.DataTexture(pixels, S, S);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / (cols * tile[0]), 1 / (rows * tile[1]));
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8;
    if (n === 0) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });
}
