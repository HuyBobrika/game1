import * as THREE from 'three';
import { PLAYER as P } from '../config.js';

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
  let vy = 0, k = 0, viewY = pos.y, phase = 0, amp = 0;

  return {
    pos,
    update(dt, t) {
      const low = input.crouch || (k > 0 && collider.ceiling(pos) < P.height + 0.03);
      k = THREE.MathUtils.clamp(k + (low ? dt : -dt) / 0.4, 0, 1);
      const e = k * k * (3 - 2 * k);
      const height = THREE.MathUtils.lerp(P.height, P.heightCrouch, e);
      const m = input.move();
      const speed = k > 0.3 ? P.sneak : m.run ? P.run : P.walk;
      const s = Math.sin(input.yaw), c = Math.cos(input.yaw);
      const ox = pos.x, oz = pos.z;
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        pos.x += (m.x * c + m.y * s) * speed * h;
        pos.z += (m.y * c - m.x * s) * speed * h;
        collider.push(pos, height);
        const floor = collider.floor(pos);
        if (vy === 0 && pos.y - floor <= 0.25) pos.y = floor;
        else {
          vy -= 9.8 * h;
          pos.y = Math.max(floor, pos.y + vy * h);
          if (pos.y === floor) vy = 0;
        }
      }
      if (pos.y < -10) { pos.set(...P.start); vy = 0; }

      const moved = Math.hypot(pos.x - ox, pos.z - oz);
      phase += moved * Math.PI / (m.run ? 0.95 : 0.7);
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
