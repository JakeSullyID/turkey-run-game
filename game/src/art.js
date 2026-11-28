// Gobble Dash — every picture in the game is drawn here in code: the turkey,
// the farmer, the oven, the knife, the farm and the kitchen. No image files,
// no copied sprites: each shape is an original vector drawing.
import { PALETTE as P } from './config.js';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// --- The turkey, facing right. squash stretches it on jump/land; runPhase
// swings the legs; sliding flattens the body low. ---
export function drawTurkey(ctx, x, y, o = {}) {
  const squash = o.squash ?? 1;
  const stretch = o.stretch ?? 1;
  const phase = o.runPhase ?? 0;
  const sliding = o.sliding ?? false;
  const airborne = o.airborne ?? false;
  const blink = o.blink ?? 1;
  const scale = o.scale ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.scale(1 / Math.sqrt(squash), squash);
  if (sliding) ctx.scale(1.25, 0.62);

  const legSwing = airborne ? 0.5 : Math.sin(phase) * 0.55;
  const legSwing2 = airborne ? -0.4 : Math.sin(phase + Math.PI) * 0.55;

  // Legs (behind body)
  ctx.strokeStyle = P.beak;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(-6 + legSwing * 16, 16);
  ctx.moveTo(8, -2);
  ctx.lineTo(8 + legSwing2 * 16, 16);
  ctx.stroke();

  // Fanned tail feathers
  const tailColors = [P.featherBrown, P.featherGold, P.featherTeal, P.featherGold, P.featherBrown];
  for (let i = 0; i < 5; i++) {
    const a = (-0.85 + i * 0.42) - 0.15;
    const len = 44 - Math.abs(i - 2) * 7;
    ctx.save();
    ctx.translate(-26, -18);
    ctx.rotate(a);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(-len * 0.5, 0, len * 0.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye spot on the feather
    ctx.fillStyle = i === 2 ? P.featherGold : P.tealDeep;
    ctx.beginPath();
    ctx.ellipse(-len * 0.82, 0, 5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e3';
    ctx.beginPath();
    ctx.ellipse(-len * 0.82, 0, 2.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body
  const grad = ctx.createRadialGradient(2, -22, 6, 0, -14, 46);
  grad.addColorStop(0, '#a06a35');
  grad.addColorStop(1, '#6e4520');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, -16, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly highlight
  ellipse(ctx, 8, -8, 20, 13, '#c98f4e');
  // Wing
  ctx.save();
  ctx.translate(-2, -16);
  ctx.rotate(airborne ? -0.5 : Math.sin(phase * 2) * 0.12 - 0.1);
  ctx.fillStyle = '#7c4f26';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 15, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.ellipse(26, -34, 8, 14, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ellipse(ctx, 30, -48, 13, 12, '#a06a35');
  // Wattle
  ctx.fillStyle = P.wattle;
  ctx.beginPath();
  ctx.ellipse(34, -38, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Snood
  ctx.beginPath();
  ctx.ellipse(38, -52, 2.5, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Beak
  ctx.fillStyle = P.beak;
  ctx.beginPath();
  ctx.moveTo(40, -52);
  ctx.lineTo(52, -47);
  ctx.lineTo(40, -43);
  ctx.closePath();
  ctx.fill();
  // Eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(32, -51, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241407';
  ctx.beginPath();
  ctx.arc(33.5, -51, 2.2 * blink, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- The farmer, chasing from the left with a pitchfork. ---
export function drawFarmer(ctx, x, y, o = {}) {
  const phase = o.runPhase ?? 0;
  const angry = o.angry ?? 1;
  const scale = o.scale ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const legSwing = Math.sin(phase) * 0.6;
  const legSwing2 = Math.sin(phase + Math.PI) * 0.6;
  // Legs — denim overalls
  ctx.strokeStyle = '#3d5a80';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(-4 + legSwing * 20, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(6 + legSwing2 * 20, 0);
  ctx.stroke();
  // Boots
  ctx.fillStyle = '#4a2c14';
  ellipse(ctx, -4 + legSwing * 20, 0, 9, 5, '#4a2c14');
  ellipse(ctx, 6 + legSwing2 * 20, 0, 9, 5, '#4a2c14');
  // Body — red plaid shirt
  roundRect(ctx, -16, -72, 34, 42, 8, P.barnRed);
  ctx.strokeStyle = 'rgba(255,246,227,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-16, -62 + i * 13); ctx.lineTo(18, -62 + i * 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6 + i * 11, -72); ctx.lineTo(-6 + i * 11, -30); ctx.stroke();
  }
  // Overalls straps
  ctx.fillStyle = '#3d5a80';
  ctx.fillRect(-10, -72, 5, 18);
  ctx.fillRect(4, -72, 5, 18);
  // Arms — one pumping, one holding the pitchfork
  ctx.strokeStyle = P.barnRed;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-12, -64);
  ctx.lineTo(-26, -48 + Math.sin(phase) * 8);
  ctx.stroke();
  // Pitchfork, thrust forward
  ctx.save();
  ctx.translate(14, -58);
  ctx.rotate(0.5 + Math.sin(phase) * 0.06);
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(44, -26); ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(44, -26);
    ctx.lineTo(56 + i * 4, -40 - Math.abs(i) * 3);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = P.barnRed;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(12, -64);
  ctx.lineTo(16, -58);
  ctx.stroke();
  // Head
  ellipse(ctx, 2, -84, 13, 13, '#e8b98a');
  // Straw hat
  ctx.fillStyle = P.hayGold;
  ctx.beginPath();
  ctx.ellipse(2, -92, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -96, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.barnDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(2, -93, 12, 3, 0, 0, Math.PI);
  ctx.stroke();
  // Angry eyes + mustache
  ctx.fillStyle = '#241407';
  ctx.beginPath(); ctx.arc(7, -86, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -86, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#241407';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(4, -90); ctx.lineTo(9, -88.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, -88.5); ctx.lineTo(16, -90); ctx.stroke();
  ctx.fillStyle = '#7c4f26';
  ctx.beginPath();
  ctx.ellipse(11, -78, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (angry > 0.5) {
    // Shout lines
    ctx.strokeStyle = 'rgba(214,60,42,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(22, -92); ctx.lineTo(28, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -86); ctx.lineTo(30, -86); ctx.stroke();
  }
  ctx.restore();
}

// --- The oven: a cast-iron stove with a fire jet. heat 0..1 = flame height. ---
export function drawOven(ctx, x, y, heat, time) {
  ctx.save();
  ctx.translate(x, y);
  // Flame jet
  const h = 34 + heat * 66 + Math.sin(time * 14) * 8;
  const flame = ctx.createLinearGradient(0, 0, 0, -h);
  flame.addColorStop(0, P.flameC);
  flame.addColorStop(0.5, P.flameB);
  flame.addColorStop(1, P.flameA);
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.quadraticCurveTo(-18, -h * 0.5, -4 - Math.sin(time * 9) * 4, -h);
  ctx.quadraticCurveTo(2, -h * 0.6, 8, -h * 0.85);
  ctx.quadraticCurveTo(14, -h * 0.4, 13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,207,61,0.85)';
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.quadraticCurveTo(-9, -h * 0.35, -2, -h * 0.62);
  ctx.quadraticCurveTo(4, -h * 0.3, 7, 0);
  ctx.closePath();
  ctx.fill();
  // Iron body
  roundRect(ctx, -34, -58, 68, 58, 6, P.ovenIron);
  roundRect(ctx, -34, -58, 68, 10, 6, P.ovenDark);
  // Door + window
  roundRect(ctx, -24, -44, 48, 34, 4, P.ovenDark);
  const glow = ctx.createRadialGradient(0, -27, 2, 0, -27, 22);
  glow.addColorStop(0, '#ffcf3d');
  glow.addColorStop(1, '#e83a12');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, -27, 16, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs + chimney
  ctx.fillStyle = P.ovenDark;
  ctx.fillRect(-30, 0, 8, 8);
  ctx.fillRect(22, 0, 8, 8);
  ctx.fillRect(18, -78, 12, 22);
  ctx.fillStyle = P.ovenIron;
  ctx.fillRect(14, -82, 20, 6);
  ctx.restore();
}

// --- A flying carving knife, spinning slowly, glinting. ---
export function drawKnife(ctx, x, y, angle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.sin(time * 6) * 0.12);
  // Blade
  const blade = ctx.createLinearGradient(-34, 0, 26, 0);
  blade.addColorStop(0, '#9aa2b0');
  blade.addColorStop(0.7, P.knifeBlade);
  blade.addColorStop(1, P.knifeEdge);
  ctx.fillStyle = blade;
  ctx.beginPath();
  ctx.moveTo(-34, -5);
  ctx.lineTo(18, -7);
  ctx.quadraticCurveTo(30, -3, 30, 0);
  ctx.quadraticCurveTo(30, 3, 18, 7);
  ctx.lineTo(-34, 5);
  ctx.closePath();
  ctx.fill();
  // Glint
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, -3);
  ctx.lineTo(8, -4);
  ctx.stroke();
  // Handle
  roundRect(ctx, -52, -6, 20, 12, 4, P.knifeHandle);
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath(); ctx.arc(-34, -3, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-34, 3, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// --- Pickups and small props. ---
export function drawCorn(ctx, x, y, time) {
  const bob = Math.sin(time * 3 + x * 0.01) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(255,210,62,0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 24 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 11, 17, P.cornDark);
  ellipse(ctx, 0, 0, 9, 15, P.corn);
  ctx.fillStyle = '#e8a83c';
  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.arc(c * 5, r * 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#5d8140';
  ctx.beginPath();
  ctx.ellipse(0, 15, 4, 8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGoldenFeather(ctx, x, y, time) {
  const bob = Math.sin(time * 2.4 + x * 0.01) * 6;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 1.8) * 0.25);
  ctx.fillStyle = 'rgba(255,210,62,0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 26 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.featherGold;
  ctx.beginPath();
  ctx.ellipse(0, -4, 9, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.featherTeal;
  ctx.beginPath();
  ctx.ellipse(0, -10, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, 26);
  ctx.stroke();
  ctx.restore();
}

export function drawFence(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#8a6a3b';
  ctx.fillRect(-4, -52, 8, 52);
  ctx.fillRect(30, -52, 8, 52);
  ctx.fillStyle = '#a07a44';
  roundRect(ctx, -12, -46, 58, 8, 3, '#a07a44');
  roundRect(ctx, -12, -28, 58, 8, 3, '#a07a44');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(-12, -46, 58, 2);
  ctx.restore();
}

export function drawHaybale(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createLinearGradient(0, -64, 0, 0);
  grad.addColorStop(0, P.hayGold);
  grad.addColorStop(1, P.hayDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, -32, 34, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -32, 26, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -32, 16, 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138,90,30,0.6)';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 10, -58);
    ctx.lineTo(i * 12, -8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBranch(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 1.2) * 0.02);
  ctx.strokeStyle = P.trunk;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-46, -96);
  ctx.quadraticCurveTo(0, -78, 46, -96);
  ctx.stroke();
  // Hanging leaves — the low obstacle you slide under
  for (let i = -2; i <= 2; i++) {
    const lx = i * 18;
    const ly = -88 + Math.abs(i) * 3;
    ctx.fillStyle = i % 2 ? P.leafA : P.leafB;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 14, 0.2 * i, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.leafC;
    ctx.beginPath();
    ctx.ellipse(lx + 4, ly + 8, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPuddle(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7a5a3a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a44';
  ctx.beginPath();
  ctx.ellipse(0, -2, 30, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,227,0.5)';
  ctx.lineWidth = 1.5;
  const r = 8 + (time * 12 % 24);
  ctx.beginPath();
  ctx.ellipse(0, -2, r, r * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// --- Scenery: barn, tree, clouds, hills, sun. ---
export function drawBarn(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = P.barnRed;
  ctx.fillRect(-90, -120, 180, 120);
  ctx.fillStyle = P.barnDark;
  ctx.beginPath();
  ctx.moveTo(-100, -118);
  ctx.lineTo(0, -176);
  ctx.lineTo(100, -118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.barnRoof;
  ctx.beginPath();
  ctx.moveTo(-104, -114);
  ctx.lineTo(0, -180);
  ctx.lineTo(104, -114);
  ctx.lineTo(96, -110);
  ctx.lineTo(0, -168);
  ctx.lineTo(-96, -110);
  ctx.closePath();
  ctx.fill();
  // White trim + doors
  ctx.strokeStyle = '#fff6e3';
  ctx.lineWidth = 4;
  ctx.strokeRect(-90, -120, 180, 120);
  ctx.fillStyle = P.barnDark;
  ctx.fillRect(-34, -74, 68, 74);
  ctx.strokeStyle = '#fff6e3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -74);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, -74);
  ctx.lineTo(34, 0);
  ctx.moveTo(34, -74);
  ctx.lineTo(-34, 0);
  ctx.stroke();
  // Hayloft window
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath();
  ctx.arc(0, -138, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.barnDark;
  ctx.beginPath();
  ctx.arc(0, -138, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTree(ctx, x, y, scale, hue) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = P.trunk;
  ctx.fillRect(-7, -70, 14, 70);
  ctx.beginPath();
  ctx.moveTo(-7, -50);
  ctx.lineTo(-26, -78);
  ctx.lineTo(-18, -74);
  ctx.lineTo(-7, -58);
  ctx.closePath();
  ctx.fill();
  const colors = hue === 0 ? [P.leafA, P.leafB] : [P.leafB, P.leafC];
  ellipse(ctx, -24, -88, 30, 24, colors[0]);
  ellipse(ctx, 22, -84, 28, 22, colors[1]);
  ellipse(ctx, 0, -108, 34, 26, colors[0]);
  ellipse(ctx, -8, -96, 22, 16, colors[1]);
  ctx.restore();
}

export function drawCloud(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff6e3';
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ellipse(ctx, 0, 0, 34, 16, '#fff6e3');
  ellipse(ctx, -24, 4, 22, 12, '#fff6e3');
  ellipse(ctx, 24, 4, 24, 13, '#fff6e3');
  ellipse(ctx, 4, -10, 20, 12, '#fff6e3');
  ctx.restore();
}

export function drawSun(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  const pulse = 1 + Math.sin(time * 0.8) * 0.03;
  ctx.scale(pulse, pulse);
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 90);
  glow.addColorStop(0, 'rgba(255,243,196,0.95)');
  glow.addColorStop(1, 'rgba(255,243,196,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.sunCore;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.sun;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
