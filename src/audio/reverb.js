// длина (с), яркость, предзадержка (с), громкость эха
const TYPES = { closet: [0.5, 0.5, 0.004, 0.3], corridor: [1.3, 0.35, 0.01, 0.4], tunnel: [2.4, 0.25, 0.02, 0.55], hall: [4, 0.18, 0.035, 0.6] };

function impulse(ctx, seconds, bright, pre) {
  const sr = ctx.sampleRate, buffer = ctx.createBuffer(2, sr * seconds | 0, sr);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    for (let i = pre * sr | 0, low = 0; i < d.length; i++) {
      low += bright * (Math.random() * 2 - 1 - low);
      d[i] = low * (1 - i / d.length) ** 3;
    }
  }
  return buffer;
}

// два свёрточных ревербератора: новый плавно сменяет старый
export function createReverb(ctx, input, output) {
  const cache = {};
  const slots = [0, 1].map(() => {
    const conv = ctx.createConvolver(), gain = ctx.createGain();
    gain.gain.value = 0;
    input.connect(conv).connect(gain).connect(output);
    return { conv, gain };
  });
  let active = 0, type, changed = -9;
  return name => {
    const t = ctx.currentTime;
    if (name === type || t - changed < 1) return;
    type = name; changed = t;
    const [seconds, bright, pre, wet] = TYPES[name];
    slots[active].gain.gain.setTargetAtTime(0, t, 0.25);
    active = 1 - active;
    slots[active].conv.buffer = cache[name] ||= impulse(ctx, seconds, bright, pre);
    slots[active].gain.gain.setTargetAtTime(wet, t, 0.25);
  };
}
