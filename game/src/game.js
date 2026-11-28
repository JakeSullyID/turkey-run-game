// Gobble Dash — the game itself: title, run, caught, escaped. Physics,
// collisions, scoring, the farmer chase, the HUD and every screen the
// player sees. Art lives in art.js, the world in world.js.
import { VIEW_W, VIEW_H, GROUND_Y, TURKEY, FARMER, SCORE, ESCAPE_DISTANCE, PALETTE as P } from './config.js';
import { World } from './world.js';
import { Particles } from './particles.js';
import { drawTurkey, drawFarmer, drawOven, drawKnife, drawCorn, drawGoldenFeather, drawFence, drawHaybale, drawBranch, drawPuddle } from './art.js';

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor(canvas, input, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.world = new World();
    this.particles = new Particles();
    this.state = 'title'; // title | playing | caught | escaped
    this.time = 0;
    this.runTime = 0;
    this.distance = 0;
    this.score = 0;
    this.lives = 3;
    this.best = 0;
    try { this.best = Number(window.localStorage.getItem('gobble-dash-best') || 0); } catch { this.best = 0; }
    this.turkey = this.freshTurkey();
    this.farmerGap = FARMER.startGap;
    this.shake = 0;
    this.flash = 0;
    this.stage = this.world.stageAt(0);
    this.stageAnnounced = '';
    this.announceTimer = 0;
    this.endReason = '';
    this.cornCount = 0;
    this.featherCount = 0;
    this.titleBob = 0;
    this.blink = 1;
    this.blinkTimer = 0;
  }

  freshTurkey() {
    return {
      x: TURKEY.x,
      y: GROUND_Y,
      vy: 0,
      airborne: false,
      sliding: false,
      slideTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invulnerable: 0,
      runPhase: 0,
      squash: 1,
      stretch: 1,
    };
  }

  startRun() {
    this.world.reset();
    this.distance = 0;
    this.score = 0;
    this.lives = 3;
    this.runTime = 0;
    this.turkey = this.freshTurkey();
    this.farmerGap = FARMER.startGap;
    this.stage = this.world.stageAt(0);
    this.stageAnnounced = this.stage.name;
    this.announceTimer = 2.2;
    this.cornCount = 0;
    this.featherCount = 0;
    this.shake = 0;
    this.flash = 0;
    this.state = 'playing';
    this.sound.unlock();
    this.sound.startMusic();
    this.sound.gobble();
  }

  endRun(caught, reason) {
    this.state = caught ? 'caught' : 'escaped';
    this.endReason = reason;
    // Clear input queued during the run before the end screen shows: every
    // jump queues start and R queues restart, and neither is consumed while
    // playing, so a stale press would restart the run on the very next frame
    // and the player would never see this screen. The end screen now waits
    // for a fresh R / Enter / Space / click.
    this.input.clearQueues();
    this.sound.stopMusic();
    if (caught) this.sound.caughtSting();
    else this.sound.fanfare();
    if (this.score > this.best) {
      this.best = this.score;
      try { window.localStorage.setItem('gobble-dash-best', String(this.best)); } catch { /* offline-safe */ }
    }
  }

  turkeyBox() {
    const t = this.turkey;
    const h = t.sliding ? TURKEY.slideH : TURKEY.h;
    return { x: t.x - 30, y: t.y - h, w: 62, h };
  }

  update(dt) {
    this.time += dt;
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) { this.blinkTimer = 2.4 + Math.random() * 2; this.blink = 0.12; }
    else if (this.blink < 1) this.blink = Math.min(1, this.blink + dt * 6);
    this.particles.update(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.4);
    if (this.announceTimer > 0) this.announceTimer -= dt;

    if (this.input.consumeMute()) {
      const muted = this.sound.toggleMute();
      this.mutedNote = muted ? 'SOUND OFF — press M for sound' : 'SOUND ON';
      this.mutedTimer = 1.6;
    }
    if (this.mutedTimer > 0) this.mutedTimer -= dt;

    if (this.state === 'title') {
      this.titleBob += dt;
      // Idle scene drifts so the title screen is alive.
      this.world.scrollX += 26 * dt;
      this.world.update(0, 0, 0, this.time, (x, y) => this.particles.leaves(x, y));
      if (this.input.consumeStart()) this.startRun();
      return;
    }

    if (this.state === 'caught' || this.state === 'escaped') {
      this.world.update(0, 0, this.distance, this.time, () => {});
      if (this.input.consumeRestart() || this.input.consumeStart()) this.startRun();
      return;
    }

    // --- playing ---
    this.runTime += dt;
    const t = this.turkey;
    const stage = this.world.stageAt(this.distance);
    if (stage.name !== this.stage.name) {
      this.stage = stage;
      this.stageAnnounced = stage.name;
      this.announceTimer = 2.4;
      this.score += SCORE.stageBonus;
      this.sound.feather();
    }
    const speed = stage.speed + Math.min(90, this.distance * 0.06);
    this.distance += (speed * dt) / 9.4;
    this.score += (speed * dt) / 9.4 * SCORE.metre;

    // Jump / slide / dash
    if (this.input.consumeJump() && !t.airborne) {
      t.vy = TURKEY.jumpV;
      t.airborne = true;
      t.stretch = 1.18;
      this.sound.jump();
      this.particles.dust(t.x, GROUND_Y);
    }
    if (this.input.slideHeld && !t.airborne) {
      t.sliding = true;
      t.slideTimer = 0.12;
    } else if (t.slideTimer > 0) {
      t.slideTimer -= dt;
      t.sliding = t.slideTimer > 0;
    } else {
      t.sliding = false;
    }
    if (this.input.consumeDash() && t.dashCooldown <= 0 && !t.sliding) {
      t.dashTimer = TURKEY.dashTime;
      t.dashCooldown = TURKEY.dashCooldown;
      this.farmerGap = Math.min(560, this.farmerGap + FARMER.dashLoss);
      this.sound.dash();
      this.particles.feathers(t.x - 30, t.y - 30);
    }
    if (t.dashCooldown > 0) t.dashCooldown -= dt;

    // Vertical physics
    if (t.airborne) {
      t.vy += TURKEY.gravity * dt;
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y) {
        t.y = GROUND_Y;
        t.vy = 0;
        t.airborne = false;
        t.squash = 0.78;
        this.particles.dust(t.x, GROUND_Y);
      }
    }
    // Squash & stretch easing
    t.squash += (1 - t.squash) * Math.min(1, dt * 10);
    t.stretch += (1 - t.stretch) * Math.min(1, dt * 10);
    if (t.invulnerable > 0) t.invulnerable -= dt;
    const runSpeed = t.dashTimer > 0 ? TURKEY.dashSpeed : speed;
    if (t.dashTimer > 0) t.dashTimer -= dt;
    t.runPhase += (runSpeed / 60) * dt;

    // World scroll + spawns
    this.world.update(dt, runSpeed, this.distance, this.time, (x, y) => this.particles.leaves(x, y));

    // Farmer chase: he gains when you stumble, loses when you grab corn.
    const targetGap = 300;
    this.farmerGap += (targetGap - this.farmerGap) * 0.12 * dt;
    if (this.farmerGap <= FARMER.catchGap) {
      this.endRun(true, 'The farmer grabbed you by the tail feathers!');
      return;
    }

    // Pickups
    const tb = this.turkeyBox();
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      const sx = p.x - this.world.scrollX;
      const py = p.kind === 'corn' ? (p.y ?? GROUND_Y - 96) : GROUND_Y - 110;
      if (Math.abs(sx - t.x) < 46 && Math.abs(py - (t.y - 34)) < 52) {
        p.taken = true;
        if (p.kind === 'corn') {
          this.score += SCORE.corn;
          this.cornCount++;
          this.farmerGap = Math.min(560, this.farmerGap + FARMER.cornLoss);
          this.sound.coin();
          this.particles.sparkles(sx, py);
        } else {
          this.score += SCORE.feather;
          this.featherCount++;
          this.farmerGap = Math.min(560, this.farmerGap + FARMER.featherLoss);
          t.dashCooldown = 0;
          t.invulnerable = 1.2;
          this.sound.feather();
          this.particles.sparkles(sx, py);
        }
      }
    }

    // Obstacles
    for (const o of this.world.obstacles) {
      if (o.hit) continue;
      const box = o.box(this.world.scrollX);
      let hitBox = box;
      if (o.kind === 'oven') {
        const heat = o.ovenHot(this.time);
        if (heat <= 0) continue; // flame down: safe to pass
        hitBox = { x: box.x + 16, y: box.y + 30, w: 36, h: 124 };
      }
      if (rectsOverlap(tb, hitBox)) {
        o.hit = true;
        this.stumble(o);
        if (this.state !== 'playing') return;
      }
      if (!o.passed && box.x + box.w < t.x - 40) {
        o.passed = true;
        this.score += 5;
      }
    }

    // Escape!
    if (this.distance >= ESCAPE_DISTANCE) {
      this.endRun(false, 'You reached the forest gate — free at last!');
    }
  }

  stumble(obstacle) {
    const t = this.turkey;
    this.lives -= 1;
    this.farmerGap = Math.max(FARMER.catchGap + 4, this.farmerGap - FARMER.stumbleGain);
    this.shake = 10;
    this.flash = 0.55;
    t.invulnerable = 1.4;
    this.particles.feathers(t.x, t.y - 30);
    this.sound.hit();
    if (obstacle.kind === 'puddle') this.sound.stumble();
    if (this.lives <= 0) {
      this.endRun(true, obstacle.kind === 'oven'
        ? 'The oven got you — dinner is served.'
        : obstacle.kind === 'knife'
          ? 'A carving knife caught your tail!'
          : 'You tripped, and the farmer was right there.');
    }
  }

  // ============================ DRAWING ============================
  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.world.drawBackground(ctx, this.stage, this.time, this.distance);

    if (this.state === 'title') {
      this.drawTitle(ctx);
    } else {
      this.drawObstaclesAndPickups(ctx);
      this.drawTurkeyAndFarmer(ctx);
      this.particles.draw(ctx);
      this.drawHud(ctx);
      if (this.state === 'caught') this.drawEndScreen(ctx, true);
      else if (this.state === 'escaped') this.drawEndScreen(ctx, false);
    }
    if (this.state === 'title') this.particles.draw(ctx);
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(214,60,42,${this.flash * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  drawObstaclesAndPickups(ctx) {
    const scrollX = this.world.scrollX;
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      const sx = p.x - scrollX;
      if (sx < -60 || sx > VIEW_W + 60) continue;
      if (p.kind === 'corn') drawCorn(ctx, sx, p.y ?? GROUND_Y - 96, this.time);
      else drawGoldenFeather(ctx, sx, GROUND_Y - 110, this.time);
    }
    for (const o of this.world.obstacles) {
      const sx = o.x - scrollX;
      if (sx < -140 || sx > VIEW_W + 140) continue;
      if (o.kind === 'fence') drawFence(ctx, sx, GROUND_Y);
      else if (o.kind === 'haybale') drawHaybale(ctx, sx, GROUND_Y);
      else if (o.kind === 'branch') drawBranch(ctx, sx, GROUND_Y, this.time);
      else if (o.kind === 'puddle') drawPuddle(ctx, sx, GROUND_Y, this.time);
      else if (o.kind === 'oven') drawOven(ctx, sx, GROUND_Y, o.ovenHot(this.time), this.time);
      else if (o.kind === 'knife') drawKnife(ctx, sx, o.flyY, o.spin + this.time * 1.5, this.time);
    }
  }

  drawTurkeyAndFarmer(ctx) {
    const t = this.turkey;
    const farmerX = t.x - this.farmerGap;
    // Farmer first (behind), then turkey.
    drawFarmer(ctx, farmerX, GROUND_Y, { runPhase: this.time * 11, angry: 1, scale: 1.15 });
    const flicker = t.invulnerable > 0 && Math.floor(this.time * 14) % 2 === 0;
    if (!flicker) {
      drawTurkey(ctx, t.x, t.y, {
        squash: t.squash,
        stretch: t.stretch,
        runPhase: t.runPhase,
        sliding: t.sliding,
        airborne: t.airborne,
        blink: this.blink,
        scale: 1.2,
      });
    }
    // Dash trail
    if (t.dashTimer > 0) {
      ctx.fillStyle = 'rgba(255,246,227,0.35)';
      ctx.beginPath();
      ctx.ellipse(t.x - 50, t.y - 26, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- Farm-sign HUD: wooden planks, a mile-marker post and feather
  // lives. No dark pill, no bar — every fact the old header carried
  // (score, distance, stage, lives, best) is still here, just hung up
  // like signs on the farm instead of a leaderboard header.
  drawHud(ctx) {
    ctx.save();
    // Score plank, top-left, hung slightly crooked.
    ctx.save();
    ctx.translate(122, 40);
    ctx.rotate(-0.02);
    ctx.fillStyle = '#6b4a2f';
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-106, -26, 212, 52, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a5f3d';
    ctx.fillRect(-98, -22, 196, 5);
    ctx.fillStyle = '#3a2417';
    ctx.beginPath(); ctx.arc(-92, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(92, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.cream;
    ctx.font = '700 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCORE ${Math.floor(this.score)}`, 0, 9);
    ctx.restore();
    // Mile-marker post: distance, on its own little sign.
    ctx.fillStyle = '#5c3a24';
    ctx.fillRect(252, 34, 8, 40);
    ctx.fillStyle = '#f7e8c8';
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(216, 10, 88, 34, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = P.ink;
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(this.distance)} m`, 260, 34);
    // Stage signpost: an arrow-shaped plank pointing down the trail.
    ctx.save();
    ctx.translate(452, 34);
    ctx.fillStyle = '#7c4f26';
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-112, -18);
    ctx.lineTo(88, -18);
    ctx.lineTo(112, 0);
    ctx.lineTo(88, 18);
    ctx.lineTo(-112, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c3a24';
    ctx.fillRect(-104, 18, 8, 16);
    ctx.fillStyle = P.cream;
    ctx.font = '700 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.stage.name, 0, 7);
    ctx.restore();
    // Lives as golden feathers, top-right; a lost life is a faint feather.
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(1116 + i * 44, 34);
      ctx.scale(0.55, 0.55);
      if (i >= this.lives) ctx.globalAlpha = 0.22;
      drawGoldenFeather(ctx, 0, 0, this.time);
      ctx.restore();
    }
    // Best score as a stitched farm-record tag under the feathers.
    ctx.fillStyle = '#f7e8c8';
    ctx.strokeStyle = '#b89a6a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(1050, 62, 214, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d9c08a';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.roundRect(1055, 67, 204, 20, 4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.inkSoft;
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`FARM RECORD  ${Math.floor(this.best)}`, 1157, 82);
    // Dash badge: a sunburst circle with a bolt, not a pill.
    this.drawDashBadge(ctx);
    // The escape trail along the bottom: a winding dirt path with
    // milestone signposts, turkey and farmer tokens walking it. It shows
    // the same two facts as the old bar (how far to the forest gate, how
    // close the farmer is) without being a straight gradient bar.
    this.drawTrail(ctx);
    // Stage announcement
    if (this.announceTimer > 0) {
      ctx.globalAlpha = Math.min(1, this.announceTimer);
      ctx.fillStyle = P.cream;
      ctx.font = '700 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(58,36,23,0.8)';
      ctx.shadowBlur = 12;
      ctx.fillText(this.stageAnnounced, VIEW_W / 2, 170);
      ctx.font = '600 20px Georgia, serif';
      ctx.fillText(this.state === 'playing' ? 'Run, turkey, run!' : '', VIEW_W / 2, 202);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    // Mute note
    if (this.mutedTimer > 0) {
      ctx.fillStyle = 'rgba(255,246,227,0.9)';
      ctx.font = '600 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.mutedNote, VIEW_W / 2, VIEW_H - 60);
    }
    ctx.restore();
  }

  // Small sunburst badge with a lightning bolt for the dash meter.
  drawDashBadge(ctx) {
    const ready = this.turkey.dashCooldown <= 0;
    const cx = 44, cy = VIEW_H - 32;
    ctx.save();
    ctx.fillStyle = ready ? '#ffd23e' : 'rgba(255,246,227,0.28)';
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? 20 : 14;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? '#3a2417' : 'rgba(58,36,23,0.5)';
    ctx.beginPath();
    ctx.moveTo(cx + 3, cy - 11);
    ctx.lineTo(cx - 6, cy + 2);
    ctx.lineTo(cx - 1, cy + 2);
    ctx.lineTo(cx - 3, cy + 11);
    ctx.lineTo(cx + 6, cy - 2);
    ctx.lineTo(cx + 1, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ready ? '#ffd23e' : 'rgba(255,246,227,0.4)';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(ready ? 'DASH [SHIFT]' : 'DASH…', 72, VIEW_H - 27);
    ctx.restore();
  }

  // Winding dirt trail with milestone posts; the turkey and farmer walk it.
  drawTrail(ctx) {
    const x0 = 200, x1 = 1120, yBase = 686;
    const px = (t) => x0 + t * (x1 - x0);
    const py = (t) => yBase + Math.sin(t * Math.PI * 2.2) * 7;
    ctx.save();
    // Dirt path: dark edge, then the lighter track.
    ctx.strokeStyle = '#7c4f26';
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      if (i === 0) ctx.moveTo(px(t), py(t)); else ctx.lineTo(px(t), py(t));
    }
    ctx.stroke();
    ctx.strokeStyle = '#c98f4e';
    ctx.lineWidth = 21;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      if (i === 0) ctx.moveTo(px(t), py(t)); else ctx.lineTo(px(t), py(t));
    }
    ctx.stroke();
    // Footprints trotting along the track.
    ctx.fillStyle = 'rgba(124,79,38,0.75)';
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const off = (i % 2 === 0 ? -5 : 5);
      ctx.beginPath();
      ctx.ellipse(px(t), py(t) + off, 4, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Milestone signposts: farm, barn lane, kitchen, forest gate.
    const posts = [
      { t: 0, label: 'FARM' },
      { t: 0.3, label: 'BARN LANE' },
      { t: 0.65, label: 'KITCHEN' },
      { t: 1, label: 'FOREST GATE' },
    ];
    ctx.textAlign = 'center';
    for (const p of posts) {
      const x = px(p.t), y = py(p.t);
      ctx.fillStyle = '#5c3a24';
      ctx.fillRect(x - 2, y - 34, 4, 26);
      ctx.fillStyle = '#f7e8c8';
      ctx.strokeStyle = '#3a2417';
      ctx.lineWidth = 1.5;
      const w = p.label.length * 7.5 + 12;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 52, w, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.ink;
      ctx.font = '700 11px Georgia, serif';
      ctx.fillText(p.label, x, y - 39);
    }
    // Tokens: the farmer walks behind, the turkey ahead of him.
    const turkeyT = Math.min(1, this.distance / ESCAPE_DISTANCE);
    const farmerT = Math.max(0, (this.distance - this.farmerGap) / ESCAPE_DISTANCE);
    drawFarmer(ctx, px(farmerT), py(farmerT) + 8, { runPhase: this.time * 11, angry: 1, scale: 0.3 });
    drawTurkey(ctx, px(turkeyT), py(turkeyT) + 8, {
      squash: 1, stretch: 1, runPhase: this.turkey.runPhase,
      sliding: false, airborne: false, blink: this.blink, scale: 0.3,
    });
    ctx.restore();
  }

  drawTitle(ctx) {
    // Warm vignette over the drifting farm scene.
    const vg = ctx.createRadialGradient(640, 330, 200, 640, 360, 720);
    vg.addColorStop(0, 'rgba(74,44,61,0)');
    vg.addColorStop(1, 'rgba(74,44,61,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const bob = Math.sin(this.titleBob * 1.4) * 6;
    // Hero turkey, big and proud, feet on the ground, left of centre.
    drawTurkey(ctx, 250, GROUND_Y + bob * 0.4, { runPhase: this.titleBob * 2, squash: 1, blink: this.blink, scale: 1.35 });
    // Farmer peeking in from the right, pitchfork raised, feet on the ground.
    drawFarmer(ctx, 1140, GROUND_Y, { runPhase: this.titleBob * 2 + 1, angry: 1, scale: 1.1 });
    // Title block
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(58,36,23,0.55)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#fff6e3';
    ctx.font = '700 92px Georgia, serif';
    ctx.fillText('GOBBLE', 640, 190);
    ctx.fillStyle = '#ffd23e';
    ctx.font = '700 92px Georgia, serif';
    ctx.fillText('DASH', 640, 282);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe9c4';
    ctx.font = 'italic 600 26px Georgia, serif';
    ctx.fillText('The Great Turkey Escape', 640, 326);
    // Rules notice: a parchment sheet pinned up, not a dark pill.
    ctx.fillStyle = '#f7e8c8';
    ctx.strokeStyle = '#d9c08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(330, 352, 620, 92, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a2417';
    ctx.beginPath(); ctx.arc(346, 366, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(934, 366, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.ink;
    ctx.font = '600 19px Georgia, serif';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', 640, 382);
    ctx.fillText('Dodge the oven and the carving knife — reach the forest!', 640, 410);
    ctx.fillStyle = '#c07a10';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText('1000 m to freedom · 3 lives · corn feeds your lead', 640, 434);
    // Start prompt, pulsing
    const pulse = 0.65 + Math.sin(this.titleBob * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff6e3';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText('PRESS  SPACE  OR  CLICK  TO  RUN', 640, 510);
    ctx.globalAlpha = 1;
    // Controls
    ctx.fillStyle = 'rgba(255,246,227,0.92)';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ — slide      SHIFT — dash      M — sound', 640, 552);
    if (this.best > 0) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = '700 20px Georgia, serif';
      ctx.fillText(`BEST SCORE  ${Math.floor(this.best)}`, 640, 592);
    }
    ctx.fillStyle = 'rgba(255,246,227,0.6)';
    ctx.font = '600 14px Georgia, serif';
    ctx.fillText('A Gobble Dash original — keyboard & mouse · no downloads · plays offline', 640, 688);
    ctx.restore();
  }

  // ---- End screen: a run report pinned to the farm notice board.
  // Same facts as before (result, reason, score, distance, corn,
  // feathers, best, restart prompt), but told as a little story on
  // parchment instead of a score table.
  drawEndScreen(ctx, caught) {
    ctx.save();
    // Dim the scene
    ctx.fillStyle = caught ? 'rgba(74,20,12,0.55)' : 'rgba(31,64,32,0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Wooden notice board
    ctx.fillStyle = '#6b4a2f';
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(268, 82, 744, 504, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(58,36,23,0.5)';
    ctx.lineWidth = 2;
    for (const y of [210, 338, 466]) {
      ctx.beginPath();
      ctx.moveTo(276, y);
      ctx.lineTo(1004, y);
      ctx.stroke();
    }
    // Parchment sheet, pinned on with two nails, tilted a touch.
    ctx.save();
    ctx.translate(640, 334);
    ctx.rotate(-0.012);
    ctx.fillStyle = '#f7e8c8';
    ctx.strokeStyle = '#d9c08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-340, -226, 680, 452, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a2417';
    ctx.beginPath(); ctx.arc(-318, -204, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(318, -204, 5, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center';
    if (caught) {
      drawFarmer(ctx, -210, 22, { runPhase: 0, angry: 1 });
      drawTurkey(ctx, 0, 22, { runPhase: 0, squash: 0.85 });
      ctx.fillStyle = '#d63c2a';
      ctx.font = '700 64px Georgia, serif';
      ctx.fillText('CAUGHT!', 0, -124);
      ctx.fillStyle = P.inkSoft;
      ctx.font = 'italic 600 22px Georgia, serif';
      ctx.fillText(this.endReason, 0, -82);
    } else {
      drawTurkey(ctx, 0, -4, { runPhase: 0, squash: 1.05 });
      ctx.fillStyle = '#c07a10';
      ctx.font = '700 64px Georgia, serif';
      ctx.fillText('ESCAPED!', 0, -124);
      ctx.fillStyle = P.inkSoft;
      ctx.font = 'italic 600 22px Georgia, serif';
      ctx.fillText(this.endReason, 0, -82);
    }
    // The story of the run, not a table.
    const feathers = this.featherCount === 1 ? '1 golden feather' : `${this.featherCount} golden feathers`;
    ctx.fillStyle = '#c07a10';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(`SCORE  ${Math.floor(this.score)}`, 0, 66);
    ctx.fillStyle = P.ink;
    ctx.font = '600 21px Georgia, serif';
    ctx.fillText(`You ran ${Math.floor(this.distance)} m and grabbed ${this.cornCount} corn and ${feathers}.`, 0, 102);
    ctx.fillStyle = P.inkSoft;
    ctx.font = 'italic 600 20px Georgia, serif';
    ctx.fillText(`Farm record stands at ${Math.floor(this.best)}.`, 0, 132);
    // Restart prompt on a little wooden strip at the foot of the sheet.
    const pulse = 0.65 + Math.sin(this.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#6b4a2f';
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-215, 154, 430, 42, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff6e3';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText('PRESS  R  OR  CLICK  TO  RUN  AGAIN', 0, 182);
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.restore();
  }
}
