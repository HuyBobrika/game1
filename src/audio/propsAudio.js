import { burst, rand } from './synth.js';

export function createProps(ctx, play, panner, place, bus) {
  const click = burst(ctx, 0.08, [[7000, 1200, 0.0005, 0.004, 2.5], [2500, 500, 0.001, 0.008, 1.6, 0.025]]);
  const crackle = burst(ctx, 0.25, [[9000, 2500, 0.001, 0.008, 1], [8000, 3000, 0.001, 0.006, 0.8, 0.05], [9000, 2000, 0.001, 0.02, 0.9, 0.11]]);
  // гудение двух ближайших ламп
  const hums = [100, 101.3].map(freq => {
    const o = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), p = panner({ x: 0, y: 0, z: 0 }, 'HRTF');
    o.type = 'sawtooth'; o.frequency.value = freq; filter.type = 'bandpass'; filter.frequency.value = 900; gain.gain.value = 0.09;
    o.connect(filter).connect(gain).connect(p).connect(bus); o.start();
    return p;
  });
  let on = false;
  return (dt, light, lamps, p) => {
    if (light !== on) { on = light; play(click, 'props', { volume: 0.8, rate: on ? 1 : 0.8 }); }
    const near = lamps.map(l => l.pos).sort((a, b) => a.distanceToSquared(p) - b.distanceToSquared(p)).slice(0, 2);
    near.forEach((pos, i) => place(hums[i], pos));
    if (near[0] && Math.random() < dt * 0.1) play(crackle, 'props', { volume: rand(0.15, 0.4), at: near[0] });
  };
}
