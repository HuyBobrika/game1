import * as THREE from 'three';
import { FOV, PLAYER } from './config.js';
import { createAudio } from './audio/audioEngine.js';
import { createInput } from './player/input.js';
import { createPlayer } from './player/controller.js';
import { buildWorld } from './world/worldBuilder.js';
import { createWater } from './world/waterSystem.js';
import { createComposer } from './render/postprocess.js';

const $ = id => document.getElementById(id);
const canvas = $('view'), hud = $('hud'), menu = $('menu'), start = $('start');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 100);
renderer.shadowMap.enabled = true;
await new Promise(done => setTimeout(done, 50)); // дать нарисоваться экрану загрузки
const world = await buildWorld(renderer, scene, (i, n) => start.textContent = `Загрузка ${i}/${n}`);
const composer = createComposer(renderer, scene, camera);
const water = createWater(renderer, scene, camera, composer.underwater, world);
const input = createInput(canvas, hud);
const first = world.byId('101');
PLAYER.start = first.spawn;
input.yaw = Math.atan2(first.spawn[0] - first.cx, first.spawn[2] - first.cz);
const player = createPlayer(scene, camera, world.collider, input);

new ResizeObserver(() => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 720 / canvas.clientHeight || 1));
  composer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  water.resize(canvas.clientWidth, canvas.clientHeight);
}).observe(canvas);

let audio;
document.addEventListener('visibilitychange', () => document.hidden && input.onPause());
input.onPause = () => {
  if (input.paused) return;
  input.paused = true; input.release(); audio?.suspend();
  menu.hidden = false; hud.hidden = true; start.textContent = 'Продолжить';
};
start.disabled = false;
start.textContent = 'Нажмите, чтобы начать';
start.onclick = () => {
  (audio ||= createAudio()).resume();
  menu.hidden = true; hud.hidden = false; menu.querySelector('h1').textContent = 'Глубокий конец'; input.paused = false;
  if (matchMedia('(pointer:fine)').matches) input.lock();
  else if (!document.fullscreenElement) input.fullscreen();
};

let last = 0, frames = 0, since = 0, meter;
if (new URLSearchParams(location.search).has('debug')) {
  meter = document.body.appendChild(document.createElement('div'));
  meter.style.cssText = 'position:fixed;left:12px;top:10px;font:16px monospace;color:#fff';
  const go = document.body.appendChild(document.createElement('input'));
  go.type = 'number'; go.placeholder = 'комната';
  go.style.cssText = 'position:fixed;left:12px;top:36px;width:90px;z-index:4;user-select:text';
  go.onkeydown = e => e.stopPropagation();
  go.onchange = () => {
    const room = world.byId(go.value);
    if (room) player.pos.set(...room.spawn);
    go.blur();
  };
}
renderer.setAnimationLoop(ms => {
  const dt = Math.min((ms - last) / 1000, 0.05);
  last = ms;
  player.update(input.paused ? 0 : dt, ms / 1000);
  world.update(player.pos, dt);
  if (!input.paused) audio?.update(dt, player, input, world, camera);
  if (!input.paused && world.atLift(player.pos)) { // финал
    input.onPause();
    menu.querySelector('h1').textContent = 'Конец';
    start.textContent = 'Остаться в бассейнах';
    player.pos.set(...PLAYER.start);
  }
  if (dt > 0) water.update(dt, ms / 1000, player.pos);
  water.beforeRender();
  composer.render(dt);
  frames++;
  if (meter && ms - since > 500) { meter.textContent = Math.round(frames * 1000 / (ms - since)) + ' FPS'; frames = 0; since = ms; }
});
