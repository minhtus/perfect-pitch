// Exercise content, adaptive picking and saved stats. No DOM access here.
(function (root) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./music.js') : root.Music;

  // ---------- Note reading ----------
  // Inclusive diatonic step ranges (see Music.step: C4 = 28).
  const NOTE_RANGES = {
    treble: {
      beginner: [28, 32], // C4 – G4
      staff: [29, 39],    // D4 – G5
      ledger: [26, 42],   // A3 – C6
      wide: [24, 46],     // F3 – G6 (up to 4 ledger lines)
    },
    bass: {
      beginner: [24, 28], // F3 – C4
      staff: [17, 27],    // F2 – B3
      ledger: [14, 30],   // C2 – E4
      wide: [10, 35],     // F1 – C5 (up to 4 ledger lines)
    },
  };

  function noteItems(settings) {
    const clefs = settings.clef === 'both' ? ['treble', 'bass'] : [settings.clef];
    const accs = settings.accidentals ? [0, 1, -1] : [0];
    const items = [];
    clefs.forEach(function (clef) {
      const r = NOTE_RANGES[clef][settings.range];
      for (let s = r[0]; s <= r[1]; s++) {
        accs.forEach(function (acc) {
          const n = M.fromStep(s, acc);
          // Skip E#, B#, Fb, Cb: correct but confusing at this stage.
          if ((acc === 1 && (n.letter === 'E' || n.letter === 'B')) ||
              (acc === -1 && (n.letter === 'F' || n.letter === 'C'))) return;
          items.push({ key: clef + ':' + M.key(n), clef, note: n });
        });
      }
    });
    return items;
  }

  // ---------- Chords ----------
  const NATURAL_ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map(function (l) { return [l, 0]; });
  const ACCIDENTAL_ROOTS = [['B', -1], ['E', -1], ['A', -1], ['D', -1], ['F', 1]];

  // Keep chords inside a readable window on the staff.
  const CHORD_WINDOW = { treble: [26, 41], bass: [14, 30] };
  // "Wider range": extra octave placements allowed if they fit here.
  const WIDE_WINDOW = { treble: [24, 46], bass: [10, 35] };

  function fits(chord, win) {
    return M.step(chord.notes[0]) >= win[0] && M.step(chord.notes[chord.notes.length - 1]) <= win[1];
  }

  function placeChord(rootLetter, rootAcc, quality, inversion, clef) {
    const octave = clef === 'treble' ? 4 : (M.letterIndex(rootLetter) >= 3 ? 2 : 3);
    let chord = M.buildChord(M.note(rootLetter, rootAcc, octave), quality, inversion);
    const win = CHORD_WINDOW[clef];
    const top = function (c) { return M.step(c.notes[c.notes.length - 1]); };
    const bottom = function (c) { return M.step(c.notes[0]); };
    if (top(chord) > win[1]) chord = M.buildChord(M.note(rootLetter, rootAcc, octave - 1), quality, inversion);
    else if (bottom(chord) < win[0]) chord = M.buildChord(M.note(rootLetter, rootAcc, octave + 1), quality, inversion);
    return chord;
  }

  function inversionsFor(quality, allowInversions) {
    if (!allowInversions) return [0];
    return M.QUALITIES[quality].intervals.map(function (_, i) { return i; });
  }

  function chordReadingItems(settings) {
    const roots = NATURAL_ROOTS.concat(settings.accidentals ? ACCIDENTAL_ROOTS : []);
    const clefs = settings.clef === 'both' ? ['treble', 'bass'] : [settings.clef];
    const items = [];
    clefs.forEach(function (clef) {
      settings.qualities.forEach(function (q) {
        inversionsFor(q, settings.inversions).forEach(function (inv) {
          roots.forEach(function (r) {
            const base = placeChord(r[0], r[1], q, inv, clef);
            if (M.maxAbsAccidental(base) > 1) return; // no double sharps/flats
            const shifts = settings.range === 'wide' ? [-1, 0, 1] : [0];
            shifts.forEach(function (d) {
              const chord = d === 0 ? base
                : M.buildChord(M.note(base.root.letter, base.root.acc, base.root.octave + d), q, inv);
              if (d !== 0 && !fits(chord, WIDE_WINDOW[clef])) return;
              items.push({ key: clef + ':' + M.chordKey(chord) + '/o' + chord.root.octave, clef, chord });
            });
          });
        });
      });
    });
    return items;
  }

  function shuffle(arr, rng) {
    const r = rng || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Multiple-choice chord names: the answer plus close distractors
  // (same root/other type first, then neighbouring roots/same type, then anything).
  function chordChoices(item, items, count, rng) {
    const target = item.chord;
    const correct = M.chordName(target);
    const seen = {};
    seen[correct] = true;
    const cands = [];
    items.forEach(function (i) {
      const name = M.chordName(i.chord);
      if (seen[name]) return;
      seen[name] = true;
      cands.push(i.chord);
    });
    const sameRoot = function (c) { return c.root.letter === target.root.letter && c.root.acc === target.root.acc; };
    const letterDist = function (c) {
      const d = Math.abs(M.letterIndex(c.root.letter) - M.letterIndex(target.root.letter));
      return Math.min(d, 7 - d);
    };
    const tier1 = shuffle(cands.filter(sameRoot), rng);
    const tier2 = shuffle(cands.filter(function (c) {
      return !sameRoot(c) && c.quality === target.quality && letterDist(c) <= 2;
    }), rng);
    const tier3 = shuffle(cands.filter(function (c) { return tier1.indexOf(c) < 0 && tier2.indexOf(c) < 0; }), rng);
    const wanted = Math.min(count, cands.length + 1) - 1;
    const picks = tier1.slice(0, Math.min(2, tier1.length, wanted));
    [tier2, tier3, tier1].forEach(function (tier) {
      tier.forEach(function (c) { if (picks.length < wanted && picks.indexOf(c) < 0) picks.push(c); });
    });
    return shuffle([correct].concat(picks.map(M.chordName)), rng);
  }

  // ---------- Hearing single notes ----------
  const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];
  const PC_SPELLING = [['C', 0], ['C', 1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]];
  const ALT_SPELLING = { 1: 'D♭', 3: 'D♯', 6: 'G♭', 8: 'G♯', 10: 'A♯' };

  function hearNoteItems(settings) {
    const pcs = settings.accidentals ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : WHITE_PCS;
    return pcs.map(function (pc) {
      const sp = PC_SPELLING[pc];
      const name = M.name(M.note(sp[0], sp[1], 4)) + (ALT_SPELLING[pc] ? '/' + ALT_SPELLING[pc] : '');
      return { key: 'n:' + pc, pc: pc, label: name };
    });
  }

  // A spelled note for pitch class pc in the given octave (C4 = octave 4).
  function noteForPc(pc, octave) {
    const sp = PC_SPELLING[pc];
    return M.note(sp[0], sp[1], octave);
  }

  // Listening: stats are per quality (+ inversion); the root is random each time.
  function listeningItems(settings) {
    const items = [];
    settings.qualities.forEach(function (q) {
      inversionsFor(q, settings.inversions).forEach(function (inv) {
        items.push({ key: q + '/i' + inv, quality: q, inversion: inv });
      });
    });
    return items;
  }

  function randomListeningChord(item, rng) {
    const r = rng || Math.random;
    const roots = NATURAL_ROOTS.concat(ACCIDENTAL_ROOTS);
    for (let tries = 0; tries < 20; tries++) {
      const pick = roots[Math.floor(r() * roots.length)];
      const chord = placeChord(pick[0], pick[1], item.quality, item.inversion, 'bass');
      if (M.maxAbsAccidental(chord) <= 1) {
        // Move up an octave so it sounds in a comfortable middle register.
        return M.buildChord(M.note(chord.root.letter, chord.root.acc, chord.root.octave + 1), item.quality, item.inversion);
      }
    }
    return M.buildChord(M.note('C', 0, 4), item.quality, item.inversion);
  }

  // ---------- Adaptive picking ----------
  // Weak (often missed or slow) items come up more often; unseen items get a small boost.
  function itemWeight(stat) {
    if (!stat || stat.c + stat.w === 0) return 2;
    const n = stat.c + stat.w;
    const errorRate = (stat.w + 0.5) / (n + 1);
    const avgSec = stat.ms / Math.max(1, stat.c + stat.w) / 1000;
    const slowness = Math.min(2, Math.max(0, avgSec - 2) / 2);
    return 1 + 6 * errorRate + slowness;
  }

  function pickWeighted(items, statsFor, lastKey, rng) {
    const r = rng || Math.random;
    const pool = items.length > 1 ? items.filter(function (i) { return i.key !== lastKey; }) : items;
    const weights = pool.map(function (i) { return itemWeight(statsFor(i.key)); });
    const total = weights.reduce(function (a, b) { return a + b; }, 0);
    let x = r() * total;
    for (let i = 0; i < pool.length; i++) {
      x -= weights[i];
      if (x < 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  // ---------- Stats & settings storage ----------
  const STORE_KEY = 'perfectPitch.v1';

  function memoryStorage() {
    const data = {};
    return {
      getItem: function (k) { return k in data ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); },
    };
  }

  function safeStorage() {
    try {
      const s = root.localStorage;
      s.setItem('__pp_test', '1');
      return s;
    } catch (e) {
      return memoryStorage();
    }
  }

  function createStore(storage) {
    const st = storage || safeStorage();
    let state;
    try { state = JSON.parse(st.getItem(STORE_KEY)) || {}; } catch (e) { state = {}; }
    state.modes = state.modes || {};
    state.settings = state.settings || {};
    state.days = state.days || {};

    function save() {
      try { st.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
    }
    function mode(m) {
      if (!state.modes[m]) state.modes[m] = { items: {}, c: 0, w: 0, bestStreak: 0 };
      return state.modes[m];
    }
    function today() {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    return {
      statsFor: function (m, itemKey) { return mode(m).items[itemKey]; },
      record: function (m, itemKey, correct, ms, streak, label) {
        const md = mode(m);
        const s = md.items[itemKey] || (md.items[itemKey] = { c: 0, w: 0, ms: 0 });
        if (label) s.label = label;
        if (correct) { s.c++; md.c++; } else { s.w++; md.w++; }
        s.ms += Math.min(ms, 20000);
        md.bestStreak = Math.max(md.bestStreak, streak || 0);
        const day = state.days[today()] || (state.days[today()] = {});
        day[m] = (day[m] || 0) + 1;
        save();
      },
      summary: function (m) {
        const md = mode(m);
        const keys = Object.keys(md.items);
        const weakest = keys
          .map(function (k) { const s = md.items[k]; return { key: k, label: s.label, c: s.c, w: s.w, n: s.c + s.w, weight: itemWeight(s) }; })
          .filter(function (x) { return x.w > 0; })
          .sort(function (a, b) { return b.weight - a.weight; })
          .slice(0, 5);
        const totalMs = keys.reduce(function (a, k) { return a + md.items[k].ms; }, 0);
        const n = md.c + md.w;
        return {
          total: n,
          accuracy: n ? md.c / n : null,
          avgSec: n ? totalMs / n / 1000 : null,
          bestStreak: md.bestStreak,
          today: (state.days[today()] || {})[m] || 0,
          weakest,
        };
      },
      resetMode: function (m) { delete state.modes[m]; save(); },
      // Move items whose key starts with prefix from one exercise's stats to another's.
      moveItems: function (from, to, prefix) {
        const src = state.modes[from];
        if (!src) return;
        const keys = Object.keys(src.items).filter(function (k) { return k.indexOf(prefix) === 0; });
        if (!keys.length) return;
        const dst = mode(to);
        keys.forEach(function (k) {
          const s = src.items[k];
          dst.items[k] = s; dst.c += s.c; dst.w += s.w;
          src.c -= s.c; src.w -= s.w;
          delete src.items[k];
        });
        save();
      },
      getSettings: function (m, defaults) {
        return Object.assign({}, defaults, state.settings[m] || {});
      },
      setSettings: function (m, s) { state.settings[m] = s; save(); },
    };
  }

  const api = {
    NOTE_RANGES, noteItems, chordReadingItems, chordChoices, listeningItems, hearNoteItems, noteForPc, randomListeningChord, placeChord,
    itemWeight, pickWeighted, createStore, memoryStorage,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(typeof window !== 'undefined' ? window : this);
