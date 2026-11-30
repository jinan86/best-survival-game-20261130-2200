// Ember Isle — render.js
// Everything drawn on the canvas: the island, the forager, the wolves,
// the buildings, the night lighting, and the HUD in the world's own art.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, WATER_MARGIN, GRASS_MARGIN, DAY_LEN, NIGHT_START, CAMPFIRE_LIGHT, TORCH_LIGHT, BUILDINGS } from './config.js';
import { costText } from './craft.js';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const cam = { x: 0, y: 0 };

  function daylight(dayFrac) {
    // 1 in full day, 0 in deep night, smooth at dawn and dusk.
    if (dayFrac < NIGHT_START - 0.06) return 1;
    if (dayFrac < NIGHT_START + 0.02) {
      const t = (dayFrac - (NIGHT_START - 0.06)) / 0.08;
      return 1 - t;
    }
    if (dayFrac < 0.94) return 0;
    const t = (dayFrac - 0.94) / 0.06;
    return t;
  }

  function skyColor(dayFrac) {
    const d = daylight(dayFrac);
    if (d > 0.95) return '#8fc3e8';
    if (d > 0.4) return '#e8a56b';
    return '#1a2340';
  }

  function drawGround(state) {
    const { world } = state;
    // Deep water around the island.
    ctx.fillStyle = '#2b6cb0';
    ctx.fillRect(cam.x - 40, cam.y - 40, VIEW_W + 80, VIEW_H + 80);
    // Shallow water shimmer.
    ctx.fillStyle = '#3f8fd2';
    ctx.fillRect(cam.x - 40, cam.y - 40, VIEW_W + 80, VIEW_H + 80);
    // Sand ring.
    ctx.fillStyle = '#e8d29a';
    roundRect(WATER_MARGIN - 6, WATER_MARGIN - 6, WORLD_W - 2 * WATER_MARGIN + 12, WORLD_H - 2 * WATER_MARGIN + 12, 90);
    ctx.fill();
    // Grass.
    ctx.fillStyle = '#5da24a';
    roundRect(GRASS_MARGIN, GRASS_MARGIN, WORLD_W - 2 * GRASS_MARGIN, WORLD_H - 2 * GRASS_MARGIN, 70);
    ctx.fill();
    // Grass patches for texture.
    ctx.fillStyle = '#529642';
    for (let i = 0; i < 90; i++) {
      const gx = GRASS_MARGIN + ((i * 137.5) % (WORLD_W - 2 * GRASS_MARGIN));
      const gy = GRASS_MARGIN + ((i * 89.3) % (WORLD_H - 2 * GRASS_MARGIN));
      ctx.beginPath();
      ctx.ellipse(gx, gy, 60 + (i % 5) * 14, 34 + (i % 3) * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pond.
    ctx.fillStyle = '#3f8fd2';
    ctx.beginPath();
    ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6fb2e8';
    ctx.beginPath();
    ctx.ellipse(world.pond.x - 18, world.pond.y - 12, world.pond.rx * 0.7, world.pond.ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    // Decorations.
    for (const d of world.decor) {
      drawDecor(d);
    }
  }

  function drawDecor(d) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(d.s, d.s);
    if (d.kind === 'tuft') {
      ctx.strokeStyle = '#3f7d33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, 0); ctx.lineTo(-6, -9);
      ctx.moveTo(0, 0); ctx.lineTo(0, -11);
      ctx.moveTo(4, 0); ctx.lineTo(6, -9);
      ctx.stroke();
    } else if (d.kind === 'flower') {
      const cols = ['#ff8fb1', '#ffd166', '#f4f1de'];
      ctx.fillStyle = cols[Math.floor(d.hue * 3) % 3];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 4, Math.sin(a) * 4 - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.arc(0, -4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'pebble') {
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'mushroom') {
      ctx.fillStyle = '#f4f1de';
      ctx.fillRect(-2, -4, 4, 7);
      ctx.fillStyle = '#e4572e';
      ctx.beginPath();
      ctx.arc(0, -4, 6, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawNode(n, t) {
    ctx.save();
    ctx.translate(n.x, n.y);
    const sway = Math.sin(t * 1.4 + n.sway) * 0.03;
    ctx.rotate(sway);
    if (n.kind === 'tree') {
      // Trunk, then three canopy blobs; chopped trees shrink.
      const s = 0.55 + (n.hp / n.maxHp) * 0.45;
      ctx.scale(s, s);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-6, -6, 12, 26);
      ctx.fillStyle = '#2f7d32';
      ctx.beginPath(); ctx.arc(0, -26, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3e9b3f';
      ctx.beginPath(); ctx.arc(-16, -12, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -12, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#57b25a';
      ctx.beginPath(); ctx.arc(-6, -34, 12, 0, Math.PI * 2); ctx.fill();
      if (n.hp < n.maxHp) {
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${n.hp}/${n.maxHp}`, 0, -58);
      }
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#8d99ae';
      ctx.beginPath();
      ctx.moveTo(-24, 8); ctx.lineTo(-18, -16); ctx.lineTo(2, -24); ctx.lineTo(22, -10); ctx.lineTo(20, 10); ctx.lineTo(-24, 8);
      ctx.fill();
      ctx.fillStyle = '#b8c0cc';
      ctx.beginPath();
      ctx.moveTo(-14, -8); ctx.lineTo(-4, -18); ctx.lineTo(8, -14); ctx.lineTo(2, -4);
      ctx.fill();
      if (n.hp < n.maxHp) {
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${n.hp}/${n.maxHp}`, 0, -34);
      }
    } else {
      // Berry bush: green mound dotted with red berries while stocked.
      ctx.fillStyle = '#2e6b34';
      ctx.beginPath(); ctx.arc(-12, -6, 15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(10, -8, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -16, 14, 0, Math.PI * 2); ctx.fill();
      if (n.hp > 0) {
        ctx.fillStyle = '#e63946';
        const spots = [[-14, -10], [8, -16], [2, -6], [16, -4], [-4, -20]];
        for (const [bx, by] of spots) {
          ctx.beginPath(); ctx.arc(bx, by, 3.4, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('regrowing…', 0, -34);
      }
    }
    ctx.restore();
  }

  function drawBuilding(b, t, night) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.kind === 'campfire') {
      // Stone ring.
      ctx.fillStyle = '#8d99ae';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 20, Math.sin(a) * 12 - 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Logs.
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(14, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, 4); ctx.lineTo(-14, -6); ctx.stroke();
      // Flame.
      const fl = 1 + Math.sin(t * 9 + b.flame) * 0.15;
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.ellipse(0, -16, 11 * fl, 18 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.ellipse(0, -12, 6 * fl, 11 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'wall') {
      ctx.fillStyle = '#8a5a2b';
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(i * 13 - 5, -30, 10, 44);
        ctx.beginPath();
        ctx.moveTo(i * 13 - 5, -30); ctx.lineTo(i * 13, -38); ctx.lineTo(i * 13 + 5, -30);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-20, -18, 40, 6);
      ctx.fillRect(-20, -2, 40, 6);
    } else {
      // Torch: a post with a burning head.
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-3, -26, 6, 30);
      const fl = 1 + Math.sin(t * 11 + b.flame) * 0.2;
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.ellipse(0, -32, 7 * fl, 11 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.ellipse(0, -29, 3.5 * fl, 6 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer(p, t) {
    ctx.save();
    ctx.translate(p.x, p.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
    // Hurt flash.
    if (p.hurtTimer > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.55;
    // Legs.
    ctx.fillStyle = '#3a506b';
    const legSwing = p.moving ? Math.sin(p.walkPhase) * 5 : 0;
    ctx.fillRect(-9 + legSwing, 4 + bob, 7, 12);
    ctx.fillRect(2 - legSwing, 4 + bob, 7, 12);
    // Body: green tunic.
    ctx.fillStyle = '#2f7d32';
    roundRect(-13, -12 + bob, 26, 20, 7);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-13, -2 + bob, 26, 4); // belt
    // Head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(0, -22 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    // Hair + headband.
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath();
    ctx.arc(0, -24 + bob, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-11, -26 + bob, 22, 3);
    // Eyes look in the facing direction.
    ctx.fillStyle = '#1d3557';
    ctx.beginPath(); ctx.arc(3 * p.face, -22 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7 * p.face, -22 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
    // Swinging arm with a hatchet while gathering.
    if (p.swingTimer > 0) {
      const ang = -0.9 + (1 - p.swingTimer / 0.28) * 1.9;
      ctx.save();
      ctx.translate(10 * p.face, -6 + bob);
      ctx.rotate(ang * p.face);
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14 * p.face, -6); ctx.stroke();
      ctx.fillStyle = '#b8c0cc';
      ctx.beginPath(); ctx.arc(16 * p.face, -8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#f2c89b';
      ctx.beginPath(); ctx.arc(12 * p.face, -4 + bob, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawWolf(w, t) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const run = Math.sin(w.phase) * 3;
    // Body: dark silhouette with a lighter belly.
    ctx.fillStyle = '#23233a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head and ears.
    ctx.beginPath();
    ctx.arc(22, -8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -16); ctx.lineTo(19, -26); ctx.lineTo(23, -15); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, -16); ctx.lineTo(27, -26); ctx.lineTo(30, -15); ctx.fill();
    // Snout.
    ctx.fillStyle = '#17172a';
    ctx.beginPath();
    ctx.ellipse(31, -6, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#23233a';
    ctx.lineWidth = 4;
    for (const lx of [-14, -4, 6, 15]) {
      ctx.beginPath();
      ctx.moveTo(lx, 6);
      ctx.lineTo(lx + (lx % 2 === 0 ? run : -run), 14);
      ctx.stroke();
    }
    // Tail.
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(-32, -10 + run, -30, 2);
    ctx.stroke();
    // Glowing eyes — the thing you see first in the dark.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(24, -10, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(29, -10, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawParticles(fx) {
    for (const pt of fx.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.textAlign = 'center';
    for (const ft of fx.texts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.max, 0, 1);
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = ft.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function drawNight(state, dayFrac) {
    const d = daylight(dayFrac);
    if (d > 0.97) return;
    const darkness = (1 - d) * 0.72;
    // Darkness layer with holes cut for every light source.
    const off = document.createElement('canvas');
    off.width = VIEW_W;
    off.height = VIEW_H;
    const octx = off.getContext('2d');
    octx.fillStyle = `rgba(8,12,38,${darkness})`;
    octx.fillRect(0, 0, VIEW_W, VIEW_H);
    octx.globalCompositeOperation = 'destination-out';
    const lights = state.lights;
    for (const l of lights) {
      const sx = l.x - cam.x;
      const sy = l.y - cam.y;
      const g = octx.createRadialGradient(sx, sy, 10, sx, sy, l.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(sx, sy, l.r, 0, Math.PI * 2);
      octx.fill();
    }
    // The player always carries a little lantern glow.
    const px = state.player.x - cam.x;
    const py = state.player.y - cam.y;
    const pg = octx.createRadialGradient(px, py, 5, px, py, 90);
    pg.addColorStop(0, 'rgba(0,0,0,0.9)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = pg;
    octx.beginPath();
    octx.arc(px, py, 90, 0, Math.PI * 2);
    octx.fill();
    ctx.drawImage(off, 0, 0);
    // Warm tint inside the firelight.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const sx = l.x - cam.x;
      const sy = l.y - cam.y;
      const g = ctx.createRadialGradient(sx, sy, 5, sx, sy, l.r * 0.7);
      g.addColorStop(0, 'rgba(255,170,60,0.16)');
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, l.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Stars + fireflies when it is properly dark.
    if (d < 0.25) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 60; i++) {
        const sx = (i * 211.7) % VIEW_W;
        const sy = (i * 97.3) % 220;
        ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(state.time * 0.7 + i));
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
      ctx.save();
      for (let i = 0; i < 14; i++) {
        const fx = (Math.sin(state.time * 0.5 + i * 2.4) * 0.5 + 0.5) * VIEW_W;
        const fy = 260 + (Math.cos(state.time * 0.4 + i * 1.7) * 0.5 + 0.5) * 300;
        ctx.fillStyle = '#d8ff7a';
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 2 + i));
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function bar(x, y, w, h, frac, fill, label) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    roundRect(x - 6, y - 6, w + 12, h + 26, 10);
    ctx.fill();
    ctx.fillStyle = '#1d2436';
    roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = fill;
    if (frac > 0) {
      roundRect(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${label} ${Math.ceil(frac * 100)}`, x, y + h + 15);
    ctx.restore();
  }

  function drawHUD(state) {
    const p = state.player;
    const dayFrac = (state.clock % DAY_LEN) / DAY_LEN;
    // Top-left: health + hunger.
    bar(24, 22, 240, 16, p.health / 100, p.health > 30 ? '#e63946' : '#ff5a5a', 'Health');
    bar(24, 66, 240, 16, p.hunger / 100, '#ff9f1c', 'Hunger');
    // Top-right: day + clock dial.
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    roundRect(VIEW_W - 216, 16, 192, 64, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Day ${state.day}`, VIEW_W - 200, 40);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = dayFrac < NIGHT_START ? '#ffe9a8' : '#9db8ff';
    ctx.fillText(dayFrac < NIGHT_START ? 'Daytime' : 'Night', VIEW_W - 200, 62);
    // Sun/moon dial.
    const cx = VIEW_W - 44;
    const cy = 48;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    const ang = -Math.PI / 2 + dayFrac * Math.PI * 2;
    const dotX = cx + Math.cos(ang) * 14;
    const dotY = cy + Math.sin(ang) * 14;
    ctx.fillStyle = dayFrac < NIGHT_START ? '#ffd166' : '#dfe6ff';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Bottom-left: inventory.
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    roundRect(24, VIEW_H - 96, 300, 72, 10);
    ctx.fill();
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Inventory', 38, VIEW_H - 70);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`Wood ${p.inv.wood}    Stone ${p.inv.stone}    Berry ${p.inv.berry}`, 38, VIEW_H - 44);
    ctx.fillStyle = '#b8c0cc';
    ctx.font = '12px sans-serif';
    ctx.fillText(`Built: Fire ${p.built.campfire}   Wall ${p.built.wall}   Torch ${p.built.torch}    -    Days survived: ${state.day - 1}`, 38, VIEW_H - 26);
    ctx.restore();
    // Bottom-center: build menu.
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    const menuItems = ['campfire', 'wall', 'torch'].map((kind) => {
      const c = BUILDINGS[kind];
      return `[${c.key}] ${c.name} (${costText(kind)})`;
    });
    const menuGap = 26;
    const menuW = menuItems.reduce((w, t) => w + ctx.measureText(t).width, 0) + menuGap * (menuItems.length - 1) + 28;
    roundRect((VIEW_W - menuW) / 2, VIEW_H - 56, menuW, 40, 10);
    ctx.fill();
    let bx = (VIEW_W - menuW) / 2 + 14;
    for (let i = 0; i < menuItems.length; i++) {
      const kind = ['campfire', 'wall', 'torch'][i];
      const c = BUILDINGS[kind];
      const afford = p.inv.wood >= c.wood && p.inv.stone >= c.stone;
      ctx.fillStyle = afford ? '#ffffff' : '#8a8f9e';
      ctx.fillText(menuItems[i], bx, VIEW_H - 31);
      bx += ctx.measureText(menuItems[i]).width + menuGap;
    }
    ctx.restore();
    // Interaction hint near the player.
    const near = state.nearest;
    if (near && state.mode === 'play') {
      const label = near.kind === 'tree' ? 'Chop tree [E]' : near.kind === 'rock' ? 'Mine rock [E]' : 'Pick berries [E]';
      ctx.save();
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      const tx = p.x - cam.x;
      const ty = p.y - cam.y - 52;
      const w = ctx.measureText(label).width + 22;
      ctx.fillStyle = 'rgba(10,14,24,0.78)';
      roundRect(tx - w / 2, ty - 20, w, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(label, tx, ty - 2);
      ctx.restore();
    }
    // Toasts.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px sans-serif';
    state.toasts.forEach((toast, i) => {
      ctx.globalAlpha = clamp(toast.life / 1.2, 0, 1);
      ctx.fillStyle = 'rgba(10,14,24,0.78)';
      const w = ctx.measureText(toast.text).width + 28;
      roundRect(VIEW_W / 2 - w / 2, 96 + i * 34, w, 28, 8);
      ctx.fill();
      ctx.fillStyle = toast.color || '#ffffff';
      ctx.fillText(toast.text, VIEW_W / 2, 96 + i * 34 + 19);
    });
    ctx.restore();
    // Low-health vignette.
    if (p.health < 30 && !p.dead) {
      const pulse = 0.18 + 0.1 * Math.sin(state.time * 5);
      const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75);
      g.addColorStop(0, 'rgba(200,0,0,0)');
      g.addColorStop(1, `rgba(200,0,0,${pulse})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  function overlayPanel(title, lines, foot) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,12,26,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(16,22,40,0.94)';
    roundRect(VIEW_W / 2 - 330, VIEW_H / 2 - 190, 660, 380, 18);
    ctx.fill();
    ctx.strokeStyle = '#ff9f1c';
    ctx.lineWidth = 2;
    roundRect(VIEW_W / 2 - 330, VIEW_H / 2 - 190, 660, 380, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 118);
    ctx.fillStyle = '#ffffff';
    ctx.font = '17px sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, VIEW_W / 2, VIEW_H / 2 - 66 + i * 30);
    });
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(foot, VIEW_W / 2, VIEW_H / 2 + 138);
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  return {
    draw(state) {
      const p = state.player;
      cam.x = clamp(p.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
      cam.y = clamp(p.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      // Sky tint behind the world edges.
      ctx.fillStyle = skyColor((state.clock % DAY_LEN) / DAY_LEN);
      ctx.fillRect(cam.x - 60, cam.y - 60, VIEW_W + 120, VIEW_H + 120);
      drawGround(state);
      // Clouds drift over the island.
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (const c of state.world.clouds) {
        ctx.globalAlpha = c.alpha * 0.5;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 90 * c.scale, 26 * c.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(c.x + 50 * c.scale, c.y + 8, 60 * c.scale, 20 * c.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // Draw in depth order: sort by y so nearer things overlap.
      const drawables = [];
      for (const n of state.world.nodes) if (n.hp > 0 || n.kind === 'bush') drawables.push({ y: n.y, fn: () => drawNode(n, state.time) });
      for (const b of state.buildings) drawables.push({ y: b.y, fn: () => drawBuilding(b, state.time, true) });
      for (const w of state.wolves.list) drawables.push({ y: w.y, fn: () => drawWolf(w, state.time) });
      drawables.push({ y: p.y, fn: () => drawPlayer(p, state.time) });
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.fn();
      drawParticles(state.fx);
      ctx.restore();

      drawNight(state, (state.clock % DAY_LEN) / DAY_LEN);
      drawHUD(state);

      if (state.mode === 'title') {
        overlayPanel('EMBER ISLE', [
          'A lone forager. One island. Every night, the wolves come.',
          '',
          'WASD / Arrows — move      E or Click — gather wood, stone, berries',
          'Q — eat a berry      1 / 2 / 3 — build campfire / palisade / torch',
          'P — pause      M — mute',
          '',
          'Gather by day. Build before dusk. The fire keeps the dark away.',
          'Eat berries or your hunger will eat you.',
        ], 'Press ENTER or click to begin');
      } else if (state.mode === 'pause') {
        overlayPanel('PAUSED', [
          `Day ${state.day} — ${state.player.built.campfire} campfires, ${state.player.built.wall} palisades`,
          '',
          'The island waits for you.',
        ], 'Press P or ENTER to keep surviving');
      } else if (state.mode === 'over') {
        overlayPanel('THE ISLE CLAIMS YOU', [
          `You survived ${state.day - 1} day${state.day - 1 === 1 ? '' : 's'} on Ember Isle.`,
          `Wood ${state.player.inv.wood} · Stone ${state.player.inv.stone} · Berry ${state.player.inv.berry}`,
          `Built: ${state.player.built.campfire} campfires, ${state.player.built.wall} palisades, ${state.player.built.torch} torches.`,
          '',
          'The fire dies. The wolves feast. Dawn comes without you.',
        ], 'Press R to try again');
      }
    },
  };
}
