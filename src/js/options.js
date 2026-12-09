// Shared settings fields. Every tab builds its settings bar from these, so the same
// option always has the same name, label and behaviour. Values are stored per tab.
(function (root) {
  'use strict';
  const M = root.Music, t = root.I18n.t;

  const TRIAD_OPTIONS = M.TRIADS.map(function (q) { return [q, M.QUALITIES[q].label]; });
  const SEVENTHS = '7ths';         // the "+ 7ths" item in the chord types checklist
  const SHARED = 'chordTypes';     // settings shared by every chord tab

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

    // Chord types: the triads, plus "+ 7ths" (the 7th chords built on them), in one checklist.
    // Shared by Read chords and Hear chords (see withChordTypes / saveChordTypes).
    chordTypes: function () {
      return {
        key: 'types', label: t('opt.chordTypes'), type: 'multi',
        options: TRIAD_OPTIONS.concat([[SEVENTHS, t('opt.sevenths'), 'sep']]),
        valid: function (set) { return set.some(function (v) { return v !== SEVENTHS; }); }, // at least one triad
      };
    },

    // Fill settings.types (the checklist) and settings.qualities (what the exercise uses) from the
    // shared choice. The first time, it comes from this tab's older saved settings: triads +
    // sevenths (v0.2), or qualities (before), turning 7ths on if any 7th chord was picked.
    withChordTypes: function (settings, store) {
      let shared = store.getSettings(SHARED, {});
      if (!Array.isArray(shared.triads)) {
        let triads = settings.triads, sevenths = settings.sevenths;
        if (!Array.isArray(triads)) {
          const old = settings.qualities || ['maj', 'min'];
          triads = M.TRIADS.filter(function (tr) { return old.some(function (q) { return M.QUALITIES[q] && M.QUALITIES[q].triad === tr; }); });
          sevenths = old.some(function (q) { return M.QUALITIES[q] && M.QUALITIES[q].seventh !== 'none'; });
        }
        shared = { triads: triads.length ? triads : ['maj'], sevenths: !!sevenths };
        store.setSettings(SHARED, shared);
      }
      ['triads', 'sevenths'].forEach(function (k) { delete settings[k]; });
      settings.types = shared.triads.concat(shared.sevenths ? [SEVENTHS] : []);
      settings.qualities = M.chordTypes(shared.triads, shared.sevenths);
      return settings;
    },

    // Before a tab saves its settings: store the checklist as the shared choice (both tabs read
    // it), and keep it out of the tab's own settings.
    saveChordTypes: function (settings, store) {
      const types = settings.types || [];
      store.setSettings(SHARED, {
        triads: M.TRIADS.filter(function (tr) { return types.indexOf(tr) >= 0; }),
        sevenths: types.indexOf(SEVENTHS) >= 0,
      });
      ['types', 'qualities', 'triads', 'sevenths'].forEach(function (k) { delete settings[k]; });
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
