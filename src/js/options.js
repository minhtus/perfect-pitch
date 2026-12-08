// Shared settings fields. Every tab builds its settings bar from these, so the same
// option always has the same name, label and behaviour. Values are stored per tab.
(function (root) {
  'use strict';
  const M = root.Music;

  const QUALITY_OPTIONS = Object.keys(M.QUALITIES).map(function (q) { return [q, M.QUALITIES[q].label]; });

  const Options = {
    clef: function () {
      return { key: 'clef', label: 'Clef', type: 'select', options: [['treble', 'Treble'], ['bass', 'Bass'], ['both', 'Both']] };
    },

    // options: [[value, label]]; labels should describe the range in words (no note examples)
    range: function (options) {
      return { key: 'range', label: 'Range', type: 'select', options: options };
    },

    // The staff ranges shared by Read notes and Read chords.
    staffRange: function () {
      return Options.range([
        ['beginner', 'Middle C position'],
        ['staff', 'Staff'],
        ['ledger', 'Staff + 2 ledger lines'],
        ['wide', 'Staff + 4 ledger lines'],
      ]);
    },

    // Octave ranges shared by the hearing tabs (values index Core.HEAR_OCTAVES).
    octaveRange: function () {
      return Options.range([['1', '1 octave (C4–B4)'], ['2', '2 octaves (C3–B4)'], ['3', '3 octaves (C3–B5)']]);
    },

    answerBy: function (options) {
      return { key: 'answerBy', label: 'Answer by', type: 'select', options: options };
    },

    accidentals: function () {
      return { key: 'accidentals', label: '♯ and ♭', type: 'check' };
    },

    chordTypes: function () {
      return { key: 'qualities', label: 'Chord types', type: 'multi', options: QUALITY_OPTIONS };
    },

    inversions: function () {
      return { key: 'inversions', label: 'Inversions', type: 'check' };
    },

    playback: function () {
      return { key: 'playback', label: 'Play as', type: 'select', options: [
        ['block', 'Block'], ['arpeggio', 'Broken'], ['both', 'Broken, then block']] };
    },

    // Rename settings saved by older versions: { oldKey: [newKey, convert(oldValue)] }.
    migrate: function (settings, renames) {
      Object.keys(renames).forEach(function (oldKey) {
        if (!(oldKey in settings)) return;
        const r = renames[oldKey];
        settings[r[0]] = r[1] ? r[1](settings[oldKey]) : settings[oldKey];
        delete settings[oldKey];
      });
      return settings;
    },
  };

  root.Options = Options;
})(window);
