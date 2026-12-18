// Trump Tide — card data, decks and trick rules. One job: what cards are and who wins a trick.
// Classic script (no modules) so the game also opens straight from file:// offline.
(function () {
  'use strict';
  var TT = (window.TT = window.TT || {});

  // Suits are told apart by colour AND shape AND name, never by text alone.
  TT.SUITS = [
    { id: 'sun',   name: 'SUN',   color: '#f2a81d', dark: '#9a5b00', soft: '#ffe9bd', shape: 'circle' },
    { id: 'tide',  name: 'TIDE',  color: '#2e9be6', dark: '#0f5d94', soft: '#d3ecff', shape: 'wave' },
    { id: 'thorn', name: 'THORN', color: '#43b04c', dark: '#1f6b2a', soft: '#dcf5dc', shape: 'triangle' }
  ];
  TT.suitById = function (id) {
    for (var i = 0; i < TT.SUITS.length; i++) if (TT.SUITS[i].id === id) return TT.SUITS[i];
    return TT.SUITS[0];
  };
  TT.nextSuit = function (id) {
    var order = ['sun', 'tide', 'thorn'];
    return order[(order.indexOf(id) + 1) % 3];
  };

  // One card = one thing. Every effect is one short line, worded the same way everywhere.
  var SPECIALS = {
    plain:  { label: '',       effect: 'Higher value wins.' },
    mirror: { label: 'MIRROR', effect: 'Counts as foe value +1.' },
    aegis:  { label: 'AEGIS',  effect: 'Lose: no damage, draw 1.' },
    spark:  { label: 'SPARK',  effect: 'After trick: draw 2.' },
    anchor: { label: 'ANCHOR', effect: 'Tide does not rotate.' },
    ember:  { label: 'EMBER',  effect: '+3 value while trump.' },
    mend:   { label: 'MEND',   effect: 'Win trick: heal 2.' },
    surge:  { label: 'SURGE',  effect: '+3 value on a streak.' }
  };
  var EPITHET = { 2: 'Pebble', 3: 'Seed', 4: 'Spark', 5: 'Wave', 6: 'Flame', 7: 'Blade', 8: 'Banner', 9: 'Crown', 10: 'Summit' };

  var nextId = 1;
  TT.makeCard = function (suit, value, kind) {
    kind = kind || 'plain';
    var s = TT.suitById(suit);
    var name = kind === 'plain'
      ? s.name.charAt(0) + s.name.slice(1).toLowerCase() + ' ' + (EPITHET[value] || 'Card')
      : SPECIALS[kind].label.charAt(0) + SPECIALS[kind].label.slice(1).toLowerCase() + ' of ' + s.name.charAt(0) + s.name.slice(1).toLowerCase();
    return {
      id: nextId++, suit: suit, value: value, kind: kind,
      name: name, label: SPECIALS[kind].label, effect: SPECIALS[kind].effect
    };
  };

  function plains(values) {
    var out = [];
    TT.SUITS.forEach(function (s) {
      values.forEach(function (v) { out.push(TT.makeCard(s.id, v, 'plain')); });
    });
    return out;
  }

  // The player's starting deck: 21 cards. Draft picks are added to this between duels.
  TT.playerDeck = function () {
    var deck = plains([3, 5, 6, 7, 8, 10]);
    deck.push(TT.makeCard('tide', 5, 'mirror'));
    deck.push(TT.makeCard('thorn', 3, 'aegis'));
    deck.push(TT.makeCard('sun', 5, 'spark'));
    return deck;
  };

  // Three keepers, weakest first. Later keepers hold higher cards and more specials.
  TT.KEEPERS = [
    { name: 'Pell the Ferryman', title: 'Keeper I', life: 16, hue: '#2e9be6', horn: 0,
      blurb: 'Leads whatever the river hands him.' },
    { name: 'Sister Bramble', title: 'Keeper II', life: 22, hue: '#43b04c', horn: 1,
      blurb: 'Saves her trump for your best card.' },
    { name: 'The Tide Warden', title: 'Keeper III', life: 28, hue: '#f2a81d', horn: 2,
      blurb: 'Reads the tide two tricks ahead.' }
  ];
  TT.keeperDeck = function (level) {
    var deck;
    if (level === 0) {
      deck = plains([2, 3, 4, 5, 6, 7]);
      deck.push(TT.makeCard('thorn', 3, 'aegis'));
    } else if (level === 1) {
      deck = plains([3, 4, 5, 6, 7, 9]);
      deck.push(TT.makeCard('sun', 6, 'ember'));
      deck.push(TT.makeCard('tide', 5, 'spark'));
      deck.push(TT.makeCard('thorn', 6, 'anchor'));
    } else {
      deck = plains([4, 5, 6, 7, 8, 10]);
      deck.push(TT.makeCard('tide', 5, 'mirror'));
      deck.push(TT.makeCard('sun', 6, 'ember'));
      deck.push(TT.makeCard('thorn', 7, 'mend'));
      deck.push(TT.makeCard('tide', 4, 'surge'));
      deck.push(TT.makeCard('sun', 6, 'anchor'));
    }
    return deck;
  };

  // Draft pool: strong, simple choices. Pick 1 of 3 after each won duel.
  TT.draftPool = function () {
    return [
      TT.makeCard('sun', 10, 'plain'), TT.makeCard('tide', 10, 'plain'), TT.makeCard('thorn', 10, 'plain'),
      TT.makeCard('sun', 9, 'plain'), TT.makeCard('tide', 9, 'plain'), TT.makeCard('thorn', 9, 'plain'),
      TT.makeCard('sun', 5, 'mirror'), TT.makeCard('tide', 6, 'ember'), TT.makeCard('thorn', 7, 'mend'),
      TT.makeCard('sun', 4, 'surge'), TT.makeCard('tide', 6, 'anchor'), TT.makeCard('thorn', 3, 'aegis'),
      TT.makeCard('tide', 5, 'spark'), TT.makeCard('thorn', 6, 'ember')
    ];
  };

  TT.shuffle = function (arr, rng) {
    rng = rng || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  // Effective value of a card in a trick. ctx: { trump, foeCard, streak }
  TT.effectiveValue = function (card, ctx) {
    var v = card.value;
    if (card.kind === 'mirror' && ctx.foeCard) v = ctx.foeCard.value + 1;
    if (card.kind === 'ember' && card.suit === ctx.trump) v += 3;
    if (card.kind === 'surge' && ctx.streak >= 1) v += 3;
    return v;
  };

  // Resolve one trick. Trump beats non-trump whatever the values; inside a class the
  // higher effective value wins; an exact tie wounds both sides for 1.
  // Returns { winner: 'player'|'keeper'|'tie', damage, playerEff, keeperEff, streakBonus }
  TT.resolveTrick = function (playerCard, keeperCard, trump, playerStreak, keeperStreak) {
    var pEff = TT.effectiveValue(playerCard, { trump: trump, foeCard: keeperCard, streak: playerStreak });
    var kEff = TT.effectiveValue(keeperCard, { trump: trump, foeCard: playerCard, streak: keeperStreak });
    var pTrump = playerCard.suit === trump;
    var kTrump = keeperCard.suit === trump;
    var winner;
    if (pTrump !== kTrump) winner = pTrump ? 'player' : 'keeper';
    else if (pEff !== kEff) winner = pEff > kEff ? 'player' : 'keeper';
    else winner = 'tie';
    var damage = 0, streakBonus = 0;
    if (winner !== 'tie') {
      var diff = Math.abs(pEff - kEff);
      damage = 2 + Math.min(3, Math.floor(diff / 2));
      var streak = winner === 'player' ? playerStreak : keeperStreak;
      if (streak >= 1) { streakBonus = 1; damage += 1; } // second win in a row hits harder
    }
    return { winner: winner, damage: damage, playerEff: pEff, keeperEff: kEff, streakBonus: streakBonus };
  };

  // Would this card, played now, win the trick? Drives the gold glow on playable answers.
  TT.wouldWin = function (card, foeCard, trump, streak, foeStreak) {
    return TT.resolveTrick(card, foeCard, trump, streak, foeStreak).winner === 'player';
  };
})();
