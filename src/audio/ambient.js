import { drip, rand, pick } from './synth.js';
// зона по цвету света: гул (Гц, громкость), вентиляция (Гц, громкость), капли в секунду
const ZONES = {
  'бел': [50, 0.035, 500, 0.12, 0.15], 'жёлт': [60, 0.05, 380, 0.1, 0.12], 'зел': [55, 0.04, 650, 0.1, 0.25],
  'гол': [46, 0.035, 900, 0.13, 0.3], 'роз': [73, 0.045, 450, 0.08, 0.1], 'тьма': [36, 0.08, 220, 0.16, 0.45], 'пересвет': [100, 0.02, 1800, 0.08, 0.05]
};

export function createAmbient(ctx, bus, play) {
  const hum = ctx.createGain(), air = ctx.createGain(), band = ctx.createBiquadFilter();
  hum.gain.value = air.gain.value = 0;
  const tones = [1, 2.01].map(k => {
    const o = ctx.createOscillator();
    o.connect(hum); o.start();
    return [o, k];
  });
  const noise = ctx.createBufferSource(), buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  buffer.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1);
  noise.buffer = buffer; noise.loop = true; band.type = 'bandpass'; band.Q.value = 0.6;
  noise.connect(band).connect(air).connect(bus); hum.connect(bus); noise.start();
  const drops = Array.from({ length: 6 }, () => drip(ctx));
  let zone;
  return (dt, light, p) => {
    const [freq, humGain, airFreq, airGain, rate] = ZONES[light];
    if (light !== zone) { // плавный переход между зонами
      zone = light;
      const t = ctx.currentTime;
      for (const [o, k] of tones) o.frequency.setTargetAtTime(freq * k, t, 1.2);
      hum.gain.setTargetAtTime(humGain, t, 1.2);
      band.frequency.setTargetAtTime(airFreq, t, 1.2);
      air.gain.setTargetAtTime(airGain, t, 1.2);
    }
    if (Math.random() < rate * dt) {
      const a = rand(0, 6.283), d = rand(3, 10);
      play(pick(drops), 'ambient', { volume: rand(0.3, 0.7), rate: rand(0.8, 1.25), at: { x: p.x + Math.cos(a) * d, y: p.y + rand(0, 3), z: p.z + Math.sin(a) * d } });
    }
  };
}
