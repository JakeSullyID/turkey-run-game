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

  drawHud(ctx) {
    // Top bar
    ctx.save();
    ctx.fillStyle = 'rgba(58,36,23,0.82)';
    ctx.beginPath();
    ctx.roundRect(14, 12, 560, 56, 14);
    ctx.fill();
    ctx.fillStyle = P.cream;
    ctx.font = '700 24px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${Math.floor(this.score)}`, 30, 48);
    ctx.fillStyle = '#ffd23e';
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText(`${Math.floor(this.distance)} m`, 250, 48);
    ctx.fillStyle = P.cream;
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText(`STAGE ${this.stage.name}`, 400, 47);
    // Hearts
    for (let i = 0; i < 3; i++) {
      const hx = 1060 + i * 46;
      ctx.fillStyle = i < this.lives ? P.wattle : 'rgba(255,246,227,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, 52);
      ctx.bezierCurveTo(hx - 14, 36, hx - 26, 48, hx, 62);
      ctx.bezierCurveTo(hx + 26, 48, hx + 14, 36, hx, 52);
      ctx.fill();
    }
    // Best
    ctx.fillStyle = 'rgba(255,246,227,0.75)';
    ctx.font = '600 15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`BEST ${Math.floor(this.best)}`, 1250, 110);
    // Farmer proximity bar (bottom)
    const barX = 340, barW = 600, barY = VIEW_H - 34;
    ctx.fillStyle = 'rgba(58,36,23,0.72)';
    ctx.beginPath();
    ctx.roundRect(barX - 8, barY - 12, barW + 16, 30, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,227,0.25)';
    ctx.beginPath();
    ctx.roundRect(barX, barY - 4, barW, 14, 7);
    ctx.fill();
    const danger = 1 - this.farmerGap / 560;
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#d63c2a');
    grad.addColorStop(0.5, '#f59e1b');
    grad.addColorStop(1, '#2e8b8b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX, barY - 4, barW * danger, 14, 7);
    ctx.fill();
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('FARMER', barX - 84, barY + 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = P.cream;
    ctx.fillText('FOREST', barX + barW + 70, barY + 8);
    // Farmer + turkey markers on the bar
    const fx = barX + barW * (1 - this.farmerGap / 560) * 0.92;
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(Math.max(barX + 6, fx), barY + 3, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.hayGold;
    ctx.beginPath(); ctx.arc(barX + barW - 6, barY + 3, 7, 0, Math.PI * 2); ctx.fill();
    // Dash meter
    const dashReady = this.turkey.dashCooldown <= 0;
    ctx.fillStyle = 'rgba(58,36,23,0.72)';
    ctx.beginPath();
    ctx.roundRect(14, VIEW_H - 46, 190, 30, 12);
    ctx.fill();
    ctx.fillStyle = dashReady ? '#ffd23e' : 'rgba(255,246,227,0.3)';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(dashReady ? '⚡ DASH READY [SHIFT]' : '⚡ DASH…', 28, VIEW_H - 26);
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
    // Rules ribbon
    ctx.fillStyle = 'rgba(58,36,23,0.78)';
    ctx.beginPath();
    ctx.roundRect(330, 352, 620, 92, 14);
    ctx.fill();
    ctx.fillStyle = P.cream;
    ctx.font = '600 19px Georgia, serif';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', 640, 382);
    ctx.fillText('Dodge the oven and the carving knife — reach the forest!', 640, 410);
    ctx.fillStyle = '#ffd23e';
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

  drawEndScreen(ctx, caught) {
    ctx.save();
    // Dim the scene
    ctx.fillStyle = caught ? 'rgba(74,20,12,0.55)' : 'rgba(31,64,32,0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Panel
    ctx.fillStyle = 'rgba(58,36,23,0.92)';
    ctx.beginPath();
    ctx.roundRect(290, 96, 700, 470, 22);
    ctx.fill();
    ctx.strokeStyle = caught ? P.wattle : '#ffd23e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(290, 96, 700, 470, 22);
    ctx.stroke();
    ctx.textAlign = 'center';
    if (caught) {
      drawFarmer(ctx, 430, 356, { runPhase: 0, angry: 1 });
      drawTurkey(ctx, 640, 356, { runPhase: 0, squash: 0.85 });
      ctx.fillStyle = '#ff8a70';
      ctx.font = '700 64px Georgia, serif';
      ctx.fillText('CAUGHT!', 640, 210);
      ctx.fillStyle = P.cream;
      ctx.font = 'italic 600 22px Georgia, serif';
      ctx.fillText(this.endReason, 640, 252);
    } else {
      drawTurkey(ctx, 640, 330, { runPhase: 0, squash: 1.05 });
      ctx.fillStyle = '#ffd23e';
      ctx.font = '700 64px Georgia, serif';
      ctx.fillText('ESCAPED!', 640, 210);
      ctx.fillStyle = P.cream;
      ctx.font = 'italic 600 22px Georgia, serif';
      ctx.fillText(this.endReason, 640, 252);
    }
    // Stats
    ctx.fillStyle = '#ffd23e';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(`SCORE  ${Math.floor(this.score)}`, 640, 400);
    ctx.fillStyle = P.cream;
    ctx.font = '600 21px Georgia, serif';
    ctx.fillText(`${Math.floor(this.distance)} m run  ·  ${this.cornCount} corn  ·  ${this.featherCount} golden feathers`, 640, 436);
    ctx.fillText(`BEST  ${Math.floor(this.best)}`, 640, 466);
    // Restart prompt, pulsing
    const pulse = 0.65 + Math.sin(this.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff6e3';
    ctx.font = '700 26px Georgia, serif';
    ctx.fillText('PRESS  R  OR  CLICK  TO  RUN  AGAIN', 640, 522);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
