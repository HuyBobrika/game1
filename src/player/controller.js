import * as THREE from 'three';
import { PLAYER as P, LEVEL, inPool } from '../config.js';

export function createPlayer(scene, camera, collider, input) {
  const pos = new THREE.Vector3(...P.start), aim = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3();
  const torch = new THREE.SpotLight(0xffe6bd, 0, 16, 0.48, 0.85, 1.2);
  scene.add(torch, torch.target);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.camera.near = 0.15;
  torch.shadow.bias = -0.0004;
  torch.shadow.normalBias = 0.02;
  camera.rotation.order = 'YXZ';
  const state = { beat: 0, steps: 0, wet: 0, swim: false, run: false, crouch: false }; // для звука
  let vy = 0, k = 0, viewY = pos.y, phase = 0, amp = 0;

  return {
    pos, state,
    update(dt, t) {
      const pool = inPool(pos), level = pool ? pool.y + LEVEL : 0;
      const wet = pool ? Math.max(0, level - pos.y) : 0;
      const step = wet > 0.8 ? 0.75 : P.step; // в воде легче выбраться на уступ
      const deep = level - 1.45;
      const swim = wet > 1.2 && collider.floor(pos, step) < deep;
      const low = !swim && (input.crouch || (k > 0 && collider.ceiling(pos) < P.height + 0.03));
      k = THREE.MathUtils.clamp(k + (low ? dt : -dt) / 0.4, 0, 1);
      const e = k * k * (3 - 2 * k);
      const height = THREE.MathUtils.lerp(P.height, P.heightCrouch, e);
      const m = input.move();
      const speed = swim ? 1.3 : (k > 0.3 ? P.sneak : m.run ? P.run : P.walk) * (1 - Math.min(wet, 1.1) * 0.45);
      const s = Math.sin(input.yaw), c = Math.cos(input.yaw);
      const ox = pos.x, oz = pos.z;
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        pos.x += (m.x * c + m.y * s) * speed * h;
        pos.z += (m.y * c - m.x * s) * speed * h;
        collider.push(pos, height, step);
        const floor = collider.floor(pos, step);
        if (swim && floor < deep) { // плывём; кнопка приседания - нырок
          const goal = input.crouch ? floor : level - 1.5;
          pos.y = Math.max(floor, pos.y + THREE.MathUtils.clamp(goal - pos.y, -1.2 * h, h));
          vy = 0;
        } else if (vy === 0 && pos.y - floor <= 0.25) pos.y = floor;
        else {
          vy -= 9.8 * h;
          if (wet) vy *= Math.exp(-4 * h);
          pos.y = Math.max(floor, pos.y + vy * h);
          if (pos.y === floor) vy = 0;
        }
      }
      if (pos.y < -10) { pos.set(...P.start); vy = 0; }

      const moved = Math.hypot(pos.x - ox, pos.z - oz);
      phase += moved * Math.PI / (m.run ? 0.95 : 0.7);
      const beat = Math.floor(phase / Math.PI - 0.75); // шаг в нижней точке покачивания
      if (beat !== state.beat) { state.beat = beat; if (moved > 0.001) state.steps++; }
      Object.assign(state, { wet, swim, run: m.run, crouch: k > 0.5 });
      const target = moved > 0.001 ? (k > 0.3 ? 0.018 : m.run ? 0.075 : 0.032) : 0;
      amp += (target - amp) * (1 - Math.exp(-8 * dt));
      viewY += (pos.y - viewY) * (1 - Math.exp(-14 * dt));
      const side = Math.sin(phase) * amp * 0.6;
      camera.position.set(
        pos.x + c * side,
        viewY + THREE.MathUtils.lerp(P.eye, P.eyeCrouch, e) + Math.sin(phase * 2) * amp,
        pos.z - s * side);
      const roll = e * THREE.MathUtils.degToRad(7 + Math.sin(t * 1.7) * 0.7) + Math.sin(phase) * amp * 0.2;
      camera.rotation.set(input.pitch, input.yaw, roll);

      camera.getWorldDirection(dir);
      aim.lerp(dir, 1 - Math.exp(-10 * dt)).normalize();
      camera.localToWorld(torch.position.set(0.22, -0.18, 0)); // фонарик в руке, чтобы были видны тени
      torch.target.position.copy(camera.position).addScaledVector(aim, 6);
      torch.intensity = input.light ? 12 : 0;
    }
  };
}
