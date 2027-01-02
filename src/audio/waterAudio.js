import { many, rand, pick } from './synth.js';
import { POOLS, LEVEL } from '../config.js';

export function createWaterAudio(ctx, play) {
  const splashes = many(3, ctx, 1.3, () => [[rand(3000, 4500), 300, 0.01, 0.18, 1.2], [900, 60, 0.02, 0.3, 1.3], [6000, 2000, 0.1, 0.25, 0.4, 0.08]]);
  const strokes = many(4, ctx, 1, () => [[rand(900, 1500), 120, 0.18, 0.2, 1.2], [3000, 900, 0.25, 0.12, 0.35]]);
  const laps = many(5, ctx, 0.7, () => [[rand(600, 1300), 180, rand(0.08, 0.2), 0.12, 0.8]]);
  let timer = 0;
  return {
    splash: volume => play(pick(splashes), 'water', { volume, rate: rand(0.9, 1.1) }),
    stroke: () => play(pick(strokes), 'water', { volume: 0.7, rate: rand(0.9, 1.1) }),
    // плеск у ближайшего бассейна
    update(dt, p) {
      if ((timer -= dt) > 0) return;
      timer = rand(0.25, 0.9);
      let best, min = 9;
      for (const { box: [x1, z1, x2, z2], y } of POOLS) {
        if (Math.abs(y - p.y) > 3.5) continue;
        const x = Math.max(x1, Math.min(x2, p.x + rand(-2, 2))), z = Math.max(z1, Math.min(z2, p.z + rand(-2, 2)));
        const d = Math.hypot(x - p.x, z - p.z);
        if (d < min) { min = d; best = { x, y: y + LEVEL, z }; }
      }
      if (best) play(pick(laps), 'water', { volume: 0.35, rate: rand(0.8, 1.3), at: best });
    }
  };
}
