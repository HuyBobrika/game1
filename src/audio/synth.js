export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = list => list[Math.random() * list.length | 0];

// шумовой звук из слоёв: [верхняя частота, нижняя частота, атака, затухание, громкость, задержка]
export function burst(ctx, seconds, layers) {
  const sr = ctx.sampleRate, buffer = ctx.createBuffer(1, Math.ceil(seconds * sr), sr), d = buffer.getChannelData(0);
  for (const [lp, hp, attack, decay, gain, delay = 0] of layers) {
    const a = 1 - Math.exp(-6.283 * lp / sr), b = 1 - Math.exp(-6.283 * hp / sr);
    for (let i = delay * sr | 0, low = 0, base = 0; i < d.length; i++) {
      const t = i / sr - delay;
      low += a * (Math.random() * 2 - 1 - low); base += b * (low - base);
      d[i] += (low - base) * Math.min(1, t / attack) * Math.exp(-t / decay) * gain;
    }
  }
  return buffer;
}
export const many = (n, ctx, seconds, layers) => Array.from({ length: n }, () => burst(ctx, seconds, layers()));

// капля: короткий тон, скользящий вверх
export function drip(ctx) {
  const sr = ctx.sampleRate, buffer = ctx.createBuffer(1, sr * 0.25 | 0, sr), d = buffer.getChannelData(0);
  const base = rand(600, 1300);
  for (let i = 0, phase = 0; i < d.length; i++) {
    const t = i / sr;
    phase += 6.283 * base * (1 + t * 9) / sr;
    d[i] = Math.sin(phase) * Math.min(1, t / 0.002) * Math.exp(-t / 0.035);
  }
  return buffer;
}
