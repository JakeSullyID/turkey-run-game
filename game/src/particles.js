// Gobble Dash — one particle system for dust, feathers, leaves, embers and
// sparkles. Particles carry their own colour, size, spin and fade.
export class Particles {
  constructor() {
    this.list = [];
  }

  spawn(x, y, opts) {
    const n = opts.count || 8;
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (opts.speed || 120) * (0.4 + Math.random() * 0.8);
      this.list.push({
        x, y,
        vx: Math.cos(angle) * speed + (opts.vx || 0),
        vy: Math.sin(angle) * speed + (opts.vy || 0),
        life: 0,
        maxLife: (opts.life || 0.7) * (0.6 + Math.random() * 0.8),
        size: (opts.size || 6) * (0.6 + Math.random() * 0.8),
        color: Array.isArray(opts.color) ? opts.color[i % opts.color.length] : opts.color,
        gravity: opts.gravity ?? 300,
        spin: (Math.random() - 0.5) * 8,
        rot: Math.random() * Math.PI * 2,
        shape: opts.shape || 'circle',
        drag: opts.drag ?? 0.98,
      });
    }
  }

  dust(x, y) {
    this.spawn(x, y, { count: 7, color: ['#d8b98a', '#c9a06a', '#e8d5ae'], speed: 70, life: 0.5, size: 7, gravity: -40, shape: 'circle' });
  }

  feathers(x, y) {
    this.spawn(x, y, { count: 14, color: ['#8a5a33', '#e8a83c', '#2e8b8b', '#fff6e3'], speed: 190, life: 1.1, size: 9, gravity: 130, shape: 'feather' });
  }

  leaves(x, y) {
    this.spawn(x, y, { count: 5, color: ['#e07840', '#e8b64c', '#b4482f'], speed: 40, life: 1.6, size: 8, gravity: 60, shape: 'leaf' });
  }

  embers(x, y) {
    this.spawn(x, y, { count: 6, color: ['#ffcf3d', '#ff7a1a', '#e83a12'], speed: 90, life: 0.6, size: 5, gravity: -160, shape: 'circle' });
  }

  sparkles(x, y) {
    this.spawn(x, y, { count: 10, color: ['#ffd23e', '#fff3c4', '#ffffff'], speed: 130, life: 0.6, size: 5, gravity: 60, shape: 'star' });
  }

  update(dt) {
    for (const p of this.list) {
      p.life += dt;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    this.list = this.list.filter((p) => p.life < p.maxLife && p.y < 760);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'feather') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.45, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(58,36,23,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(0, p.size);
        ctx.stroke();
      } else if (p.shape === 'leaf') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.5, p.size * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -p.size);
        }
        ctx.lineWidth = 2;
        ctx.strokeStyle = p.color;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
