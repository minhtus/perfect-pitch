// Shared settings fields. Every tab builds its settings bar from these, so the same
// option always has the same name, label and behaviour. Values are stored per tab.
(function (root) {
  'use strict';
  const M = root.Music;

  const QUALITY_OPTIONS = Object.keys(M.QUALITIES).map(function (q) { return [q, M.QUALITIES[q].label]; });

  // Format a step range as "C4–G4".
  function span(lowStep, highStep) {
    return M.name(M.fromStep(lowStep), true) + '–' + M.name(M.fromStep(highStep), true);
  }

  const Options = {
    span: span,

    clef: function () {
      return { key: 'clef', label: 'Clef', type: 'select', options: [['treble', 'Treble'], ['bass', 'Bass'], ['both', 'Both']] };
    },

    // options: [[value, label]] or function(values) -> [[value, label]] (labels should show the notes)
    range: function (options) {
      return { key: 'range', label: 'Range', type: 'select', options: options };
    },

    answerBy: function (options) {
      return { key: 'answerBy', label: 'Answer by', type: 'select', options: options };
    },

    accidentals: function () {
      return { key: 'accidentals', label: 'Include ♯ and ♭', type: 'check' };
    },

    chordTypes: function () {
      return { key: 'qualities', label: 'Chord types', type: 'multi', options: QUALITY_OPTIONS };
    },

    inversions: function () {
      return { key: 'inversions', label: 'Include inversions', type: 'check' };
    },

    playback: function () {
      return { key: 'playback', label: 'Play as', type: 'select', options: [
        ['block', 'Block (all at once)'], ['arpeggio', 'Broken (one by one)'], ['both', 'Broken, then block']] };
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
