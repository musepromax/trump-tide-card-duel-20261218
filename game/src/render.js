// Trump Tide — drawing. One job: paint the table, cards and screens on one canvas.
// Cards carry a huge value and a suit told by colour and shape, readable at thumbnail size.
(function () {
  'use strict';
  var TT = (window.TT = window.TT || {});
  TT.W = 1280;
  TT.H = 800;
  var FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(ctx, str, x, y, size, color, weight, align) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  function wrap(ctx, str, x, y, maxW, size, color, lineH) {
    ctx.font = '600 ' + size + 'px ' + FONT;
    var words = str.split(' ');
    var lines = [];
    var line = '';
    words.forEach(function (w) {
      var trial = line ? line + ' ' + w : w;
      if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = w; }
      else line = trial;
    });
    if (line) lines.push(line);
    lines.slice(0, 3).forEach(function (l, i) { text(ctx, l, x, y + i * lineH, size, color, 600); });
    return lines.length;
  }

  // Suit glyphs: sun = rayed circle, tide = wave drop, thorn = triangle leaf.
  TT.drawSuitGlyph = function (ctx, suitId, x, y, size, color) {
    var suit = TT.suitById(suitId);
    ctx.save();
    ctx.fillStyle = color || suit.color;
    ctx.strokeStyle = color || suit.color;
    if (suit.shape === 'circle') {
      ctx.lineWidth = size * 0.14;
      ctx.lineCap = 'round';
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.62);
        ctx.lineTo(x + Math.cos(a) * size * 0.95, y + Math.sin(a) * size * 0.95);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(x - size * 0.15, y - size * 0.15, size * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (suit.shape === 'wave') {
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.95);
      ctx.bezierCurveTo(x + size * 0.75, y - size * 0.1, x + size * 0.8, y + size * 0.35, x + size * 0.55, y + size * 0.68);
      ctx.bezierCurveTo(x + size * 0.3, y + size * 0.98, x - size * 0.3, y + size * 0.98, x - size * 0.55, y + size * 0.68);
      ctx.bezierCurveTo(x - size * 0.8, y + size * 0.35, x - size * 0.75, y - size * 0.1, x, y - size * 0.95);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = size * 0.13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y + size * 0.42, size * 0.34, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.98);
      ctx.quadraticCurveTo(x + size * 0.85, y + size * 0.55, x + size * 0.62, y + size * 0.85);
      ctx.lineTo(x - size * 0.62, y + size * 0.85);
      ctx.quadraticCurveTo(x - size * 0.85, y + size * 0.55, x, y - size * 0.98);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = size * 0.12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.55);
      ctx.lineTo(x, y + size * 0.68);
      ctx.stroke();
    }
    ctx.restore();
  };

  function drawBackground(ctx, now) {
    var g = ctx.createRadialGradient(640, 380, 120, 640, 400, 900);
    g.addColorStop(0, '#11616b');
    g.addColorStop(0.55, '#0a4750');
    g.addColorStop(1, '#052a31');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TT.W, TT.H);
    // Felt arcs, like tide lines stitched into the table.
    ctx.save();
    for (var i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.05 + i * 0.012;
      ctx.strokeStyle = '#bfefff';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(640, 880, 420 + i * 130 + Math.sin(now / 2400 + i) * 6, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.restore();
    var v = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, TT.W, TT.H);
  }

  // The tide ring: three suit nodes around the clash point, current trump lit and large.
  function drawTideRing(ctx, trump, now) {
    var cx = 640, cy = 340, r = 196;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(191,239,255,0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    TT.SUITS.forEach(function (suit, i) {
      var a = -Math.PI / 2 + (i / 3) * Math.PI * 2;
      var x = cx + Math.cos(a) * r;
      var y = cy + Math.sin(a) * r;
      var active = suit.id === trump;
      var pulse = active ? 1 + Math.sin(now / 260) * 0.08 : 1;
      ctx.globalAlpha = active ? 1 : 0.45;
      ctx.fillStyle = active ? suit.color : 'rgba(6,40,46,0.85)';
      ctx.beginPath();
      ctx.arc(x, y, (active ? 34 : 24) * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = active ? '#ffffff' : 'rgba(191,239,255,0.6)';
      ctx.stroke();
      TT.drawSuitGlyph(ctx, suit.id, x, y, (active ? 20 : 14) * pulse, active ? '#ffffff' : suit.color);
    });
    // Rotation arrow toward the next suit.
    var idx = TT.SUITS.map(function (s) { return s.id; }).indexOf(trump);
    var a0 = -Math.PI / 2 + (idx / 3) * Math.PI * 2 + 0.42;
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a0 + 0.55);
    ctx.stroke();
    var ax = cx + Math.cos(a0 + 0.55) * r;
    var ay = cy + Math.sin(a0 + 0.55) * r;
    ctx.fillStyle = '#ffe9a8';
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a0 + 0.55 + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(9, 8); ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  TT.drawCard = function (ctx, card, x, y, w, h, opts) {
    opts = opts || {};
    var suit = TT.suitById(card.suit);
    ctx.save();
    if (opts.rot) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(opts.rot);
      ctx.translate(-w / 2, -h / 2);
      x = 0; y = 0;
    }
    if (opts.dim) ctx.globalAlpha = 0.55;
    // Shadow + body.
    ctx.shadowColor = opts.glow ? 'rgba(255,205,64,0.95)' : 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = opts.glow ? 26 : 12;
    ctx.shadowOffsetY = opts.glow ? 0 : 5;
    var body = ctx.createLinearGradient(x, y, x, y + h);
    body.addColorStop(0, '#fffdf4');
    body.addColorStop(1, suit.soft);
    ctx.fillStyle = body;
    rr(ctx, x, y, w, h, Math.min(16, w * 0.11));
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = opts.glow ? 5 : 3;
    ctx.strokeStyle = opts.glow ? '#ffcd40' : suit.dark;
    rr(ctx, x, y, w, h, Math.min(16, w * 0.11));
    ctx.stroke();
    // Header band in the suit colour.
    ctx.save();
    rr(ctx, x, y, w, h, Math.min(16, w * 0.11));
    ctx.clip();
    ctx.fillStyle = suit.color;
    ctx.fillRect(x, y, w, h * 0.2);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x, y + h * 0.2, w, 3);
    ctx.restore();
    var big = w >= 110;
    text(ctx, suit.name, x + w / 2, y + h * 0.105, big ? 17 : 12, '#ffffff', 900);
    // Huge value, top-left and echoed bottom-right.
    text(ctx, String(card.value), x + w * 0.17, y + h * 0.335, big ? 46 : 32, suit.dark, 900);
    text(ctx, String(card.value), x + w * 0.85, y + h * 0.9, big ? 24 : 17, suit.dark, 900);
    // Large suit glyph in the middle.
    TT.drawSuitGlyph(ctx, card.suit, x + w * 0.62, y + h * 0.42, big ? 34 : 24);
    if (card.label) {
      ctx.fillStyle = suit.dark;
      var labelW = Math.min(w - 14, (big ? 11 : 9) * card.label.length + 18);
      rr(ctx, x + w / 2 - labelW / 2, y + h * 0.585, labelW, big ? 24 : 18, 12);
      ctx.fill();
      text(ctx, card.label, x + w / 2, y + h * 0.585 + (big ? 12 : 9), big ? 14 : 11, '#ffffff', 900);
    }
    var nameSize = big ? 16 : 12;
    ctx.font = '800 ' + nameSize + 'px ' + FONT;
    while (ctx.measureText(card.name).width > w - 12 && nameSize > 9) {
      nameSize -= 1;
      ctx.font = '800 ' + nameSize + 'px ' + FONT;
    }
    text(ctx, card.name, x + w / 2, y + h * (card.label ? 0.755 : 0.68), nameSize, '#17323a', 800);
    if (big) wrap(ctx, card.effect, x + w / 2 + 6, y + h * 0.845, w - 64, 12.5, '#41606a', 16);
    else if (w >= 96) wrap(ctx, card.effect, x + w / 2, y + h * 0.83, w - 12, 11, '#41606a', 13);
    if (opts.trump) {
      // Big cards wear the tag on the top corner; small keeper cards wear it on the
      // bottom-left so it never covers the suit name in the header band.
      var tagW = big ? 62 : 48;
      var tagX = big ? x + w - 66 : x + 3;
      var tagY = big ? y - 10 : y + h - 11;
      ctx.fillStyle = '#ffcd40';
      rr(ctx, tagX, tagY, tagW, 22, 11);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#9a5b00';
      rr(ctx, tagX, tagY, tagW, 22, 11);
      ctx.stroke();
      text(ctx, 'TRUMP', tagX + tagW / 2, tagY + 11, big ? 13 : 10.5, '#5c3800', 900);
    }
    if (opts.keyBadge) {
      ctx.fillStyle = '#0a4750';
      ctx.beginPath();
      ctx.arc(x + 16, y + h - 16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#bfefff';
      ctx.stroke();
      text(ctx, String(opts.keyBadge), x + 16, y + h - 15, 14, '#ffffff', 900);
    }
    if (opts.effValue != null && opts.effValue !== card.value) {
      ctx.fillStyle = '#17323a';
      rr(ctx, x + 6, y + h * 0.44, 52, 26, 13);
      ctx.fill();
      text(ctx, '= ' + opts.effValue, x + 32, y + h * 0.44 + 13, 16, '#ffe9a8', 900);
    }
    ctx.restore();
  };

  function lifeBar(ctx, x, y, w, life, max, color) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,26,31,0.75)';
    rr(ctx, x, y, w, 22, 11);
    ctx.fill();
    var frac = Math.max(0, Math.min(1, life / max));
    if (frac > 0) {
      var g = ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, color);
      g.addColorStop(1, '#ffe9a8');
      ctx.fillStyle = frac < 0.28 ? '#e5484d' : g;
      rr(ctx, x + 3, y + 3, Math.max(14, (w - 6) * frac), 16, 8);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(191,239,255,0.7)';
    rr(ctx, x, y, w, 22, 11);
    ctx.stroke();
    text(ctx, Math.max(0, Math.ceil(life)) + ' / ' + max, x + w / 2, y + 11, 14, '#ffffff', 900);
    ctx.restore();
  }

  function keeperAvatar(ctx, keeper, x, y, r, hurt) {
    ctx.save();
    ctx.fillStyle = keeper.hue;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    // Horns / crown by keeper tier.
    ctx.fillStyle = '#ffe9a8';
    for (var i = 0; i <= keeper.horn; i++) {
      var hx = x + (i - keeper.horn / 2) * r * 0.62;
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.2, y - r * 0.82);
      ctx.lineTo(hx, y - r * (1.25 + keeper.horn * 0.12));
      ctx.lineTo(hx + r * 0.2, y - r * 0.82);
      ctx.closePath();
      ctx.fill();
    }
    // Eyes and mouth; hurt keeper winces.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x - r * 0.34, y - r * 0.12, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.34, y - r * 0.12, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17323a';
    var ey = hurt ? r * 0.06 : 0;
    ctx.beginPath(); ctx.arc(x - r * 0.34, y - r * 0.12 + ey, r * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.34, y - r * 0.12 + ey, r * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#17323a';
    ctx.lineWidth = r * 0.09;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (hurt) ctx.arc(x, y + r * 0.62, r * 0.3, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(x, y + r * 0.28, r * 0.34, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  }

  function button(ctx, rect, label, primary, hover) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = hover ? 18 : 10;
    ctx.shadowOffsetY = 4;
    var g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    if (primary) { g.addColorStop(0, '#ffd34d'); g.addColorStop(1, '#f2a81d'); }
    else { g.addColorStop(0, '#17707d'); g.addColorStop(1, '#0a4750'); }
    ctx.fillStyle = g;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, rect.h / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = hover ? 4 : 3;
    ctx.strokeStyle = primary ? '#fff3cf' : '#bfefff';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, rect.h / 2);
    ctx.stroke();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, rect.h > 56 ? 27 : 21,
      primary ? '#5c3800' : '#ffffff', 900);
    ctx.restore();
  }

  // Shared geometry: main.js hit-tests exactly what render.js draws.
  TT.layout = function (G) {
    var L = {};
    var n = G.playerHand.length;
    var pw = n <= 5 ? 136 : n === 6 ? 122 : 110;
    var ph = Math.round(pw * 1.4);
    var gap = 14;
    var total = n * pw + Math.max(0, n - 1) * gap;
    L.playerCards = G.playerHand.map(function (_, i) {
      return { x: 640 - total / 2 + i * (pw + gap), y: 800 - ph - 12, w: pw, h: ph };
    });
    var kn = G.keeperHand.length;
    var kw = 90, kh = 126, kgap = 10;
    var ktotal = kn * kw + Math.max(0, kn - 1) * kgap;
    L.keeperCards = G.keeperHand.map(function (_, i) {
      return { x: 640 - ktotal / 2 + i * (kw + kgap), y: 86, w: kw, h: kh };
    });
    L.leadSlot = { x: 640 - 148, y: 248, w: 132, h: 185 };
    L.playSlot = { x: 640 + 16, y: 248, w: 132, h: 185 };
    L.startBtn = { x: 490, y: 560, w: 300, h: 68 };
    L.draftCards = [0, 1, 2].map(function (i) {
      return { x: 640 - 300 + i * 215 - 85, y: 300, w: 170, h: 238 };
    });
    L.againBtn = { x: 420, y: 600, w: 280, h: 64 };
    L.titleBtn = { x: 730, y: 600, w: 200, h: 64 };
    L.resumeBtn = { x: 490, y: 420, w: 300, h: 60 };
    return L;
  };

  function drawTitle(ctx, G, now) {
    var L = TT.layout(G);
    TT.SUITS.forEach(function (suit, i) {
      TT.drawSuitGlyph(ctx, suit.id, 640 + (i - 1) * 92, 108 + Math.sin(now / 500 + i * 2) * 6, 34);
    });
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    text(ctx, 'TRUMP TIDE', 640, 196, 96, '#ffffff', 900);
    ctx.restore();
    text(ctx, 'The trump suit rotates every trick. Read the keeper’s lead — then beat it.', 640, 262, 25, '#d9f4ff', 700);
    // Three sample cards fanned under the title.
    var samples = [TT.makeCard('sun', 10, 'plain'), TT.makeCard('tide', 5, 'mirror'), TT.makeCard('thorn', 7, 'mend')];
    samples.forEach(function (card, i) {
      var bob = Math.sin(now / 620 + i * 1.7) * 5;
      TT.drawCard(ctx, card, 640 - 78 + (i - 1) * 168, 308 + bob, 156, 218,
        { rot: (i - 1) * 0.07, trump: i === 0, glow: i === 0 });
    });
    button(ctx, L.startBtn, 'START DUEL', true, G.hover === 'start');
    text(ctx, 'Click a card or press 1–5  ·  P pause  ·  R restart  ·  M mute', 640, 676, 19, '#bfefff', 700);
    text(ctx, 'Beat 3 keepers. Draft a new card after each duel. Trump beats plain, higher value wins.', 640, 712, 19, '#8fd0dd', 600);
    text(ctx, 'Keeper I Pell  →  Keeper II Sister Bramble  →  Keeper III The Tide Warden', 640, 748, 17, '#6fb3c0', 600);
  }

  function drawTable(ctx, G, now) {
    var L = TT.layout(G);
    var keeper = G.keeper;
    var trumpSuit = TT.suitById(G.trump);
    drawTideRing(ctx, G.trump, now);

    // Keeper plate, top-left.
    keeperAvatar(ctx, keeper, 62, 58, 40, G.keeperHurt > 0);
    text(ctx, keeper.title.toUpperCase(), 118, 30, 15, '#8fd0dd', 800, 'left');
    text(ctx, keeper.name, 118, 56, 24, '#ffffff', 900, 'left');
    lifeBar(ctx, 118, 76, 210, G.keeperLifeShown, keeper.life, keeper.hue);
    if (G.keeperStreak >= 2) text(ctx, 'STREAK x' + G.keeperStreak, 118, 116, 16, '#ffb35c', 900, 'left');

    // Tide banner, top-centre: this trick's trump and what comes next.
    ctx.save();
    ctx.fillStyle = 'rgba(3,26,31,0.78)';
    rr(ctx, 640 - 215, 12, 430, 62, 31);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = trumpSuit.color;
    rr(ctx, 640 - 215, 12, 430, 62, 31);
    ctx.stroke();
    TT.drawSuitGlyph(ctx, G.trump, 640 - 178, 43, 20);
    text(ctx, 'TIDE: ' + trumpSuit.name + ' IS TRUMP', 640 - 18, 43, 23, '#ffffff', 900);
    var next = TT.suitById(TT.nextSuit(G.trump));
    text(ctx, 'next ' + next.name + ' →', 640 + 162, 43, 14, '#bfefff', 800);
    ctx.restore();

    // Deck counts, top-right.
    text(ctx, 'Keeper deck ' + G.keeperDeckCount, 1252, 32, 16, '#bfefff', 700, 'right');
    text(ctx, 'Your deck ' + G.playerDeckCount + '  ·  Trick ' + G.trickNumber, 1252, 58, 16, '#bfefff', 700, 'right');
    text(ctx, G.muted ? 'M sound off' : 'M sound on', 1252, 84, 14, '#6fb3c0', 600, 'right');

    // Keeper's whole hand, face-up: intent you can read and counter.
    text(ctx, 'Keeper hand: all face-up', 1252, 110, 14, '#8fd0dd', 700, 'right');
    G.keeperHand.forEach(function (card, i) {
      var r = L.keeperCards[i];
      var deal = G.dealT < 1 ? Math.max(0, Math.min(1, G.dealT * 1.6 - i * 0.09)) : 1;
      TT.drawCard(ctx, card, r.x, r.y - (1 - deal) * 90, r.w, r.h,
        { trump: card.suit === G.trump, dim: deal < 1 });
    });

    // Centre trick slots.
    [L.leadSlot, L.playSlot].forEach(function (slot) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#bfefff';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      rr(ctx, slot.x, slot.y, slot.w, slot.h, 16);
      ctx.stroke();
      ctx.restore();
    });
    text(ctx, 'KEEPER LEADS', L.leadSlot.x + L.leadSlot.w / 2, L.leadSlot.y - 18, 15, '#ffb35c', 900);
    text(ctx, 'YOUR ANSWER', L.playSlot.x + L.playSlot.w / 2, L.playSlot.y - 18, 15, '#ffe9a8', 900);
    if (G.leadCard) {
      var leadAnim = G.anim && G.anim.kind === 'lead' ? G.anim : null;
      var lx = L.leadSlot.x, ly = L.leadSlot.y, lrot = -0.035;
      if (leadAnim) {
        var t = Math.min(1, leadAnim.t);
        var e = 1 - Math.pow(1 - t, 3);
        lx = leadAnim.from.x + (L.leadSlot.x - leadAnim.from.x) * e;
        ly = leadAnim.from.y + (L.leadSlot.y - leadAnim.from.y) * e - Math.sin(e * Math.PI) * 40;
        lrot = -0.035 * e;
      }
      TT.drawCard(ctx, G.leadCard, lx, ly, L.leadSlot.w, L.leadSlot.h,
        { trump: G.leadCard.suit === G.trump, rot: lrot, glow: G.phase === 'await', effValue: G.leadEff });
    }
    if (G.playedCard) {
      var playAnim = G.anim && G.anim.kind === 'play' ? G.anim : null;
      var px = L.playSlot.x, py = L.playSlot.y;
      if (playAnim) {
        var pt = Math.min(1, playAnim.t);
        var pe = 1 - Math.pow(1 - pt, 3);
        px = playAnim.from.x + (L.playSlot.x - playAnim.from.x) * pe;
        py = playAnim.from.y + (L.playSlot.y - playAnim.from.y) * pe - Math.sin(pe * Math.PI) * 56;
      }
      var winnerGlow = G.phase === 'clash' && G.lastResult && G.lastResult.winner === 'player';
      TT.drawCard(ctx, G.playedCard, px, py, L.playSlot.w, L.playSlot.h,
        { trump: G.playedCard.suit === G.trump, rot: 0.035, glow: winnerGlow, effValue: G.playedEff });
    }
    if (G.leadCard && G.playedCard) {
      ctx.fillStyle = '#0a4750';
      ctx.beginPath();
      ctx.arc(640, 340, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffe9a8';
      ctx.stroke();
      text(ctx, 'VS', 640, 341, 20, '#ffffff', 900);
    }

    // Message + hint line above the player's hand.
    if (G.message) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 8;
      text(ctx, G.message, 640, 472, 27, G.messageColor || '#ffffff', 900);
      ctx.restore();
    }
    if (G.hint) text(ctx, G.hint, 640, 508, 19, '#ffe9a8', 700);

    // Player plate, bottom-left.
    text(ctx, 'YOU', 28, 618, 16, '#8fd0dd', 800, 'left');
    lifeBar(ctx, 28, 638, 210, G.playerLifeShown, G.playerMaxLife, '#2e9be6');
    if (G.streak >= 2) {
      // Streak flame badge.
      ctx.save();
      ctx.fillStyle = '#f2622e';
      ctx.beginPath();
      ctx.moveTo(44, 668);
      ctx.quadraticCurveTo(58, 692, 52, 708);
      ctx.quadraticCurveTo(48, 718, 40, 716);
      ctx.quadraticCurveTo(28, 712, 32, 694);
      ctx.quadraticCurveTo(35, 680, 44, 668);
      ctx.fill();
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath();
      ctx.arc(42, 702, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      text(ctx, 'STREAK x' + G.streak + '  +1 damage', 66, 694, 17, '#ffb35c', 900, 'left');
    } else {
      text(ctx, 'Win 2 in a row: +1 damage', 28, 694, 15, '#6fb3c0', 600, 'left');
    }
    text(ctx, 'Tricks won ' + G.tricksWon + ' / ' + G.tricksPlayed, 28, 730, 15, '#8fd0dd', 700, 'left');

    // Player hand: large, fanned, winning answers glow gold.
    G.playerHand.forEach(function (card, i) {
      var r = L.playerCards[i];
      var deal = G.dealT < 1 ? Math.max(0, Math.min(1, G.dealT * 1.6 - i * 0.09)) : 1;
      var hoverLift = G.hover === i && G.phase === 'await' ? 26 : 0;
      var hintBounce = G.hintIndex === i && G.phase === 'await' ? Math.abs(Math.sin(now / 240)) * 12 : 0;
      var glow = G.phase === 'await' && G.leadCard &&
        TT.wouldWin(card, G.leadCard, G.trump, G.streak, G.keeperStreak);
      TT.drawCard(ctx, card, r.x, r.y - hoverLift - hintBounce + (1 - deal) * 120, r.w, r.h, {
        trump: card.suit === G.trump, glow: glow, keyBadge: i + 1, dim: deal < 1
      });
      if (G.hintIndex === i && G.phase === 'await') {
        var ay = r.y - hoverLift - hintBounce - 34 + Math.sin(now / 200) * 5;
        ctx.fillStyle = '#ffcd40';
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2 - 16, ay);
        ctx.lineTo(r.x + r.w / 2 + 16, ay);
        ctx.lineTo(r.x + r.w / 2, ay + 22);
        ctx.closePath();
        ctx.fill();
      }
    });
    text(ctx, 'Gold glow = beats the lead', 1252, 730, 14, '#6fb3c0', 600, 'right');
  }

  function drawDraft(ctx, G, now) {
    var L = TT.layout(G);
    text(ctx, 'DUEL WON!', 640, 120, 72, '#ffd34d', 900);
    text(ctx, G.keeper.name + ' yields the crossing. You heal 8 (now ' +
      Math.ceil(G.playerLife) + ' / ' + G.playerMaxLife + ').', 640, 182, 24, '#ffffff', 700);
    text(ctx, 'Draft one card into your deck — click it or press 1–3.', 640, 226, 22, '#d9f4ff', 700);
    G.draftChoices.forEach(function (card, i) {
      var r = L.draftCards[i];
      var lift = G.hover === 'draft' + i ? 18 : 0;
      var bob = Math.sin(now / 700 + i * 2.1) * 4;
      TT.drawCard(ctx, card, r.x, r.y - lift + bob, r.w, r.h,
        { glow: G.hover === 'draft' + i, keyBadge: i + 1 });
    });
    var nextKeeper = TT.KEEPERS[G.keeperIdx + 1];
    if (nextKeeper) {
      text(ctx, 'Next: ' + nextKeeper.title + ' — ' + nextKeeper.name + ' (' + nextKeeper.life + ' life). ' +
        nextKeeper.blurb, 640, 612, 20, '#bfefff', 700);
    }
    text(ctx, 'Your deck grows to ' + (G.deckSize + 1) + ' cards.', 640, 652, 17, '#8fd0dd', 600);
  }

  function drawEnd(ctx, G, now) {
    var L = TT.layout(G);
    var won = G.screen === 'champion';
    if (won) {
      // Trophy.
      ctx.save();
      ctx.translate(640, 190 + Math.sin(now / 600) * 6);
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath();
      ctx.moveTo(-58, -70); ctx.lineTo(58, -70); ctx.lineTo(44, 18);
      ctx.quadraticCurveTo(0, 52, -44, 18);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f2a81d';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(-66, -34, 26, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(66, -34, 26, Math.PI * 1.5, Math.PI * 0.5); ctx.stroke();
      ctx.fillStyle = '#f2a81d';
      ctx.fillRect(-12, 40, 24, 34);
      ctx.fillRect(-42, 74, 84, 16);
      TT.drawSuitGlyph(ctx, 'tide', 0, -22, 30, '#0a4750');
      ctx.restore();
      text(ctx, 'CHAMPION OF THE TIDE!', 640, 348, 58, '#ffd34d', 900);
      text(ctx, 'All three keepers beaten. The river runs your way.', 640, 408, 25, '#ffffff', 700);
    } else {
      keeperAvatar(ctx, G.keeper, 640, 190, 74, false);
      text(ctx, 'THE TIDE TAKES YOU', 640, 348, 58, '#ff8a8e', 900);
      text(ctx, G.keeper.name + ' holds the crossing this time.', 640, 408, 25, '#ffffff', 700);
    }
    text(ctx, 'Tricks won ' + G.tricksWon + ' of ' + G.tricksPlayed +
      '  ·  Keepers beaten ' + G.keepersBeaten + ' of 3' +
      '  ·  Deck ' + G.deckSize + ' cards', 640, 466, 22, '#d9f4ff', 700);
    text(ctx, won ? 'Press Enter to play again.' : 'Press Enter to retry the crossing.', 640, 512, 19, '#8fd0dd', 600);
    button(ctx, L.againBtn, won ? 'PLAY AGAIN' : 'RETRY', true, G.hover === 'again');
    button(ctx, L.titleBtn, 'TITLE', false, G.hover === 'title');
  }

  function drawPause(ctx, G) {
    var L = TT.layout(G);
    ctx.fillStyle = 'rgba(3,26,31,0.72)';
    ctx.fillRect(0, 0, TT.W, TT.H);
    text(ctx, 'PAUSED', 640, 300, 64, '#ffffff', 900);
    text(ctx, 'Trump rotates Sun → Tide → Thorn each trick. Anchor holds it still.', 640, 360, 20, '#d9f4ff', 600);
    button(ctx, L.resumeBtn, 'RESUME', true, G.hover === 'resume');
    text(ctx, 'P / Esc resume  ·  R restart run  ·  M mute', 640, 532, 18, '#8fd0dd', 600);
  }

  TT.render = function (ctx, G, now) {
    ctx.save();
    if (G.fx.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * G.fx.shake, (Math.random() - 0.5) * G.fx.shake);
    }
    drawBackground(ctx, now);
    if (G.screen === 'title') drawTitle(ctx, G, now);
    else if (G.screen === 'table') drawTable(ctx, G, now);
    else if (G.screen === 'draft') drawDraft(ctx, G, now);
    else drawEnd(ctx, G, now);
    TT.fxDraw(ctx, G.fx);
    ctx.restore();
    if (G.paused) drawPause(ctx, G);
  };
})();
