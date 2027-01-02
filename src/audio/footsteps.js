import { many, rand, pick } from './synth.js';

export function createSteps(ctx, play) {
  const sets = [
    many(7, ctx, 0.22, () => [[rand(2500, 4200), 300, 0.001, 0.012, 1.6], [rand(900, 1500), 150, 0.004, 0.035, 1.1], [rand(5000, 8000), 1500, 0.01, 0.04, 0.4, rand(0.02, 0.05)]]),
    many(6, ctx, 0.4, () => [[rand(3000, 5000), 600, 0.008, 0.07, 1], [rand(900, 1400), 200, 0.02, 0.09, 0.8, 0.03]]),
    many(6, ctx, 0.6, () => [[rand(1500, 2400), 200, 0.03, 0.12, 1.1], [rand(500, 800), 60, 0.05, 0.14, 1.2]]),
    many(6, ctx, 0.8, () => [[rand(700, 1100), 80, 0.1, 0.18, 1.5], [rand(2500, 3500), 800, 0.15, 0.1, 0.3]])
  ];
  // по плитке, по щиколотку, по колено, по пояс
  return ({ wet, run, crouch }) => {
    const set = sets[wet > 0.75 ? 3 : wet > 0.35 ? 2 : wet > 0.02 ? 1 : 0];
    play(pick(set), 'steps', { volume: run ? 1 : crouch ? 0.2 : 0.55, rate: rand(0.88, 1.14) });
  };
}
