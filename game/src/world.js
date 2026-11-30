// Ember Isle — world.js
// Generates the island: grass, sand, water, trees, rocks, berry bushes
// and decoration. Resources are the things the player gathers.

import { WORLD_W, WORLD_H, GRASS_MARGIN, WATER_MARGIN } from './config.js';
import { mulberry32, range, intRange, pick } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const nodes = [];
  const decor = [];
  const clouds = [];

  function farFromOthers(x, y, min) {
    for (const n of nodes) {
      const dx = n.x - x;
      const dy = n.y - y;
      if (dx * dx + dy * dy < min * min) return false;
    }
    return true;
  }

  function scatter(kind, count, minGap) {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const x = range(rng, GRASS_MARGIN + 60, WORLD_W - GRASS_MARGIN - 60);
      const y = range(rng, GRASS_MARGIN + 60, WORLD_H - GRASS_MARGIN - 60);
      if (!farFromOthers(x, y, minGap)) continue;
      const node = { kind, x, y, hp: kind === 'bush' ? 2 : 3, maxHp: kind === 'bush' ? 2 : 3, sway: rng() * Math.PI * 2, regrow: 0 };
      nodes.push(node);
      placed++;
    }
  }

  scatter('tree', 34, 95);
  scatter('rock', 20, 110);
  scatter('bush', 18, 120);

  // Grass tufts, flowers and pebbles: pure decoration.
  for (let i = 0; i < 260; i++) {
    decor.push({
      kind: pick(rng, ['tuft', 'tuft', 'tuft', 'flower', 'pebble', 'mushroom']),
      x: range(rng, GRASS_MARGIN, WORLD_W - GRASS_MARGIN),
      y: range(rng, GRASS_MARGIN, WORLD_H - GRASS_MARGIN),
      s: range(rng, 0.7, 1.4),
      hue: rng(),
    });
  }

  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: rng() * WORLD_W,
      y: range(rng, 60, WORLD_H - 200),
      speed: range(rng, 6, 16),
      scale: range(rng, 0.8, 1.8),
      alpha: range(rng, 0.5, 0.85),
    });
  }

  // A small pond in the south-west, drawn as water inside the grass.
  const pond = { x: WORLD_W * 0.22, y: WORLD_H * 0.72, rx: 150, ry: 95 };

  return {
    nodes,
    decor,
    clouds,
    pond,
    seed,
    // Nearest gatherable node within range of a point, or null.
    nearestNode(x, y, maxDist) {
      let best = null;
      let bestD = maxDist;
      for (const n of nodes) {
        if (n.hp <= 0) continue;
        const dx = n.x - x;
        const dy = n.y - y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < bestD) {
          bestD = d;
          best = n;
        }
      }
      return best;
    },
    // Is a point walkable? Grass only: not in the water ring, not in the pond.
    walkable(x, y) {
      if (x < GRASS_MARGIN || x > WORLD_W - GRASS_MARGIN) return false;
      if (y < GRASS_MARGIN || y > WORLD_H - GRASS_MARGIN) return false;
      const px = (x - pond.x) / pond.rx;
      const py = (y - pond.y) / pond.ry;
      if (px * px + py * py < 1) return false;
      return true;
    },
    // Circle-vs-node collision push-out for the player.
    collide(px, py, radius) {
      let x = px;
      let y = py;
      for (const n of nodes) {
        if (n.hp <= 0) continue;
        const solid = n.kind === 'tree' ? 20 : n.kind === 'rock' ? 24 : 16;
        const dx = x - n.x;
        const dy = y - n.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        const min = solid + radius;
        if (d > 0 && d < min) {
          x = n.x + (dx / d) * min;
          y = n.y + (dy / d) * min;
        }
      }
      return { x, y };
    },
    // Bushes grow their berries back after a while.
    update(dt) {
      for (const n of nodes) {
        if (n.kind === 'bush' && n.hp <= 0) {
          n.regrow += dt;
          if (n.regrow > 45) {
            n.hp = n.maxHp;
            n.regrow = 0;
          }
        }
      }
      for (const c of clouds) {
        c.x += c.speed * dt;
        if (c.x - 200 > WORLD_W) c.x = -200;
      }
    },
  };
}

// Where a resource node sits relative to the island, for the mini-map dots.
export function inWater(x, y) {
  if (x < WATER_MARGIN || x > WORLD_W - WATER_MARGIN) return true;
  if (y < WATER_MARGIN || y > WORLD_H - WATER_MARGIN) return true;
  return false;
}
