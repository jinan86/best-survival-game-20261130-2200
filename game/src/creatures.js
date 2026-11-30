// Ember Isle — creatures.js
// Shadow wolves: the night threat. They spawn at dusk on the island's
// edge, hunt the player, and will not step into campfire light.

import { WOLF_SPEED, WOLF_TOUCH_DAMAGE, WOLF_TOUCH_COOLDOWN, WOLF_LIGHT_REPEL, WORLD_W, WORLD_H, GRASS_MARGIN } from './config.js';
import { mulberry32, range } from './random.js';

export function createWolves() {
  return { list: [], spawnTimer: 0, rng: mulberry32(0x9e3779b9) };
}

function lightAt(x, y, buildings) {
  // Strongest light radius covering this point, 0 when in the dark.
  let best = 0;
  for (const b of buildings) {
    const r = b.kind === 'campfire' ? 235 : b.kind === 'torch' ? 140 : 0;
    if (r === 0) continue;
    const dx = x - b.x;
    const dy = y - b.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < r) best = Math.max(best, r - d);
  }
  return best;
}

export function spawnWolf(wolves, day, world) {
  const rng = wolves.rng;
  // Spawn on a random island edge, outside the player's view if possible.
  const side = Math.floor(rng() * 4);
  let x;
  let y;
  if (side === 0) { x = range(rng, GRASS_MARGIN, WORLD_W - GRASS_MARGIN); y = GRASS_MARGIN + 20; }
  else if (side === 1) { x = range(rng, GRASS_MARGIN, WORLD_W - GRASS_MARGIN); y = WORLD_H - GRASS_MARGIN - 20; }
  else if (side === 2) { x = GRASS_MARGIN + 20; y = range(rng, GRASS_MARGIN, WORLD_H - GRASS_MARGIN); }
  else { x = WORLD_W - GRASS_MARGIN - 20; y = range(rng, GRASS_MARGIN, WORLD_H - GRASS_MARGIN); }
  wolves.list.push({
    x, y,
    hp: 1,
    speed: WOLF_SPEED + Math.min(40, day * 6) + range(rng, -12, 12),
    phase: rng() * Math.PI * 2,
    touchTimer: 0,
    state: 'hunt', // hunt | circle | flee
    fleeTimer: 0,
  });
}

export function updateWolves(wolves, player, buildings, world, isNight, day, dt, fx) {
  const list = wolves.list;
  if (isNight) {
    const want = Math.min(2 + day, 5);
    wolves.spawnTimer -= dt;
    if (list.length < want && wolves.spawnTimer <= 0) {
      spawnWolf(wolves, day, world);
      wolves.spawnTimer = 9;
    }
  }
  for (let i = list.length - 1; i >= 0; i--) {
    const w = list[i];
    w.phase += dt * 9;
    w.touchTimer = Math.max(0, w.touchTimer - dt);
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const glow = lightAt(w.x, w.y, buildings);

    if (!isNight) {
      // Dawn: the wolves melt away from the island.
      w.state = 'flee';
      w.fleeTimer += dt;
      const ex = w.x - WORLD_W / 2;
      const ey = w.y - WORLD_H / 2;
      const ed = Math.max(1, Math.sqrt(ex * ex + ey * ey));
      w.x += (ex / ed) * w.speed * 1.3 * dt;
      w.y += (ey / ed) * w.speed * 1.3 * dt;
      if (w.fleeTimer > 2.5) list.splice(i, 1);
      continue;
    }

    if (glow > 0 && dist > WOLF_LIGHT_REPEL * 0.55) {
      // Firelight holds them back: they pace around the edge of the glow.
      w.state = 'circle';
      const tx = player.x + (dx / dist) * -0; // orbit: perpendicular drift
      const px = -dy / dist;
      const py = dx / dist;
      const toward = dist > WOLF_LIGHT_REPEL ? 1 : -1;
      w.x += (dx / dist) * toward * w.speed * 0.55 * dt + px * w.speed * 0.5 * dt;
      w.y += (dy / dist) * toward * w.speed * 0.55 * dt + py * w.speed * 0.5 * dt;
      void tx;
    } else {
      w.state = 'hunt';
      w.x += (dx / dist) * w.speed * dt;
      w.y += (dy / dist) * w.speed * dt;
    }

    if (dist < 40 && w.touchTimer <= 0 && !player.dead) {
      w.touchTimer = WOLF_TOUCH_COOLDOWN;
      fx.floatText(player.x, player.y - 56, `-${WOLF_TOUCH_DAMAGE} HP`, '#ff5a5a');
      fx.burst(player.x, player.y, 'hurt');
      // The damage itself is applied by main.js through hurtPlayer.
      w.justBit = true;
    } else {
      w.justBit = false;
    }
  }
}
