// Trump Tide — game state and input. One job: run the run — three keepers, rotating trump,
// a draft pick after each duel — and turn clicks and keys into played cards.
(function () {
  'use strict';
  var TT = window.TT;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var statusEl = document.getElementById('status');

  var G = {
    screen: 'title', paused: false, phase: 'idle',
    keeperIdx: 0, keeper: TT.KEEPERS[0], keepersBeaten: 0,
    playerLife: 20, playerMaxLife: 20, playerLifeShown: 20,
    keeperLife: 16, keeperLifeShown: 16, keeperHurt: 0,
    trump: 'sun', trickNumber: 1,
    playerHand: [], keeperHand: [], leadCard: null, playedCard: null,
    leadEff: null, playedEff: null, lastResult: null,
    streak: 0, keeperStreak: 0, tricksWon: 0, tricksPlayed: 0,
    message: '', messageColor: '#ffffff', hint: '', hintIndex: -1,
    hover: -1, draftChoices: [], deckSize: 21,
    playerDeckCount: 0, keeperDeckCount: 0,
    dealT: 1, anim: null, muted: false, fx: TT.makeEffects()
  };

  var playerDeck = [], playerDiscard = [], keeperDeck = [], keeperDiscard = [];
  var phaseTimer = 0;
  var firstTrickOfRun = true;

  function announce(msg) { if (statusEl) statusEl.textContent = msg; }
  function sortHand(hand) {
    hand.sort(function (a, b) { return a.value - b.value || a.suit.localeCompare(b.suit); });
  }
  function drawCards(deck, discard, hand, count) {
    for (var i = 0; i < count; i++) {
      if (deck.length === 0) {
        if (discard.length === 0) break;
        deck.push.apply(deck, TT.shuffle(discard.splice(0, discard.length)));
      }
      hand.push(deck.pop());
    }
  }
  function refill() {
    drawCards(playerDeck, playerDiscard, G.playerHand, Math.max(0, 5 - G.playerHand.length));
    drawCards(keeperDeck, keeperDiscard, G.keeperHand, Math.max(0, 5 - G.keeperHand.length));
    sortHand(G.playerHand);
    sortHand(G.keeperHand);
    G.playerDeckCount = playerDeck.length;
    G.keeperDeckCount = keeperDeck.length;
  }

  function startRun() {
    G.keeperIdx = 0;
    G.keepersBeaten = 0;
    G.playerLife = G.playerMaxLife;
    G.playerLifeShown = G.playerLife;
    G.tricksWon = 0;
    G.tricksPlayed = 0;
    playerDeck = TT.shuffle(TT.playerDeck());
    G.deckSize = playerDeck.length;
    firstTrickOfRun = true;
    startDuel();
  }

  function startDuel() {
    G.keeper = TT.KEEPERS[G.keeperIdx];
    G.keeperLife = G.keeper.life;
    G.keeperLifeShown = G.keeperLife;
    G.trump = 'sun';
    G.trickNumber = 1;
    G.streak = 0;
    G.keeperStreak = 0;
    G.leadCard = null;
    G.playedCard = null;
    G.lastResult = null;
    playerDiscard = [];
    keeperDiscard = [];
    keeperDeck = TT.shuffle(TT.keeperDeck(G.keeperIdx));
    G.playerHand = [];
    G.keeperHand = [];
    if (firstTrickOfRun) {
      // First reward inside ten seconds: a Sun 10 in hand, a weak Sun lead to beat.
      var sun10 = null;
      for (var i = 0; i < playerDeck.length; i++) {
        if (playerDeck[i].suit === 'sun' && playerDeck[i].value === 10 && playerDeck[i].kind === 'plain') {
          sun10 = playerDeck.splice(i, 1)[0];
          break;
        }
      }
      if (sun10) G.playerHand.push(sun10);
      var weakLead = null;
      for (var j = 0; j < keeperDeck.length; j++) {
        if (keeperDeck[j].suit === 'sun' && keeperDeck[j].value <= 4) {
          weakLead = keeperDeck.splice(j, 1)[0];
          break;
        }
      }
      if (weakLead) G.keeperHand.push(weakLead);
    }
    refill();
    G.screen = 'table';
    G.paused = false;
    G.dealT = 0;
    G.message = G.keeper.title + ': ' + G.keeper.name;
    G.messageColor = '#ffffff';
    G.hint = G.keeper.blurb;
    G.hintIndex = -1;
    G.phase = 'deal';
    phaseTimer = 0.75;
    TT.sfx.deal();
    announce('Duel against ' + G.keeper.name + '. Sun is trump.');
  }

  function keeperLeads() {
    var idx;
    if (firstTrickOfRun) {
      idx = 0;
      for (var i = 0; i < G.keeperHand.length; i++) {
        if (G.keeperHand[i].suit === 'sun' && G.keeperHand[i].value <= 4) { idx = i; break; }
      }
    } else {
      idx = TT.chooseLead(G.keeperHand, G.trump, G.keeperIdx);
    }
    var L = TT.layout(G);
    var from = L.keeperCards[idx] || { x: 640, y: 86 };
    G.leadCard = G.keeperHand.splice(idx, 1)[0];
    G.playedCard = null;
    G.leadEff = null;
    G.playedEff = null;
    G.anim = { kind: 'lead', t: 0, from: { x: from.x, y: from.y } };
    G.phase = 'lead';
    phaseTimer = 0.42;
    TT.sfx.play();
    var suit = TT.suitById(G.trump);
    G.message = G.keeper.name.split(' ')[0] + ' leads ' + G.leadCard.name + ' (' + G.leadCard.value + ')';
    G.messageColor = '#ffffff';
    if (firstTrickOfRun) {
      G.hintIndex = -1;
      for (var k = 0; k < G.playerHand.length; k++) {
        if (G.playerHand[k].suit === 'sun' && G.playerHand[k].value === 10) { G.hintIndex = k; break; }
      }
      G.hint = 'Play the glowing Sun 10 — trump beats the lead. Click it or press ' + (G.hintIndex + 1) + '.';
    } else {
      G.hintIndex = -1;
      G.hint = suit.name + ' is trump. Gold glow beats the lead; anything else loses the trick.';
    }
    announce(G.message + '. ' + suit.name + ' is trump.');
  }

  function playCard(index) {
    if (G.screen !== 'table' || G.phase !== 'await' || G.paused) return;
    if (index < 0 || index >= G.playerHand.length) return;
    var L = TT.layout(G);
    var from = L.playerCards[index];
    G.playedCard = G.playerHand.splice(index, 1)[0];
    G.hintIndex = -1;
    G.anim = { kind: 'play', t: 0, from: { x: from.x, y: from.y } };
    G.phase = 'fly';
    phaseTimer = 0.34;
    TT.sfx.play();
  }

  function clash() {
    var result = TT.resolveTrick(G.playedCard, G.leadCard, G.trump, G.streak, G.keeperStreak);
    G.lastResult = result;
    G.leadEff = result.keeperEff;
    G.playedEff = result.playerEff;
    G.tricksPlayed++;
    var suit = TT.suitById(G.trump);
    TT.sfx.clash();
    if (result.winner === 'player') {
      G.tricksWon++;
      G.streak++;
      G.keeperStreak = 0;
      G.keeperLife -= result.damage;
      G.keeperHurt = 0.7;
      TT.fxClash(G.fx, 640, 340, suit.color, result.damage >= 5);
      TT.fxFloater(G.fx, 640, 300, '-' + result.damage, '#ffd34d', 52);
      G.message = 'You win the trick! ' + G.keeper.name.split(' ')[0] + ' takes ' + result.damage + '.';
      G.messageColor = '#ffd34d';
      TT.sfx.winTrick();
      if (G.playedCard.kind === 'mend') {
        G.playerLife = Math.min(G.playerMaxLife, G.playerLife + 2);
        TT.fxFloater(G.fx, 150, 600, '+2 heal', '#7be495', 30);
        TT.sfx.heal();
      }
    } else if (result.winner === 'keeper') {
      G.keeperStreak++;
      G.streak = 0;
      var shielded = G.playedCard.kind === 'aegis';
      if (!shielded) G.playerLife -= result.damage;
      TT.fxClash(G.fx, 640, 340, '#e5484d', result.damage >= 5);
      TT.fxFloater(G.fx, 640, 300, shielded ? 'BLOCKED' : '-' + result.damage,
        shielded ? '#7be495' : '#ff8a8e', 48);
      G.message = shielded
        ? 'Aegis holds — no damage, and you draw 1.'
        : G.keeper.name.split(' ')[0] + ' wins the trick. You take ' + result.damage + '.';
      G.messageColor = shielded ? '#7be495' : '#ff8a8e';
      TT.sfx.loseTrick();
    } else {
      G.streak = 0;
      G.keeperStreak = 0;
      G.playerLife -= 1;
      G.keeperLife -= 1;
      TT.fxClash(G.fx, 640, 340, '#bfefff', false);
      TT.fxFloater(G.fx, 640, 300, 'TIE  -1 / -1', '#bfefff', 40);
      G.message = 'Dead even — both sides take 1.';
      G.messageColor = '#bfefff';
      TT.sfx.tie();
    }
    if (result.streakBonus) G.message += ' Streak bonus +1!';
    G.hint = '';
    G.phase = 'clash';
    phaseTimer = 0.95;
    announce(G.message);
  }

  function afterTrick() {
    var anchorPlayed = G.playedCard.kind === 'anchor' || G.leadCard.kind === 'anchor';
    var sparkPlayed = G.playedCard.kind === 'spark';
    var aegisLost = G.playedCard.kind === 'aegis' && G.lastResult.winner === 'keeper';
    var keeperSpark = G.leadCard.kind === 'spark';
    var keeperAegisLost = G.leadCard.kind === 'aegis' && G.lastResult.winner === 'player';
    playerDiscard.push(G.playedCard);
    keeperDiscard.push(G.leadCard);
    G.playedCard = null;
    G.leadCard = null;
    firstTrickOfRun = false;

    if (G.keeperLife <= 0 && G.playerLife > 0) return duelWon();
    if (G.playerLife <= 0) return defeat();

    refill();
    if (sparkPlayed) drawCards(playerDeck, playerDiscard, G.playerHand, 2);
    if (aegisLost) drawCards(playerDeck, playerDiscard, G.playerHand, 1);
    if (keeperSpark) drawCards(keeperDeck, keeperDiscard, G.keeperHand, 2);
    if (keeperAegisLost) drawCards(keeperDeck, keeperDiscard, G.keeperHand, 1);
    G.playerHand = G.playerHand.slice(0, 7);
    G.keeperHand = G.keeperHand.slice(0, 7);
    sortHand(G.playerHand);
    sortHand(G.keeperHand);
    G.playerDeckCount = playerDeck.length;
    G.keeperDeckCount = keeperDeck.length;

    if (!anchorPlayed) G.trump = TT.nextSuit(G.trump);
    G.trickNumber++;
    if (anchorPlayed) {
      G.message = 'Anchor holds the tide — ' + TT.suitById(G.trump).name + ' stays trump.';
      G.messageColor = '#bfefff';
    }
    keeperLeads();
  }

  function duelWon() {
    G.keepersBeaten = G.keeperIdx + 1;
    TT.fxBurst(G.fx, 640, 340, '#ffd34d', 70, 380);
    if (G.keeperIdx >= 2) {
      G.screen = 'champion';
      G.phase = 'idle';
      TT.sfx.victory();
      announce('Champion of the Tide. All three keepers beaten.');
      return;
    }
    G.playerLife = Math.min(G.playerMaxLife, G.playerLife + 8);
    G.playerLifeShown = G.playerLife;
    var pool = TT.shuffle(TT.draftPool());
    G.draftChoices = pool.slice(0, 3);
    G.screen = 'draft';
    G.phase = 'idle';
    G.hover = -1;
    TT.sfx.draft();
    announce('Duel won. Draft one of three cards.');
  }

  function defeat() {
    G.screen = 'defeat';
    G.phase = 'idle';
    TT.sfx.defeat();
    announce('Defeat. ' + G.keeper.name + ' holds the crossing.');
  }

  function pickDraft(index) {
    if (G.screen !== 'draft' || index < 0 || index >= G.draftChoices.length) return;
    var card = G.draftChoices[index];
    // The drafted card joins the deck for the rest of the run; hands and discards fold back in.
    playerDeck = TT.shuffle(playerDeck.concat(playerDiscard, G.playerHand, [card]));
    G.deckSize = playerDeck.length;
    G.keeperIdx++;
    TT.sfx.click();
    startDuel();
  }

  function toTitle() {
    G.screen = 'title';
    G.paused = false;
    G.phase = 'idle';
    G.playerHand = [];
    G.keeperHand = [];
    G.leadCard = null;
    G.playedCard = null;
  }

  function update(dt) {
    TT.fxUpdate(G.fx, dt);
    G.keeperHurt = Math.max(0, G.keeperHurt - dt);
    G.playerLifeShown += (G.playerLife - G.playerLifeShown) * Math.min(1, dt * 7);
    G.keeperLifeShown += (G.keeperLife - G.keeperLifeShown) * Math.min(1, dt * 7);
    if (Math.abs(G.playerLife - G.playerLifeShown) < 0.05) G.playerLifeShown = G.playerLife;
    if (Math.abs(G.keeperLife - G.keeperLifeShown) < 0.05) G.keeperLifeShown = G.keeperLife;
    if (G.paused) return;
    if (G.dealT < 1) G.dealT = Math.min(1, G.dealT + dt / 0.75);
    if (G.anim) G.anim.t = Math.min(1, G.anim.t + dt / 0.34);
    if (G.screen !== 'table') return;
    phaseTimer -= dt;
    if (phaseTimer > 0) return;
    if (G.phase === 'deal') keeperLeads();
    else if (G.phase === 'lead') { G.phase = 'await'; G.anim = null; }
    else if (G.phase === 'fly') clash();
    else if (G.phase === 'clash') afterTrick();
  }

  // ---- Input: mouse and keyboard both play the whole game. ----
  function toGameCoords(evt) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left) / rect.width * TT.W,
      y: (evt.clientY - rect.top) / rect.height * TT.H
    };
  }
  function inside(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

  function hoverAt(p) {
    var L = TT.layout(G);
    if (G.paused) return inside(p, L.resumeBtn) ? 'resume' : -1;
    if (G.screen === 'title') return inside(p, L.startBtn) ? 'start' : -1;
    if (G.screen === 'draft') {
      for (var i = 0; i < L.draftCards.length; i++) if (inside(p, L.draftCards[i])) return 'draft' + i;
      return -1;
    }
    if (G.screen === 'champion' || G.screen === 'defeat') {
      if (inside(p, L.againBtn)) return 'again';
      if (inside(p, L.titleBtn)) return 'title';
      return -1;
    }
    if (G.screen === 'table' && G.phase === 'await') {
      for (var j = L.playerCards.length - 1; j >= 0; j--) {
        var r = L.playerCards[j];
        if (inside(p, { x: r.x, y: r.y - 26, w: r.w, h: r.h + 26 })) return j;
      }
    }
    return -1;
  }

  canvas.addEventListener('pointermove', function (evt) {
    G.hover = hoverAt(toGameCoords(evt));
    canvas.style.cursor = G.hover === -1 ? 'default' : 'pointer';
  });
  canvas.addEventListener('pointerdown', function (evt) {
    TT.audioUnlock();
    var p = toGameCoords(evt);
    var hit = hoverAt(p);
    if (G.paused) { if (hit === 'resume') G.paused = false; return; }
    if (G.screen === 'title' && hit === 'start') { TT.sfx.click(); startRun(); }
    else if (G.screen === 'table' && typeof hit === 'number' && hit >= 0) playCard(hit);
    else if (G.screen === 'draft' && typeof hit === 'string') pickDraft(Number(hit.slice(5)));
    else if ((G.screen === 'champion' || G.screen === 'defeat') && hit === 'again') startRun();
    else if ((G.screen === 'champion' || G.screen === 'defeat') && hit === 'title') toTitle();
  });

  window.addEventListener('keydown', function (evt) {
    var key = evt.key.toLowerCase();
    TT.audioUnlock();
    if (key === 'm') { G.muted = TT.audioToggleMute(); return; }
    if (key === 'p' || key === 'escape') {
      if (G.screen === 'table') G.paused = !G.paused;
      return;
    }
    if (G.paused) return;
    if (key === 'r' && G.screen !== 'title') { startRun(); return; }
    if ((key === 'enter' || key === ' ') && G.screen === 'title') { evt.preventDefault(); startRun(); return; }
    if ((key === 'enter' || key === ' ') && (G.screen === 'champion' || G.screen === 'defeat')) {
      evt.preventDefault(); startRun(); return;
    }
    var n = parseInt(key, 10);
    if (n >= 1 && n <= 7) {
      if (G.screen === 'table') playCard(n - 1);
      else if (G.screen === 'draft') pickDraft(n - 1);
    }
  });

  function fitCanvas() {
    var scale = Math.min(window.innerWidth / TT.W, window.innerHeight / TT.H);
    canvas.style.width = Math.floor(TT.W * scale) + 'px';
    canvas.style.height = Math.floor(TT.H * scale) + 'px';
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    TT.render(ctx, G, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
