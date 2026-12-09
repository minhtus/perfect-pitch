// Music theory core: note spelling, MIDI numbers, staff steps, chord building.
// Works as a classic browser script (window.Music) and as a CommonJS module (tests).
(function (root) {
  'use strict';
  const t = (typeof module !== 'undefined' && module.exports ? require('./i18n.js') : root.I18n).t;

  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const ACC_SYMBOL = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };

  function note(letter, acc, octave) {
    return { letter, acc: acc || 0, octave };
  }

  function letterIndex(letter) {
    return LETTERS.indexOf(letter);
  }

  function midi(n) {
    return 12 * (n.octave + 1) + NATURAL[letterIndex(n.letter)] + n.acc;
  }

  // Diatonic position: one step per letter. C4 = 28, E4 = 30, F5 = 38.
  function step(n) {
    return n.octave * 7 + letterIndex(n.letter);
  }

  function fromStep(s, acc) {
    const li = ((s % 7) + 7) % 7;
    return note(LETTERS[li], acc || 0, Math.floor(s / 7));
  }

  function name(n, withOctave) {
    return n.letter + ACC_SYMBOL[n.acc] + (withOctave ? n.octave : '');
  }

  function key(n) {
    return n.letter + n.acc + '/' + n.octave;
  }

  function pitchClass(m) {
    return ((m % 12) + 12) % 12;
  }

  // Each interval: [letter steps above root, semitones above root].
  const QUALITIES = {
    maj: { label: t('quality.maj'), suffix: '', triad: 'maj', seventh: 'none', intervals: [[0, 0], [2, 4], [4, 7]] },
    min: { label: t('quality.min'), suffix: 'm', triad: 'min', seventh: 'none', intervals: [[0, 0], [2, 3], [4, 7]] },
    dim: { label: t('quality.dim'), suffix: '°', triad: 'dim', seventh: 'none', intervals: [[0, 0], [2, 3], [4, 6]] },
    aug: { label: t('quality.aug'), suffix: '+', triad: 'aug', seventh: 'none', intervals: [[0, 0], [2, 4], [4, 8]] },
    maj7: { label: t('quality.maj7'), suffix: 'maj7', triad: 'maj', seventh: 'maj', intervals: [[0, 0], [2, 4], [4, 7], [6, 11]] },
    dom7: { label: t('quality.dom7'), suffix: '7', triad: 'maj', seventh: 'min', intervals: [[0, 0], [2, 4], [4, 7], [6, 10]] },
    min7: { label: t('quality.min7'), suffix: 'm7', triad: 'min', seventh: 'min', intervals: [[0, 0], [2, 3], [4, 7], [6, 10]] },
    hdim7: { label: t('quality.hdim7'), suffix: 'ø7', triad: 'dim', seventh: 'min', intervals: [[0, 0], [2, 3], [4, 6], [6, 10]] },
    dim7: { label: t('quality.dim7'), suffix: '°7', triad: 'dim', seventh: 'dim', intervals: [[0, 0], [2, 3], [4, 6], [6, 9]] },
  };

  // Every type is a triad plus an optional seventh (none / min = ♭7 / maj = 7 / dim = 𝄫7).
  // The settings pick triads, and "Add 7ths" adds the 7th chords built on them.
  const TRIADS = ['maj', 'min', 'dim', 'aug'];

  // ['maj', 'min'], true → ['maj', 'min', 'maj7', 'dom7', 'min7'] (in QUALITIES order)
  function chordTypes(triads, sevenths) {
    return Object.keys(QUALITIES).filter(function (q) {
      const d = QUALITIES[q];
      return triads.indexOf(d.triad) >= 0 && (d.seventh === 'none' || sevenths);
    });
  }

  const INVERSION_LABELS = [0, 1, 2, 3].map(function (i) { return t('inversion.' + i); });

  function buildChord(rootNote, quality, inversion) {
    const q = QUALITIES[quality];
    if (!q) throw new Error('Unknown chord quality: ' + quality);
    const rootStep = step(rootNote);
    const rootMidi = midi(rootNote);
    const notes = q.intervals.map(function (iv) {
      const n = fromStep(rootStep + iv[0], 0);
      n.acc = rootMidi + iv[1] - midi(n);
      return n;
    });
    const inv = inversion || 0;
    for (let i = 0; i < inv; i++) {
      const bottom = notes.shift();
      notes.push(note(bottom.letter, bottom.acc, bottom.octave + 1));
    }
    return { root: rootNote, quality, inversion: inv, notes };
  }

  function chordName(chord) {
    return name(chord.root) + QUALITIES[chord.quality].suffix;
  }

  function chordKey(chord) {
    return name(chord.root) + QUALITIES[chord.quality].suffix + '/i' + chord.inversion;
  }

  function maxAbsAccidental(chord) {
    return chord.notes.reduce(function (m, n) { return Math.max(m, Math.abs(n.acc)); }, 0);
  }

  function pitchClassSet(midis) {
    const set = {};
    midis.forEach(function (m) { set[pitchClass(m)] = true; });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }

  // True when the played keys contain exactly the chord's pitch classes (any voicing/octave).
  function matchesChord(midis, chord) {
    const played = pitchClassSet(midis);
    const target = pitchClassSet(chord.notes.map(midi));
    return played.length === target.length && played.every(function (v, i) { return v === target[i]; });
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  const api = {
    LETTERS, NATURAL, QUALITIES, TRIADS, chordTypes, INVERSION_LABELS, ACC_SYMBOL,
    note, letterIndex, midi, step, fromStep, name, key, pitchClass,
    buildChord, chordName, chordKey, maxAbsAccidental, pitchClassSet, matchesChord, midiToFreq,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Music = api;
})(typeof window !== 'undefined' ? window : this);
