// Ember Isle — main.js
// Bootstraps the game: owns the state, the loop, and every input action.
// The island, the forager, the wolves and the buildings live in their
// own modules; this file only wires them together.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, DAY_LEN, NIGHT_START, WOLF_TOUCH_DAMAGE } from './config.js';
import { createWorld } from './world.js';
import { createPlayer, updatePlayer, tryGather, eatBerry, updateVitals, hurtPlayer, nearCampfire } from './player.js';
import { createWolves, updateWolves } from './creatures.js';
import { createBuildings, tryBuild, lightSources } from './craft.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';
import { hashSeed } from './random.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);

// --- effects: particles and floating text -------------------------------
function createFx() {
  const fx = {
    particles: [],
    texts: [],
    burst(x, y, kind) {
      const colors = {
        tree: ['#7bc96f', '#3e9b3f', '#8a5a2b'],
        rock: ['#b8c0cc', '#8d99ae', '#e8e8e8'],
        bush: ['#e63946', '#2e6b34', '#ff8fb1'],
        build: ['#ffd166', '#ff9f1c', '#fff3d6'],
        hurt: ['#ff5a5a', '#e63946', '#ffb3b3'],
      }[kind] || ['#ffffff'];
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 90;
        fx.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          life: 0.6 + Math.random() * 0.3,
          max: 0.9,
          size: 2 + Math.random() * 3,
          color: colors[i % colors.length],
        });
      }
    },
    floatText(x, y, text, color) {
      fx.texts.push({ x, y, text, color, life: 1.4, max: 1.4 });
    },
    update(dt) {
      for (const pt of fx.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 160 * dt;
        pt.life -= dt;
      }
      fx.particles = fx.particles.filter((pt) => pt.life > 0);
      for (const ft of fx.texts) {
        ft.y -= 26 * dt;
        ft.life -= dt;
      }
      fx.texts = fx.texts.filter((ft) => ft.life > 0);
    },
  };
  return fx;
}

// --- state ---------------------------------------------------------------
function newState(seed) {
  const world = createWorld(seed);
  const player = createPlayer(WORLD_W / 2, WORLD_H / 2 - 40);
  return {
    mode: 'title',
    seed,
    time: 0,
    clock: DAY_LEN * 0.08, // start in the morning
    day: 1,
    wasNight: false,
    frozen: false,
    world,
    player,
    buildings: createBuildings(),
    wolves: createWolves(),
    fx: createFx(),
    toasts: [],
    lights: [],
    nearest: null,
    muted: false,
  };
}

function toast(state, text, color) {
  state.toasts.push({ text, color: color || '#ffffff', life: 4.5 });
  if (state.toasts.length > 3) state.toasts.shift();
}

let state = newState(20261130);

function camera() {
  const p = state.player;
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2)),
  };
}

function startGame() {
  audio.unlock();
  if (state.mode === 'title') {
    state.mode = 'play';
    toast(state, 'Day 1 — gather wood and stone before dusk', '#ffe9a8');
  } else if (state.mode === 'over') {
    state = newState(state.seed + 1);
    state.mode = 'play';
  }
}

function restart() {
  state = newState(state.seed + 1);
  state.mode = 'play';
  toast(state, 'Day 1 — gather wood and stone before dusk', '#ffe9a8');
}

