// Gobble Dash — keyboard and mouse input, one job: turn presses and clicks
// into game intents (jump, slide, dash, start, restart, mute).
export class Input {
  constructor(canvas) {
    this.jumpQueued = false;
    this.slideHeld = false;
    this.dashQueued = false;
    this.startQueued = false;
    this.restartQueued = false;
    this.muteQueued = false;
    this.pointer = { x: 0, y: 0, down: false };

    const queueJump = () => { this.jumpQueued = true; this.startQueued = true; };
    const queueDash = () => { this.dashQueued = true; };

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.code;
      if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') { e.preventDefault(); queueJump(); }
      else if (k === 'ArrowDown' || k === 'KeyS') { e.preventDefault(); this.slideHeld = true; }
      else if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyD') { queueDash(); }
      else if (k === 'KeyR' || k === 'Enter') { this.restartQueued = true; this.startQueued = true; }
      else if (k === 'KeyM') { this.muteQueued = true; }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.slideHeld = false;
    });

    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.pointer.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.pointer.down = true;
      queueJump();
    });
    window.addEventListener('pointerup', () => { this.pointer.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  consumeJump() { const v = this.jumpQueued; this.jumpQueued = false; return v; }
  consumeDash() { const v = this.dashQueued; this.dashQueued = false; return v; }
  consumeStart() { const v = this.startQueued; this.startQueued = false; return v; }
  consumeRestart() { const v = this.restartQueued; this.restartQueued = false; return v; }
  consumeMute() { const v = this.muteQueued; this.muteQueued = false; return v; }
  // Drop every queued intent. A jump queues start on every press and nothing
  // consumes it while playing, so without this the end screen restarts
  // itself on the next frame from a stale press and the player never sees it.
  clearQueues() { this.jumpQueued = false; this.dashQueued = false; this.startQueued = false; this.restartQueued = false; }
}
