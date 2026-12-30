import * as THREE from 'three';
import { FOV } from './config.js';
import { createInput } from './player/input.js';
import { createPlayer } from './player/controller.js';
import { createCollider } from './world/collision.js';
import { createTestRoom } from './world/testRoom.js';

const $ = id => document.getElementById(id);
const canvas = $('view'), hud = $('hud'), menu = $('menu'), start = $('start');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 100);
const geometry = createTestRoom(scene);
const input = createInput(canvas, hud);
const player = createPlayer(scene, camera, createCollider(geometry), input);

new ResizeObserver(() => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
}).observe(canvas);

input.onPause = () => {
  if (input.paused) return;
  input.paused = true; input.release();
  menu.hidden = false; hud.hidden = true; start.textContent = 'Продолжить';
};
start.disabled = false;
start.textContent = 'Нажмите, чтобы начать';
start.onclick = () => {
  menu.hidden = true; hud.hidden = false; input.paused = false;
  if (matchMedia('(pointer:fine)').matches) input.lock();
  else if (!document.fullscreenElement) input.fullscreen();
};

let last = 0;
renderer.setAnimationLoop(ms => {
  const dt = Math.min((ms - last) / 1000, 0.05);
  last = ms;
  player.update(input.paused ? 0 : dt, ms / 1000);
  renderer.render(scene, camera);
});
