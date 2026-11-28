// Gobble Dash — the scrolling world: parallax sky, hills, farm props and the
// obstacle spawner that paces each stage. The world scrolls; the turkey stays.
import { VIEW_W, VIEW_H, GROUND_Y, STAGES, PALETTE as P } from './config.js';
import { drawBarn, drawTree, drawCloud, drawSun } from './art.js';

// One obstacle in the world. x is world-space; kind decides its drawing and
// its hitbox. oven carries a fire cycle; knife carries a flight height.
export class Obstacle {
  constructor(kind, x, opts = {}) {
    this.kind = kind;
    this.x = x;
    this.passed = false;
    this.hit = false;
    this.firePhase = opts.firePhase ?? Math.random() * Math.PI * 2;
    this.flyY = opts.flyY ?? 0;
    this.spin = opts.spin ?? 0;
    this.w = Obstacle.width(kind);
    this.h = Obstacle.height(kind);
  }

  static width(kind) {
    return { fence: 46, haybale: 68, knife: 86, oven: 68, branch: 92, puddle: 84 }[kind] || 50;
  }

  static height(kind) {
    return { fence: 52, haybale: 64, knife: 14, oven: 58, branch: 40, puddle: 10 }[kind] || 50;
  }

  // Hitbox in screen space, given the world's scroll offset.
  box(scrollX) {
    const sx = this.x - scrollX;
    if (this.kind === 'knife') {
      return { x: sx - 43, y: this.flyY - 7, w: 86, h: 14 };
    }
    if (this.kind === 'branch') {
      return { x: sx - 46, y: GROUND_Y - 96, w: 92, h: 44 };
    }
    if (this.kind === 'oven') {
      return { x: sx - 34, y: GROUND_Y - 58 - 96, w: 68, h: 154 };
    }
    if (this.kind === 'puddle') {
      return { x: sx - 42, y: GROUND_Y - 8, w: 84, h: 12 };
    }
    return { x: sx - this.w / 2, y: GROUND_Y - this.h, w: this.w, h: this.h };
  }

  // The oven's flame is dangerous only while the jet is up.
  ovenHot(time) {
    const cycle = (Math.sin(time * 1.6 + this.firePhase) + 1) / 2;
    return cycle > 0.45 ? cycle : 0;
  }
}

