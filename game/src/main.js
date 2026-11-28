// Gobble Dash — bootstrap: size the canvas for the screen, wire input and
// sound, run the loop. Exposes window.__gobble so a play-test can drive and
// inspect the game (state, score, distance, lives) without touching the code.
import { VIEW_W, VIEW_H } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

const input = new Input(canvas);
const sound = new SoundEngine();
const game = new Game(canvas, input, sound);
window.__gobble = { game, input, sound, start: () => game.startRun() };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
