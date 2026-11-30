// Ember Isle — shots.js
// Deterministic screenshot scenes (?shot=start|gather|build|night).
// Each scene sets the clock, the player's kit and the island's state so
// headless Chromium captures a real render of the game at its best.

import { DAY_LEN, NIGHT_START, WORLD_W, WORLD_H, GRASS_MARGIN } from './config.js';
import { mulberry32, range } from './random.js';

export const SHOT_NAMES = ['start', 'gather', 'build', 'night'];

function placeNear(player, world, kind, dx, dy) {
  // Find the node of this kind nearest the island's centre and stand
  // the player beside it, so the shot frames the island, not its edge.
  let best = null;
  let bd = Infinity;
  for (const n of world.nodes) {
    if (n.kind !== kind) continue;
    const d = Math.hypot(n.x - WORLD_W / 2, n.y - WORLD_H / 2);
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  if (!best) return;
  player.x = best.x + dx;
  player.y = best.y + dy;
  return best;
}

export function applyShot(state, name, seed) {
  const { player, world } = state;
  const rng = mulberry32(seed ^ 0x51ab);
  state.frozen = true; // the clock does not advance in a screenshot scene
  state.mode = 'play';
  state.toasts.length = 0;

  if (name === 'start') {
    // Bright morning, the forager at the island's heart, trees all around.
    state.clock = DAY_LEN * 0.10;
    state.day = 1;
    player.x = WORLD_W / 2;
    player.y = WORLD_H / 2 - 40;
    player.inv = { wood: 2, stone: 1, berry: 2 };
    player.health = 100;
    player.hunger = 92;
    placeNear(player, world, 'tree', -70, 60);
    state.toasts.push({ text: 'Day 1 — gather wood and stone before dusk', color: '#ffe9a8', life: 99, max: 99 });
  } else if (name === 'gather') {
    // Mid-afternoon, mid-gather: a berry bush being picked, wood in hand.
    state.clock = DAY_LEN * 0.30;
    state.day = 1;
    player.inv = { wood: 6, stone: 4, berry: 3 };
    player.health = 96;
    player.hunger = 78;
    const bush = placeNear(player, world, 'bush', -64, 52);
    if (bush) {
      bush.hp = 1;
      player.swingTimer = 0.2;
      player.swingTarget = bush;
      state.fx.floatText(bush.x, bush.y - 46, '+1 Berry', '#ffe9a8');
      state.fx.burst(bush.x, bush.y - 20, 'bush');
    }
    const tree = world.nodes.find((n) => n.kind === 'tree' && n !== bush);
    if (tree) tree.hp = 2;
    state.toasts.push({ text: 'Berries gathered — press Q to eat when hungry', color: '#ff9db1', life: 99, max: 99 });
  } else if (name === 'build') {
    // Dusk: a campfire ringed by palisades and a torch, the day's work done.
    state.clock = DAY_LEN * (NIGHT_START - 0.04);
    state.day = 1;
    player.x = WORLD_W / 2;
    player.y = WORLD_H / 2;
    player.inv = { wood: 4, stone: 2, berry: 5 };
    player.health = 100;
    player.hunger = 71;
    player.built = { campfire: 1, wall: 2, torch: 1 };
    const cx = player.x;
    const cy = player.y;
    state.buildings.length = 0;
    state.buildings.push(
      { kind: 'campfire', x: cx + 90, y: cy + 40, radius: 26, born: 0, flame: 1.2 },
      { kind: 'wall', x: cx - 90, y: cy + 10, radius: 22, born: 0, flame: 0 },
      { kind: 'wall', x: cx - 90, y: cy + 90, radius: 22, born: 0, flame: 0 },
      { kind: 'torch', x: cx + 170, y: cy - 60, radius: 14, born: 0, flame: 3.1 },
    );
    state.fx.burst(cx + 90, cy + 20, 'build');
    state.toasts.push({ text: 'Campfire lit — the dark is coming. Stay in the light!', color: '#ffd166', life: 99, max: 99 });
  } else if (name === 'night') {
    // Deep night: wolves pacing at the edge of the campfire's glow.
    state.clock = DAY_LEN * 0.74;
    state.day = 2;
    player.x = WORLD_W / 2;
    player.y = WORLD_H / 2;
    player.inv = { wood: 3, stone: 1, berry: 2 };
    player.health = 82;
    player.hunger = 61;
    player.built = { campfire: 1, wall: 1, torch: 1 };
    const cx = player.x;
    const cy = player.y;
    state.buildings.length = 0;
    state.buildings.push(
      { kind: 'campfire', x: cx + 80, y: cy + 50, radius: 26, born: 0, flame: 0.7 },
      { kind: 'torch', x: cx - 120, y: cy - 80, radius: 14, born: 0, flame: 2.2 },
      { kind: 'wall', x: cx - 110, y: cy + 70, radius: 22, born: 0, flame: 0 },
    );
    state.wolves.list.length = 0;
    const spots = [
      [cx + 300, cy - 90],
      [cx - 290, cy + 30],
      [cx + 240, cy + 190],
    ];
    for (const [wx, wy] of spots) {
      state.wolves.list.push({ x: wx, y: wy, hp: 1, speed: 185, phase: rng() * 6, touchTimer: 0, state: 'circle', fleeTimer: 0 });
    }
    state.toasts.push({ text: 'Shadow wolves hunt at night — firelight holds them back', color: '#ff5a5a', life: 99, max: 99 });
  } else {
    state.frozen = false;
    return false;
  }
  state.lights = null; // recomputed every frame in main.js
  return true;
}
