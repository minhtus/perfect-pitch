// Note reading: a note appears on the staff; name it, or press the exact key.
(function (root) {
  'use strict';
  const M = root.Music, C = root.Core, h = root.UI.h;

  const DEFAULTS = { clef: 'treble', range: 'beginner', accidentals: false, answerBy: 'name' };
  const RANGE_NAMES = [
    ['beginner', 'Around middle C'],
    ['staff', 'Staff only'],
    ['ledger', 'Staff + 2 ledger lines'],
    ['wide', 'Wide, up to 4 ledger lines'],
  ];

  function rangeText(clef, range) {
    const r = C.NOTE_RANGES[clef][range];
    return M.name(M.fromStep(r[0]), true) + '–' + M.name(M.fromStep(r[1]), true);
  }

  // Option labels show the real notes for the chosen clef, e.g. "Around middle C (C4–G4)".
  function rangeOptions(values) {
    return RANGE_NAMES.map(function (o) {
      const span = values.clef === 'both'
        ? 'treble ' + rangeText('treble', o[0]) + ', bass ' + rangeText('bass', o[0])
        : rangeText(values.clef, o[0]);
      return [o[0], o[1] + ' (' + span + ')'];
    });
  }

  const FIELDS = [
    { key: 'clef', label: 'Clef', type: 'select', options: [['treble', 'Treble'], ['bass', 'Bass'], ['both', 'Both']] },
    { key: 'range', label: 'Notes', type: 'select', options: rangeOptions },
    { key: 'answerBy', label: 'Answer by', type: 'select', options: [
      ['name', 'Note name (C D E…)'], ['key', 'Exact key on the piano (right octave)']] },
    { key: 'accidentals', label: 'Include ♯ and ♭', type: 'check' },
  ];

  function create(ctx) {
    let settings, items, current, lastKey, shownAt, locked, picker, piano, stats, staffEl, feedbackEl, timer;
    const board = root.UI.scoreboard(); // survives settings changes, so the session score is kept

    function label(item) { return M.name(item.note, true) + ' (' + item.clef + ')'; }
    function byKey() { return settings.answerBy === 'key'; }

    function mount(container) {
      settings = ctx.store.getSettings('note', DEFAULTS);
      if (settings.exactOctave !== undefined) { // older saved setting
        delete settings.exactOctave;
      }
      stats = root.UI.statsPanel(ctx.store, 'note');
      staffEl = h('div', { class: 'staff-wrap' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const answers = h('div', { class: 'answers' });
      const pianoEl = h('div', { class: 'piano-scroll' + (byKey() ? ' piano-main' : '') });

      container.replaceChildren(
        root.UI.settingsForm(FIELDS, settings, function (s) {
          ctx.store.setSettings('note', s);
          mount(container); // option labels depend on the clef
        }),
        h('div', { class: 'card' }, [board.el, staffEl, feedbackEl, answers]),
        h('p', {
          class: 'hint',
          text: byKey()
            ? 'Press the exact key, in the right octave, on the keys below or on your piano. Middle C is labelled C4.'
            : 'Answer with the buttons, your computer keys (C D E F G A B, [ for ♭, ] for ♯), or any octave on the keys below / your piano.',
        }),
        pianoEl,
        stats.el
      );

      items = C.noteItems(settings);
      picker = root.UI.letterPicker({ accidentals: settings.accidentals, onLetter: answerLetter });
      if (!byKey()) answers.appendChild(picker.el);
      const range = root.UI.pianoRange(items.map(function (i) { return M.midi(i.note); }));
      if (byKey()) { // an extra octave each side, so picking the right octave actually matters
        range.low = Math.max(21, range.low - 12);
        range.high = Math.min(108, range.high + 12);
      }
      piano = root.Input.Piano(pianoEl, { low: range.low, high: range.high, onPress: function (m) { ctx.audio.playNote(m); answerMidi(m); } });
      next();
    }

    function next() {
      clearTimeout(timer);
      locked = false;
      current = C.pickWeighted(items, function (k) { return ctx.store.statsFor('note', k); }, lastKey);
      lastKey = current.key;
      Staff.render(staffEl, { clef: current.clef, notes: [current.note] });
      feedbackEl.textContent = byKey() ? 'Press this key' : '';
      feedbackEl.className = 'feedback';
      piano.clear();
      picker.reset();
      board.draw(ctx.store.summary('note').bestStreak);
      shownAt = performance.now();
    }

    function answerLetter(letter, acc) {
      if (locked || byKey()) return;
      const ok = letter === current.note.letter && (settings.accidentals ? acc === current.note.acc : true);
      if (ok) ctx.audio.playNote(M.midi(current.note));
      finish(ok, 'you said ' + letter + M.ACC_SYMBOL[settings.accidentals ? acc : 0]);
    }

    function answerMidi(m) {
      if (locked) return;
      const target = M.midi(current.note);
      const ok = byKey() ? m === target : M.pitchClass(m) === M.pitchClass(target);
      piano.mark(m, ok ? 'good' : 'bad');
      let given = null;
      if (!ok && byKey()) {
        const pcName = C.hearNoteItems({ blackKeys: true })[M.pitchClass(m)].label;
        given = 'you pressed ' + pcName + (Math.floor(m / 12) - 1);
      }
      finish(ok, given);
    }

    function finish(ok, given) {
      locked = true;
      const ms = performance.now() - shownAt;
      const streak = board.answer(ok);
      ctx.store.record('note', current.key, ok, ms, streak, label(current));
      board.draw(ctx.store.summary('note').bestStreak);
      Staff.render(staffEl, { clef: current.clef, notes: [current.note], classes: [ok ? 'good' : 'bad'] });
      piano.mark(M.midi(current.note), 'good');
      const correctName = M.name(current.note, true);
      if (ok) {
        feedbackEl.textContent = '✓ ' + correctName;
        feedbackEl.className = 'feedback good';
        timer = setTimeout(next, 700);
      } else {
        feedbackEl.textContent = '✗ It was ' + correctName + (given ? ' (' + given + ')' : '');
        feedbackEl.className = 'feedback bad';
        timer = setTimeout(next, 1800);
      }
      stats.draw();
    }

    return {
      mount: mount,
      unmount: function () { clearTimeout(timer); },
      onMidiOn: function (m) { piano.flash(m); answerMidi(m); },
      onKey: function (e) { return picker && !locked && !byKey() ? picker.handleKey(e) : false; },
    };
  }

  root.Modes = root.Modes || {};
  root.Modes.note = { id: 'note', title: 'Read notes', create: create };
})(window);
