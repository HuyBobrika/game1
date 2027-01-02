import { createReverb } from './reverb.js';
import { createSteps } from './footsteps.js';
import { createWaterAudio } from './waterAudio.js';
import { createAmbient } from './ambient.js';
import { createProps } from './propsAudio.js';
import { inPool, LEVEL } from '../config.js';

const LONG = ['tunnel', 'corridor', 'corridor111', 'floodedCorridor', 'divePassage', 'crouchTunnel', 'balconyChannel'];
// какое эхо: каморка, коридор, тоннель или большой зал
const echo = (room, s) => {
  if (!room) return s.crouch ? 'closet' : 'corridor';
  if (LONG.includes(room.type)) return 'tunnel';
  const volume = room.w * room.d * room.h;
  return volume < 260 ? 'closet' : volume < 700 ? 'corridor' : 'hall';
};

export function createAudio(ctx = new (window.AudioContext || window.webkitAudioContext)()) {
  const gain = (value, to) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g; };
  const limiter = ctx.createDynamicsCompressor(), muffle = ctx.createBiquadFilter();
  limiter.connect(ctx.destination);
  const master = gain(1, limiter);
  muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.connect(master);
  const mix = gain(1, muffle), setEcho = createReverb(ctx, mix, muffle);
  const buses = { steps: gain(0.8, mix), water: gain(0.7, mix), ambient: gain(0.8, mix), props: gain(0.7, mix) };

  const place = (node, v) => { node.positionX.value = v.x; node.positionY.value = v.y; node.positionZ.value = v.z; };
  const panner = (at, model = 'equalpower') => {
    const p = ctx.createPanner();
    p.panningModel = model; p.refDistance = 1.5; p.rolloffFactor = 1.2;
    place(p, at);
    return p;
  };
  const play = (buffer, bus, { volume = 1, rate = 1, at } = {}) => {
    const source = ctx.createBufferSource(), g = ctx.createGain();
    source.buffer = buffer; source.playbackRate.value = rate; g.gain.value = volume;
    const out = source.connect(g);
    (at ? out.connect(panner(at)) : out).connect(buses[bus]);
    source.start();
  };

  const step = createSteps(ctx, play), water = createWaterAudio(ctx, play);
  const ambient = createAmbient(ctx, buses.ambient, play), props = createProps(ctx, play, panner, place, buses.props);
  let steps = 0, wasWet = false, wasUnder = false, lastY = 0, last = null;

  return {
    resume: () => ctx.resume(),
    suspend: () => ctx.suspend(),
    setVolume(name, value) { (name === 'master' ? master : buses[name]).gain.value = value; },
    update(dt, player, input, world, camera) {
      if (!dt) return;
      const p = player.pos, s = player.state, t = ctx.currentTime, eye = camera.position;
      const l = ctx.listener, e = camera.matrixWorld.elements;
      if (l.positionX) {
        place(l, eye);
        l.forwardX.value = -e[8]; l.forwardY.value = -e[9]; l.forwardZ.value = -e[10];
        l.upX.value = e[4]; l.upY.value = e[5]; l.upZ.value = e[6];
      }
      const room = world.rooms.find(r => p.x >= r.x1 && p.x <= r.x2 && p.z >= r.z1 && p.z <= r.z2);
      last = room || last || world.byId('101');
      setEcho(echo(room, s));

      const pool = inPool(eye), under = !!pool && eye.y < pool.y + LEVEL;
      muffle.frequency.setTargetAtTime(under ? 450 : 20000, t, 0.08);
      if (wasUnder && !under) water.splash(0.4);
      wasUnder = under;

      if (s.steps !== steps) { steps = s.steps; if (s.swim) water.stroke(); else step(s); }
      const wet = s.wet > 0.02;
      if (wet && !wasWet) water.splash(Math.min(1, 0.2 + Math.abs(p.y - lastY) / dt * 0.3));
      wasWet = wet; lastY = p.y;

      water.update(dt, p);
      ambient(dt, last.light, p);
      props(dt, input.light, last.lamps, p);
    }
  };
}
