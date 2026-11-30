// Ember Isle — player.js
// The forager: movement, gathering, eating, health and hunger.

import {
  PLAYER_SPEED,
  PLAYER_RADIUS,
  GATHER_RANGE,
  GATHER_COOLDOWN,
  HUNGER_DRAIN,
  STARVE_DAMAGE,
  DAY_REGEN,
  CAMPFIRE_HEAL,
  CAMPFIRE_HEAL_RANGE,
  BERRY_FOOD,
  BERRY_HEAL,
  START,
} from './config.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    face: 1, // -1 left, 1 right
    walkPhase: 0,
    moving: false,
    health: START.health,
    hunger: START.hunger,
    inv: { wood: START.wood, stone: START.stone, berry: START.berry },
    built: { campfire: 0, wall: 0, torch: 0 },
    gatherTimer: 0,
    hurtTimer: 0,
    swingTimer: 0,
    swingTarget: null,
    dead: false,
  };
}

function clamp01(v) {
  return Math.max(0, Math.min(100, v));
}

// Move the player with the input axis, colliding with the world.
export function updatePlayer(p, input, world, buildings, dt) {
  if (p.dead) return;
  const a = input.axis();
  p.moving = a.x !== 0 || a.y !== 0;
  if (a.x !== 0) p.face = a.x > 0 ? 1 : -1;
  p.vx = a.x * PLAYER_SPEED;
  p.vy = a.y * PLAYER_SPEED;
  let nx = p.x + p.vx * dt;
  let ny = p.y + p.vy * dt;
  if (p.moving) p.walkPhase += dt * 11;

  // Keep inside walkable grass; slide along the edge when blocked.
  if (world.walkable(nx, p.y)) p.x = nx;
  if (world.walkable(p.x, ny)) p.y = ny;
  const pushed = world.collide(p.x, p.y, PLAYER_RADIUS);
  p.x = pushed.x;
  p.y = pushed.y;

  // Buildings are solid circles too.
  for (const b of buildings) {
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const min = b.radius + PLAYER_RADIUS - 4;
    if (d > 0 && d < min) {
      p.x = b.x + (dx / d) * min;
      p.y = b.y + (dy / d) * min;
    }
  }

  p.gatherTimer = Math.max(0, p.gatherTimer - dt);
  p.swingTimer = Math.max(0, p.swingTimer - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
}

// Try to gather the nearest node. Returns a result object for feedback.
export function tryGather(p, world, fx) {
  if (p.dead || p.gatherTimer > 0) return null;
  const node = world.nearestNode(p.x, p.y, GATHER_RANGE);
  if (!node) return null;
  p.gatherTimer = GATHER_COOLDOWN;
  p.swingTimer = 0.28;
  p.swingTarget = node;
  node.hp -= 1;
  let gain = null;
  if (node.kind === 'tree') {
    p.inv.wood += 1;
    gain = { item: 'wood', label: '+1 Wood' };
  } else if (node.kind === 'rock') {
    p.inv.stone += 1;
    gain = { item: 'stone', label: '+1 Stone' };
  } else {
    p.inv.berry += 1;
    gain = { item: 'berry', label: '+1 Berry' };
  }
  fx.burst(node.x, node.y - 20, node.kind);
  fx.floatText(node.x, node.y - 46, gain.label, '#ffe9a8');
  return { node, gain };
}

// Eat one berry: restores hunger and a little health.
export function eatBerry(p, fx) {
  if (p.dead || p.inv.berry <= 0) return false;
  p.inv.berry -= 1;
  p.hunger = clamp01(p.hunger + BERRY_FOOD);
  p.health = clamp01(p.health + BERRY_HEAL);
  fx.floatText(p.x, p.y - 52, `+${BERRY_FOOD} Hunger`, '#ff9db1');
  return true;
}

// Hunger, starvation and passive healing, once per frame.
export function updateVitals(p, isDay, nearFire, dt) {
  if (p.dead) return;
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) {
    p.health -= STARVE_DAMAGE * dt;
  } else if (isDay && p.hunger > 50) {
    p.health = Math.min(100, p.health + DAY_REGEN * dt);
  }
  if (nearFire) {
    p.health = Math.min(100, p.health + CAMPFIRE_HEAL * dt);
  }
  if (p.health <= 0) {
    p.health = 0;
    p.dead = true;
  }
}

export function hurtPlayer(p, amount, fromX, fromY) {
  if (p.dead || p.hurtTimer > 0) return false;
  p.health = Math.max(0, p.health - amount);
  p.hurtTimer = 0.9;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  p.x += (dx / d) * 26;
  p.y += (dy / d) * 26;
  if (p.health <= 0) p.dead = true;
  return true;
}

export function nearCampfire(p, buildings) {
  for (const b of buildings) {
    if (b.kind !== 'campfire') continue;
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    if (dx * dx + dy * dy < CAMPFIRE_HEAL_RANGE * CAMPFIRE_HEAL_RANGE) return true;
  }
  return false;
}
