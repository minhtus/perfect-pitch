// Shared settings fields. Every tab builds its settings bar from these, so the same
// option always has the same name, label and behaviour. Values are stored per tab.
(function (root) {
  'use strict';
  const M = root.Music, t = root.I18n.t;

  const TRIAD_OPTIONS = M.TRIADS.map(function (q) { return [q, M.QUALITIES[q].label]; });

  const Options = {
    clef: function () {
      return { key: 'clef', label: t('opt.clef'), type: 'select', options: ['treble', 'bass', 'both'].map(function (c) { return [c, t('opt.clef.' + c)]; }) };
    },

    // options: [[value, label]]; labels should describe the range in words (no note examples)
    range: function (options) {
      return { key: 'range', label: t('opt.range'), type: 'select', options: options };
    },

    // The staff ranges shared by Read notes and Read chords.
    staffRange: function () {
      return Options.range(['beginner', 'staff', 'ledger', 'wide'].map(function (r) { return [r, t('opt.range.' + r)]; }));
    },

    // Octave ranges shared by the hearing tabs (values index Core.HEAR_OCTAVES).
    octaveRange: function () {
      return Options.range([['1', 'C4', 'B4'], ['2', 'C3', 'B4'], ['3', 'C3', 'B5']].map(function (o) {
        return [o[0], t('opt.octaves', { count: Number(o[0]), from: o[1], to: o[2] })];
      }));
    },

    answerBy: function (options) {
      return { key: 'answerBy', label: t('opt.answerBy'), type: 'select', options: options };
    },

    accidentals: function () {
      return { key: 'accidentals', label: t('opt.accidentals'), type: 'check' };
    },

    // Chord types are picked as triads plus "Add 7ths"; settings.qualities (what the exercises
    // use) is worked out from them by withChordTypes.
    chordTypes: function () {
      return { key: 'triads', label: t('opt.chordTypes'), type: 'multi', options: TRIAD_OPTIONS };
    },

    sevenths: function () {
      return { key: 'sevenths', label: t('opt.sevenths'), type: 'check' };
    },

    // Fill settings.qualities from triads + sevenths. Settings saved before these existed only
    // have qualities: keep the same triads, and turn 7ths on if any 7th chord was picked.
    withChordTypes: function (settings) {
      if (!Array.isArray(settings.triads)) {
        const old = settings.qualities || ['maj', 'min'];
        settings.triads = M.TRIADS.filter(function (tr) { return old.some(function (q) { return M.QUALITIES[q] && M.QUALITIES[q].triad === tr; }); });
        settings.sevenths = old.some(function (q) { return M.QUALITIES[q] && M.QUALITIES[q].seventh !== 'none'; });
      }
      if (!settings.triads.length) settings.triads = ['maj'];
      settings.sevenths = !!settings.sevenths;
      settings.qualities = M.chordTypes(settings.triads, settings.sevenths);
      return settings;
    },

    inversions: function () {
      return { key: 'inversions', label: t('opt.inversions'), type: 'check' };
    },

    playback: function () {
      return { key: 'playback', label: t('opt.playback'), type: 'select',
        options: ['block', 'arpeggio', 'both'].map(function (p) { return [p, t('opt.playback.' + p)]; }) };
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
