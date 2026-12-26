/* Twinkling, drifting starfield on a background canvas. Speeds up during races. */
(function () {
  'use strict';

  const canvas = document.getElementById('starfield');
  const ctx = canvas.getContext('2d');
  let stars = [], w = 0, h = 0, speed = 0.15, targetSpeed = 0.15, enabled = true, raf = null;
  const COLOURS = ['#ffffff', '#ffe9a8', '#a8d8ff', '#ffc2e8'];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round((w * h) / 5000);
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * w, y: Math.random() * h,
        z: Math.random() * 0.9 + 0.1,
        tw: Math.random() * Math.PI * 2,
        c: COLOURS[Math.floor(Math.random() * COLOURS.length)]
      });
    }
    if (!enabled) draw(0);
  }

  function draw(dt) {
    ctx.clearRect(0, 0, w, h);
    speed += (targetSpeed - speed) * 0.05;
    for (const s of stars) {
      if (enabled) {
        s.x -= speed * s.z * dt * 0.06;
        s.tw += dt * 0.003;
        if (s.x < -2) { s.x = w + 2; s.y = Math.random() * h; }
      }
      const alpha = 0.5 + 0.5 * Math.sin(s.tw);
      ctx.globalAlpha = 0.35 + alpha * 0.65 * s.z;
      ctx.fillStyle = s.c;
      const r = s.z * 1.8;
      if (speed > 2 && enabled) {
        ctx.fillRect(s.x, s.y, Math.min(30, r + speed * s.z * 3), r);
      } else {
        ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(50, now - last); last = now;
    draw(dt);
    raf = requestAnimationFrame(loop);
  }

  window.Starfield = {
    setSpeed(s) { targetSpeed = s; },
    setEnabled(on) {
      enabled = on;
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = null; draw(0); }
    }
  };

  window.addEventListener('resize', resize);
  resize();
  raf = requestAnimationFrame(loop);
})();
