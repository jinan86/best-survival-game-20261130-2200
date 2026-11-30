// Ember Isle — craft.js
// Building: campfires, palisades and torches, placed in front of the
// player from gathered wood and stone.

import { BUILDINGS } from './config.js';

export function createBuildings() {
  return [];
}

export function canAfford(inv, kind) {
  const c = BUILDINGS[kind];
  return inv.wood >= c.wood && inv.stone >= c.stone && inv.berry >= c.berry;
}

export function costText(kind) {
  const c = BUILDINGS[kind];
  const parts = [];
  if (c.wood) parts.push(`${c.wood} wood`);
  if (c.stone) parts.push(`${c.stone} stone`);
  if (c.berry) parts.push(`${c.berry} berry`);
  return parts.join(' + ');
}

// Place a building 56px in front of the player, snapped to a 32px grid.
// Returns the building, or null when the spot is blocked / unaffordable.
export function tryBuild(kind, player, world, buildings, fx) {
  const c = BUILDINGS[kind];
  if (!canAfford(player.inv, kind)) return { ok: false, reason: 'need' };
  const gx = Math.round((player.x + player.face * 64) / 32) * 32;
  const gy = Math.round((player.y + 30) / 32) * 32;
  if (!world.walkable(gx, gy)) return { ok: false, reason: 'spot' };
  for (const b of buildings) {
    const dx = b.x - gx;
    const dy = b.y - gy;
    if (dx * dx + dy * dy < (b.radius + c.radius) * (b.radius + c.radius)) {
      return { ok: false, reason: 'spot' };
    }
  }
  for (const n of world.nodes) {
    if (n.hp <= 0) continue;
    const dx = n.x - gx;
    const dy = n.y - gy;
    if (dx * dx + dy * dy < 48 * 48) return { ok: false, reason: 'spot' };
  }
  player.inv.wood -= c.wood;
  player.inv.stone -= c.stone;
  player.inv.berry -= c.berry;
  const b = { kind, x: gx, y: gy, radius: c.radius, born: 0, flame: Math.random() * 10 };
  buildings.push(b);
  player.built[kind] += 1;
  fx.burst(gx, gy - 10, 'build');
  fx.floatText(gx, gy - 44, c.name + ' built!', '#ffe9a8');
  return { ok: true, building: b };
}

// Light sources for the night renderer: campfires and torches.
export function lightSources(buildings, player) {
  const out = [];
  for (const b of buildings) {
    if (b.kind === 'campfire') out.push({ x: b.x, y: b.y - 6, r: 235 });
    if (b.kind === 'torch') out.push({ x: b.x, y: b.y - 14, r: 140 });
  }
  return out;
}
