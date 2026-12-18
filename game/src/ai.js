// Trump Tide — keeper brains. One job: choose which card the keeper leads face-up.
// The lead is always shown before the player answers, so every keeper choice can be read
// and countered; higher keepers simply waste fewer good cards.
(function () {
  'use strict';
  var TT = (window.TT = window.TT || {});

  // Rough worth of leading a card now: trump and high values threaten, specials have timing.
  function leadScore(card, hand, trump, nextTrump, level) {
    var score = card.value;
    var isTrump = card.suit === trump;
    if (isTrump) score += 4;
    if (card.kind === 'ember' && isTrump) score += 3;
    if (card.kind === 'surge') score += 1;
    if (card.kind === 'mend') score += 1;
    if (card.kind === 'mirror') score -= 2; // weak as a lead: it copies the answer, not the question
    if (card.kind === 'aegis') score -= 2;  // a shield led first shields nothing
    if (card.kind === 'spark') score += 0.5;
    if (card.kind === 'anchor') {
      // Holding the tide is only good when the keeper is rich in the current trump suit.
      var trumpCount = hand.filter(function (c) { return c.suit === trump; }).length;
      score += trumpCount >= 3 ? 3 : -3;
    }
    if (level >= 1) {
      // Save the very best trump for later unless it is the only threat in hand.
      if (isTrump && card.value >= 9) score -= 3.5;
      // A card that becomes trump next trick is worth keeping one trick.
      if (card.suit === nextTrump && card.value >= 8) score -= 2;
    }
    if (level >= 2) {
      if (isTrump && card.value >= 8) score -= 1.5; // the Warden hoards trump harder
      if (card.kind === 'mirror' || card.kind === 'aegis') score -= 1.5;
    }
    return score;
  }

  // Pick the lead. Keeper I is erratic, II picks a decent threat, III near-best with a little noise.
  TT.chooseLead = function (hand, trump, level, rng) {
    rng = rng || Math.random;
    var nextTrump = TT.nextSuit(trump);
    var scored = hand.map(function (card, i) {
      return { i: i, score: leadScore(card, hand, trump, nextTrump, level) };
    });
    if (level === 0) {
      // Ferryman: mostly any card at all, slight lean away from his single best.
      if (rng() < 0.75) return Math.floor(rng() * hand.length);
      scored.sort(function (a, b) { return a.score - b.score; });
      return scored[Math.floor(rng() * Math.max(1, scored.length - 1))].i;
    }
    var noise = level === 1 ? 3.2 : 1.4;
    scored.forEach(function (s) { s.score += rng() * noise; });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored[0].i;
  };
})();