export class World {
  constructor() {
    this.scrollX = 0;
    this.obstacles = [];
    this.pickups = [];
    this.nextSpawnX = 900;
    this.nextPickupX = 700;
    this.leafTimer = 0;
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      this.clouds.push({ x: Math.random() * VIEW_W, y: 50 + Math.random() * 130, s: 0.6 + Math.random() * 0.9, v: 8 + Math.random() * 14 });
    }
    // Fixed farm props placed along the run (world-space x).
    this.props = [
      { kind: 'barn', x: 150 },
      { kind: 'tree', x: 620, s: 1.1, hue: 0 },
      { kind: 'tree', x: 1150, s: 0.85, hue: 1 },
      { kind: 'tree', x: 1900, s: 1.2, hue: 1 },
      { kind: 'barn', x: 2600, s: 0.8 },
      { kind: 'tree', x: 3400, s: 1.0, hue: 0 },
      { kind: 'tree', x: 4200, s: 1.15, hue: 1 },
      { kind: 'tree', x: 5100, s: 0.9, hue: 0 },
      { kind: 'barn', x: 5900, s: 0.9 },
      { kind: 'tree', x: 6700, s: 1.2, hue: 1 },
      { kind: 'tree', x: 7400, s: 1.0, hue: 0 },
      { kind: 'tree', x: 8100, s: 1.1, hue: 1 },
    ];
  }

  stageAt(distance) {
    return STAGES.find((s) => distance >= s.from && distance < s.to) || STAGES[STAGES.length - 1];
  }

  reset() {
    this.scrollX = 0;
    this.obstacles = [];
    this.pickups = [];
    this.nextSpawnX = 1000;
    this.nextPickupX = 780;
  }

  update(dt, speed, distance, time, onLeaf) {
    this.scrollX += speed * dt;
    const stage = this.stageAt(distance);
    // Spawn obstacles ahead of the screen.
    const ahead = this.scrollX + VIEW_W + 300;
    while (this.nextSpawnX < ahead) {
      const kind = stage.hazards[Math.floor(Math.random() * stage.hazards.length)];
      const opts = {};
      if (kind === 'knife') {
        // Knives fly at jump-apex height (stay low) or just above a slide
        // (slide under) — never at a height both moves fail.
        opts.flyY = Math.random() < 0.5 ? GROUND_Y - 108 : GROUND_Y - 40;
      }
      this.obstacles.push(new Obstacle(kind, this.nextSpawnX, opts));
      const [lo, hi] = stage.spawnGap;
      this.nextSpawnX += lo + Math.random() * (hi - lo);
      // Knives sometimes fly in pairs.
      if (kind === 'knife' && Math.random() < 0.3) {
        this.obstacles.push(new Obstacle('knife', this.nextSpawnX + 90, {
          flyY: opts.flyY === GROUND_Y - 108 ? GROUND_Y - 40 : GROUND_Y - 108,
        }));
        this.nextSpawnX += 260;
      }
    }
    // Spawn pickups: corn lines and the occasional golden feather.
    while (this.nextPickupX < ahead) {
      if (Math.random() < 0.16) {
        this.pickups.push({ kind: 'feather', x: this.nextPickupX, taken: false });
      } else {
        const n = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < n; i++) {
          this.pickups.push({ kind: 'corn', x: this.nextPickupX + i * 56, taken: false, y: GROUND_Y - 96 });
        }
      }
      this.nextPickupX += 520 + Math.random() * 520;
    }
    // Falling leaves, ambient.
    this.leafTimer -= dt;
    if (this.leafTimer <= 0) {
      this.leafTimer = 0.4 + Math.random() * 0.5;
      onLeaf(Math.random() * VIEW_W, -12);
    }
    // Clouds drift.
    for (const c of this.clouds) {
      c.x -= c.v * dt;
      if (c.x < -90) { c.x = VIEW_W + 90; c.y = 40 + Math.random() * 140; }
    }
    // Drop what is far behind.
    this.obstacles = this.obstacles.filter((o) => o.x > this.scrollX - 200);
    this.pickups = this.pickups.filter((p) => p.x > this.scrollX - 200);
  }

  // --- Drawing: sky, sun, hills, props, ground, obstacles, pickups. ---
  drawBackground(ctx, stage, time, distance) {
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(0.55, stage.skyMid);
    sky.addColorStop(1, stage.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
    drawSun(ctx, 1060, 96, time);
    for (const c of this.clouds) drawCloud(ctx, c.x, c.y, c.s, 0.9);
    // Far hills (slow parallax)
    ctx.fillStyle = stage.hillFar;
    this.hillRow(ctx, this.scrollX * 0.18, 120, 430, 470);
    // Near hills
    ctx.fillStyle = stage.hillNear;
    this.hillRow(ctx, this.scrollX * 0.38, 90, 500, 540);
    // Farm props (full parallax)
    for (const prop of this.props) {
      const sx = prop.x - this.scrollX;
      if (sx < -260 || sx > VIEW_W + 260) continue;
      if (prop.kind === 'barn') drawBarn(ctx, sx, GROUND_Y, prop.s || 1);
      else drawTree(ctx, sx, GROUND_Y, prop.s || 1, prop.hue || 0);
    }
    // Ground
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    g.addColorStop(0, P.groundTop);
    g.addColorStop(0.35, P.groundMid);
    g.addColorStop(1, P.groundLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = 'rgba(255,246,227,0.16)';
    ctx.fillRect(0, GROUND_Y, VIEW_W, 4);
    // Ground texture: tufts and stones scrolling past.
    ctx.fillStyle = 'rgba(124,79,38,0.5)';
    const off = this.scrollX % 90;
    for (let x = -off; x < VIEW_W; x += 90) {
      ctx.beginPath();
      ctx.ellipse(x + 30, GROUND_Y + 52, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + 66, GROUND_Y + 88, 9, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  hillRow(ctx, off, spacing, baseY, peakY) {
    ctx.beginPath();
    ctx.moveTo(-10, GROUND_Y);
    const start = -((off % spacing) + spacing) % spacing;
    for (let x = start; x < VIEW_W + spacing; x += spacing) {
      ctx.quadraticCurveTo(x + spacing * 0.5, peakY, x + spacing, GROUND_Y);
    }
    ctx.lineTo(VIEW_W + 10, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
}