// --- per-frame update ------------------------------------------------------
function update(dt) {
  state.time += dt;
  const p = state.player;

  if (state.mode === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.mouse.clicked) {
      startGame();
    }
    input.endFrame();
    return;
  }
  if (state.mode === 'over') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter')) restart();
    input.endFrame();
    return;
  }
  if (state.mode === 'pause') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) {
      state.mode = 'play';
    }
    input.endFrame();
    return;
  }
  if (state.frozen) {
    // Screenshot scene: render only, the world holds still.
    input.endFrame();
    return;
  }

  // Clock, day rollover, dusk and dawn.
  const prevFrac = (state.clock % DAY_LEN) / DAY_LEN;
  state.clock += dt;
  const frac = (state.clock % DAY_LEN) / DAY_LEN;
  if (state.clock >= DAY_LEN) {
    state.clock -= DAY_LEN;
    state.day += 1;
    audio.dawn();
    toast(state, `Day ${state.day} — you survived the night!`, '#ffd166');
  }
  const isNight = frac >= NIGHT_START;
  if (isNight && !state.wasNight) {
    audio.howl();
    toast(state, 'Night falls — shadow wolves are hunting', '#ff5a5a');
  }
  state.wasNight = isNight;

  // Movement + gathering.
  updatePlayer(p, input, state.world, state.buildings, dt);
  state.world.update(dt);

  if (input.wasPressed('KeyE')) {
    const res = tryGather(p, state.world, state.fx);
    if (res) audio.pickup();
    else audio.chop();
  }
  if (input.mouse.clicked) {
    const cam = camera();
    const wx = input.mouse.clickX + cam.x;
    const wy = input.mouse.clickY + cam.y;
    const node = state.world.nearestNode(wx, wy, 70);
    if (node) {
      const d = Math.hypot(node.x - p.x, node.y - p.y);
      if (d < 110) {
        const res = tryGather(p, state.world, state.fx);
        if (res) audio.pickup();
      }
    }
  }

  // Eating and building.
  if (input.wasPressed('KeyQ')) {
    if (eatBerry(p, state.fx)) audio.eat();
    else audio.denied();
  }
  for (const [code, kind] of [['Digit1', 'campfire'], ['Digit2', 'wall'], ['Digit3', 'torch']]) {
    if (input.wasPressed(code)) {
      const res = tryBuild(kind, p, state.world, state.buildings, state.fx);
      if (res.ok) {
        audio.build();
      } else {
        audio.denied();
        toast(state, res.reason === 'need' ? 'Not enough resources' : 'No room to build here', '#ff9db1');
      }
    }
  }

  // Pause / mute.
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) state.mode = 'pause';
  if (input.wasPressed('KeyM')) {
    state.muted = audio.toggleMute();
    toast(state, state.muted ? 'Sound muted' : 'Sound on', '#b8c0cc');
  }

  // Wolves, vitals, effects.
  updateWolves(state.wolves, p, state.buildings, state.world, isNight, state.day, dt, state.fx);
  for (const w of state.wolves.list) {
    if (w.justBit) {
      if (hurtPlayer(p, WOLF_TOUCH_DAMAGE, w.x, w.y)) audio.hurt();
    }
  }
  updateVitals(p, !isNight, nearCampfire(p, state.buildings), dt);
  state.fx.update(dt);
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);

  // Campfire embers drift up while a fire burns.
  for (const b of state.buildings) {
    if (b.kind === 'campfire' && Math.random() < dt * 6) {
      state.fx.particles.push({
        x: b.x + (Math.random() - 0.5) * 16,
        y: b.y - 18,
        vx: (Math.random() - 0.5) * 12,
        vy: -34 - Math.random() * 22,
        life: 0.9,
        max: 0.9,
        size: 2 + Math.random() * 2,
        color: Math.random() < 0.5 ? '#ff9f1c' : '#ffd166',
      });
    }
  }

  state.nearest = state.world.nearestNode(p.x, p.y, 78);
  state.lights = lightSources(state.buildings, p);

  if (p.dead) {
    state.mode = 'over';
    audio.gameOver();
  }
  input.endFrame();
}

// --- screenshot scenes ------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
if (seedParam) {
  const s = Number(seedParam);
  if (Number.isFinite(s)) state = newState(s);
}
if (shot) {
  const ok = applyShot(state, shot, state.seed);
  if (ok) {
    state.nearest = state.world.nearestNode(state.player.x, state.player.y, 78);
    state.lights = lightSources(state.buildings, state.player);
    state.fx.update(0);
  }
}

// --- loop --------------------------------------------------------------------
let last = performance.now();
let frames = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  renderer.draw(state);
  frames++;
  if (frames === 3) window.__emberReady = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Hooks for automated play-testing.
window.__emberIsle = {
  get state() {
    return state;
  },
  startGame,
  restart,
  camera,
};
