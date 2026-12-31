import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEVEL, POOLS, inPool } from '../config.js';
import { clock } from '../render/materials.js';
import { waterShader } from '../render/shaders/waterShader.js';
import { rippleShader } from '../render/shaders/rippleShader.js';

export function createWater(renderer, scene, camera, underwater, world) {
  const far = new THREE.MeshStandardMaterial({ color: 0x0c2b25, roughness: 0.04 });
  for (const pool of POOLS) {
    const [bx1, bz1, bx2, bz2] = pool.box;
    pool.geometry = mergeGeometries(pool.rects.map(([x1, z1, x2, z2]) => {
      const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1).translate((x1 + x2) / 2, -(z1 + z2) / 2, 0);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - bx1) / (bx2 - bx1), (p.getY(i) + bz2) / (bz2 - bz1));
      return g;
    }));
    pool.mesh = new THREE.Mesh(pool.geometry, far);
    pool.mesh.rotation.x = -Math.PI / 2; pool.mesh.position.y = LEVEL;
    pool.group.add(pool.mesh);
  }
  let current = POOLS[0];
  const water = new Reflector(current.geometry, { textureWidth: 768, textureHeight: 432, clipBias: 0.003, shader: waterShader });
  water.rotation.x = -Math.PI / 2; water.position.y = LEVEL;
  current.mesh.visible = false;
  water.material.side = THREE.DoubleSide;
  scene.add(water);

  // то, что под водой: цвет и глубина для преломления
  const behind = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
  behind.depthTexture = new THREE.DepthTexture(2, 2);
  const u = water.material.uniforms;
  u.tRefr.value = behind.texture; u.tDepth.value = behind.depthTexture;
  u.near.value = camera.near; u.far.value = camera.far; u.time = clock;

  const target = () => new THREE.WebGLRenderTarget(96, 256, { type: THREE.HalfFloatType, depthBuffer: false });
  let a = target(), b = target(), acc = 0, was = false, kick = 0, lastX = 0, lastZ = 0, next = 0;
  const sim = new THREE.ShaderMaterial(rippleShader), quad = new FullScreenQuad(sim), drop = sim.uniforms.drop.value;

  const N = 240, points = new Float32Array(N * 3).fill(-100), speedOf = new Float32Array(N * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const spray = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0x8fb0a6, size: 0.022 }));
  spray.frustumCulled = false;
  scene.add(spray);
  const rnd = () => Math.random() - 0.5;
  const splash = (p, count, power) => {
    for (let i = 0; i < count; i++) {
      const j = (next++ % N) * 3;
      points.set([p.x + rnd() * 0.4, LEVEL, p.z + rnd() * 0.4], j);
      speedOf.set([rnd() * power, Math.random() * power * 1.5, rnd() * power], j);
    }
  };
  const uvOf = (x, z, strength) => {
    const [x1, z1, x2, z2] = current.box;
    drop.set((x - x1) / (x2 - x1), (z2 - z) / (z2 - z1), strength);
  };
  // настоящее отражение только у ближайшего видимого бассейна
  const follow = p => {
    let best, min = Infinity;
    for (const pool of POOLS) {
      if (!pool.group.visible) continue;
      const [x1, z1, x2, z2] = pool.box;
      const d = Math.hypot(Math.max(x1 - p.x, 0, p.x - x2), Math.max(z1 - p.z, 0, p.z - z2));
      if (d < min) { min = d; best = pool; }
    }
    if (best && best !== current) {
      current.mesh.visible = true; current = best;
      water.geometry = best.geometry; best.mesh.visible = false;
    }
    sim.uniforms.size.value.set(current.box[2] - current.box[0], current.box[3] - current.box[1]);
  };

  return {
    update(dt, t, pos) {
      clock.value = t;
      follow(pos);
      const wet = inPool(pos) && pos.y < LEVEL - 0.02;
      const speed = Math.hypot(pos.x - lastX, pos.z - lastZ) / dt;
      lastX = pos.x; lastZ = pos.z;
      if (wet && !was) { splash(pos, 80, 1.6); kick = -0.1; }
      else if (wet && speed > 2) splash(pos, 2, 1.1);
      was = wet;

      for (acc = Math.min(acc + dt, 0.1); acc >= 1 / 60; acc -= 1 / 60) {
        if (kick) { uvOf(pos.x, pos.z, kick); kick = 0; }
        else if (wet && speed > 0.2) uvOf(pos.x, pos.z, -0.004 * Math.min(speed, 3));
        else if (Math.random() < 0.03) drop.set(Math.random(), Math.random(), -0.008);
        else drop.z = 0;
        sim.uniforms.tPrev.value = a.texture;
        renderer.setRenderTarget(b);
        quad.render(renderer);
        [a, b] = [b, a];
      }
      renderer.setRenderTarget(null);
      u.tRipple.value = a.texture;

      for (let j = 0; j < N * 3; j += 3) {
        if (points[j + 1] < -50) continue;
        speedOf[j + 1] -= 9.8 * dt;
        for (let i = 0; i < 3; i++) points[j + i] += speedOf[j + i] * dt;
        if (points[j + 1] < LEVEL - 0.02) points[j + 1] = -100;
      }
      geometry.attributes.position.needsUpdate = true;

      const under = inPool(camera.position) && camera.position.y < LEVEL;
      underwater.uniforms.get('amount').value = under ? 1 : 0;
      if (under) scene.fog.color.setHex(0x0b3a33); else scene.fog.color.copy(world.tone);
      scene.fog.density = under ? 0.28 : 0.022;
    },
    beforeRender() {
      water.visible = false;
      renderer.setRenderTarget(behind);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      water.visible = current.group.visible;
    },
    resize(width, height) {
      const k = renderer.getPixelRatio() * 0.6;
      behind.setSize(Math.round(width * k), Math.round(height * k));
    }
  };
}
