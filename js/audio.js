window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.Audio = (function () {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, delay) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    isMuted: function () {
      return muted;
    },
    setMuted: function (val) {
      muted = !!val;
    },
    play: function (name) {
      if (muted) return;
      if (name === 'click') {
        tone(520, 0.05, 'triangle', 0.04, 0);
      } else if (name === 'coin') {
        tone(880, 0.08, 'sine', 0.05, 0);
        tone(1174, 0.12, 'sine', 0.05, 0.06);
      } else if (name === 'unlock') {
        tone(523, 0.09, 'triangle', 0.06, 0);
        tone(659, 0.09, 'triangle', 0.06, 0.08);
        tone(784, 0.14, 'triangle', 0.06, 0.16);
      } else if (name === 'launch') {
        tone(440, 0.1, 'triangle', 0.07, 0);
        tone(554, 0.1, 'triangle', 0.07, 0.09);
        tone(659, 0.12, 'triangle', 0.07, 0.18);
        tone(880, 0.24, 'sine', 0.08, 0.27);
      } else if (name === 'event') {
        tone(587, 0.12, 'sine', 0.05, 0);
        tone(494, 0.16, 'sine', 0.05, 0.1);
      } else if (name === 'error') {
        tone(220, 0.12, 'sawtooth', 0.04, 0);
      }
    }
  };
})();
