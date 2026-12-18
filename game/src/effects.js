// Trump Tide — juice. One job: particles, floating numbers, flashes and screen shake,
// concentrated on the clash moment so a won trick lands with weight.
(function () {
  'use strict';
  var TT = (window.TT = window.TT || {});

  TT.makeEffects = function () {
    return { particles: [], floaters: [], flash: 0, shake: 0, rings: [] };
  };

  TT.fxBurst = function (fx, x, y, color, count, speed) {
    count = count || 26;
    speed = speed || 260;
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var v = speed * (0.25 + Math.random() * 0.9);
      fx.particles.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0, ttl: 0.45 + Math.random() * 0.5,
        size: 2 + Math.random() * 4, color: color
      });
    }
  };

  TT.fxFloater = function (fx, x, y, text, color, size) {
    fx.floaters.push({ x: x, y: y, text: text, color: color, size: size || 40, life: 0, ttl: 1.15 });
  };

  TT.fxRing = function (fx, x, y, color) {
    fx.rings.push({ x: x, y: y, color: color, life: 0, ttl: 0.55 });
  };

  TT.fxClash = function (fx, x, y, color, big) {
    fx.flash = Math.min(1, fx.flash + (big ? 0.55 : 0.35));
    fx.shake = Math.max(fx.shake, big ? 9 : 5);
    TT.fxBurst(fx, x, y, color, big ? 44 : 28, big ? 340 : 260);
    TT.fxBurst(fx, x, y, '#ffffff', 12, 180);
    TT.fxRing(fx, x, y, color);
  };

  TT.fxUpdate = function (fx, dt) {
    fx.flash = Math.max(0, fx.flash - dt * 2.6);
    fx.shake = Math.max(0, fx.shake - dt * 42);
    fx.particles = fx.particles.filter(function (p) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      p.vx *= (1 - 2.2 * dt);
      return p.life < p.ttl;
    });
    fx.floaters = fx.floaters.filter(function (f) {
      f.life += dt;
      f.y -= 46 * dt;
      return f.life < f.ttl;
    });
    fx.rings = fx.rings.filter(function (r) {
      r.life += dt;
      return r.life < r.ttl;
    });
  };

  TT.fxDraw = function (ctx, fx) {
    fx.rings.forEach(function (r) {
      var t = r.life / r.ttl;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 5 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 24 + t * 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    fx.particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    fx.floaters.forEach(function (f) {
      var t = f.life / f.ttl;
      var scale = t < 0.18 ? 0.6 + (t / 0.18) * 0.55 : 1.15 - Math.min(0.15, (t - 0.18) * 0.3);
      ctx.save();
      ctx.globalAlpha = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;
      ctx.font = '900 ' + Math.round(f.size * scale) + 'px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(4,32,38,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });
    if (fx.flash > 0) {
      ctx.save();
      ctx.globalAlpha = fx.flash * 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1280, 800);
      ctx.restore();
    }
  };
})();
