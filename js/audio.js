// Small piano-like synth on the Web Audio API. No samples, works offline.
// The AudioContext is created lazily on the first user gesture (browser autoplay rules).
(function (root) {
  'use strict';
  let ctx = null;
  let master = null;
  let voices = []; // sounding notes, so a new sound can cut them off

  function ensure() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(midiNote, when, duration, velocity) {
    const freq = root.Music.midiToFreq(midiNote);
    const t = when;
    const out = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(8000, freq * 8), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 2), t + duration);
    filter.connect(out);
    out.connect(master);
    const voice = { out: out, oscs: [] };
    voices.push(voice);

    const peak = 0.28 * (velocity || 1);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    out.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.25);
    out.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    // Partials: fundamental + a few slightly detuned harmonics.
    [[1, 1, 'triangle'], [2, 0.35, 'sine'], [3, 0.12, 'sine'], [1.003, 0.4, 'sine']].forEach(function (p) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = p[2];
      osc.frequency.value = freq * p[0];
      g.gain.value = p[1];
      osc.connect(g);
      g.connect(filter);
      osc.start(t);
      osc.stop(t + duration + 0.05);
      voice.oscs.push(osc);
    });
    voice.oscs[0].onended = function () { voices = voices.filter(function (v) { return v !== voice; }); };
  }

  // Fade out everything still sounding (40ms, no click) and cancel notes not started yet.
  function stop() {
    if (!ctx) return;
    const now = ctx.currentTime;
    voices.forEach(function (v) {
      v.out.gain.cancelScheduledValues(now);
      v.out.gain.setValueAtTime(Math.max(0.0001, v.out.gain.value), now);
      v.out.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      v.oscs.forEach(function (o) { try { o.stop(now + 0.05); } catch (e) { /* not started yet */ } });
    });
    voices = [];
  }

  const Audio = {
    unlock: ensure,
    stop: stop,
    playNotes: function (midis, opts) {
      const o = opts || {};
      if (!ensure()) return 0;
      const start = ctx.currentTime + 0.02;
      const gap = o.arpeggio ? (o.gap || 0.32) : 0;
      const dur = o.duration || 1.6;
      midis.forEach(function (m, i) { tone(m, start + i * gap, dur, o.velocity); });
      let lastStart = (midis.length - 1) * gap;
      if (o.arpeggio && o.thenBlock) {
        const blockAt = start + midis.length * gap + 0.15;
        midis.forEach(function (m) { tone(m, blockAt, dur, o.velocity); });
        lastStart = midis.length * gap + 0.15;
      }
      return 0.02 + lastStart + dur; // seconds until the last note has died away
    },
    playNote: function (m, opts) { return Audio.playNotes([m], opts); },
  };

  root.PPAudio = Audio;
})(window);
