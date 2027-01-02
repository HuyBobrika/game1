export const PLAYER = {
  eye: 1.65, eyeCrouch: 1.0, height: 1.78, heightCrouch: 1.12, radius: 0.28, step: 0.35,
  walk: 2.2, run: 4.2, sneak: 1.2, start: [2, 0, 2]
};
export const FOV = 70;
export const LEVEL = -0.15; // уровень воды
export const POOLS = [];      // заполняет worldBuilder
export const inPool = p => POOLS.find(pool => Math.abs(p.y - pool.y) < 3.5 && pool.rects.some(r => p.x > r[0] && p.x < r[2] && p.z > r[1] && p.z < r[3]));
