export const PLAYER = {
  eye: 1.65, eyeCrouch: 1.0, height: 1.78, heightCrouch: 1.12, radius: 0.28, step: 0.35,
  walk: 2.2, run: 4.2, sneak: 1.2, start: [-2, 0, 4.5]
};
export const FOV = 70;
export const POOL = { x1: -0.5, x2: 3.5, z1: -9, z2: 2, level: -0.15 };
export const inPool = p => p.x > POOL.x1 && p.x < POOL.x2 && p.z > POOL.z1 && p.z < POOL.z2;
