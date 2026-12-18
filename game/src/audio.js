// Trump Tide — synthesised sound. One job: short WebAudio tones, no audio files.
// The context is created on the first user gesture, as browsers require.
(function () {
  'use strict';
  var TT = (window.TT = window.TT || {});
  var ctx = null;
  var muted = false;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  TT.audioUnlock = function () { ensure(); };
  TT.audioToggleMute = function () { muted = !muted; return muted; };
  TT.audioMuted = function () { return muted; };

  function tone(freq, dur, type, gain, delay, slideTo) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, gain, delay, freq) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buf;
    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 1200;
    var g = ac.createGain();
    g.gain.setValueAtTime(gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  }

  TT.sfx = {
    deal: function () { noise(0.09, 0.05, 0, 2400); },
    play: function () { noise(0.12, 0.09, 0, 900); tone(220, 0.1, 'triangle', 0.06); },
    clash: function () { noise(0.16, 0.12, 0, 500); tone(140, 0.18, 'square', 0.05, 0, 70); },
    winTrick: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.1, i * 0.07); }); },
    loseTrick: function () { tone(196, 0.28, 'sine', 0.13, 0, 98); noise(0.2, 0.06, 0, 300); },
    tie: function () { tone(330, 0.18, 'triangle', 0.09); tone(311, 0.22, 'triangle', 0.09, 0.1); },
    draft: function () { [659, 880, 1047].forEach(function (f, i) { tone(f, 0.22, 'sine', 0.1, i * 0.09); }); },
    heal: function () { tone(587, 0.2, 'sine', 0.08, 0, 880); },
    victory: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.11, i * 0.13); }); },
    defeat: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.4, 'sine', 0.11, i * 0.18); }); },
    click: function () { tone(740, 0.06, 'triangle', 0.06); }
  };
})();
