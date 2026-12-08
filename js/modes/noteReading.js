// Note reading: a note appears on the staff; name it or press the key.
(function (root) {
  'use strict';
  const M = root.Music, C = root.Core, h = root.UI.h;

  const DEFAULTS = { clef: 'treble', range: 'beginner', accidentals: false, exactOctave: true };
  const FIELDS = [
    { key: 'clef', label: 'Clef', type: 'select', options: [['treble', 'Treble'], ['bass', 'Bass'], ['both', 'Both']] },
    { key: 'range', label: 'Notes', type: 'select', options: [
      ['beginner', 'Around middle C'], ['staff', 'Whole staff'], ['ledger', 'Staff + ledger lines'], ['wide', 'Wide (up to 4 ledger lines)']] },
    { key: 'accidentals', label: 'Include ♯ and ♭', type: 'check' },
    { key: 'exactOctave', label: 'Piano: exact key (right octave)', type: 'check' },
  ];

  function create(ctx) {
    let settings, items, current, lastKey, shownAt, locked, picker, piano, board, stats, staffEl, feedbackEl, timer;

    function label(item) { return M.name(item.note, true) + ' (' + item.clef + ')'; }

    function mount(container) {
      settings = ctx.store.getSettings('note', DEFAULTS);
      board = root.UI.scoreboard();
      stats = root.UI.statsPanel(ctx.store, 'note');
      staffEl = h('div', { class: 'staff-wrap' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const answers = h('div', { class: 'answers' });
      const pianoEl = h('div', { class: 'piano-scroll' });

      container.replaceChildren(
        root.UI.settingsForm(FIELDS, settings, function (s) { ctx.store.setSettings('note', s); rebuild(answers, pianoEl); }),
        h('div', { class: 'card' }, [board.el, staffEl, feedbackEl, answers]),
        h('p', { class: 'hint', text: 'Answer with the buttons, your computer keys (C D E F G A B, [ for ♭, ] for ♯), the keys below, or your piano.' }),
        pianoEl,
        stats.el
      );
      rebuild(answers, pianoEl);
    }

    function rebuild(answers, pianoEl) {
      items = C.noteItems(settings);
      picker = root.UI.letterPicker({ accidentals: settings.accidentals, onLetter: answerLetter });
      answers.replaceChildren(picker.el);
      const range = root.UI.pianoRange(items.map(function (i) { return M.midi(i.note); }));
      piano = root.Input.Piano(pianoEl, { low: range.low, high: range.high, onPress: function (m) { ctx.audio.playNote(m); answerMidi(m); } });
      next();
    }

    function next() {
      clearTimeout(timer);
      locked = false;
      current = C.pickWeighted(items, function (k) { return ctx.store.statsFor('note', k); }, lastKey);
      lastKey = current.key;
      Staff.render(staffEl, { clef: current.clef, notes: [current.note] });
      feedbackEl.textContent = '';
      feedbackEl.className = 'feedback';
      piano.clear();
      picker.reset();
      board.draw(ctx.store.summary('note').bestStreak);
      shownAt = performance.now();
    }

    function answerLetter(letter, acc) {
      if (locked) return;
      const ok = letter === current.note.letter && (settings.accidentals ? acc === current.note.acc : true);
      if (ok) ctx.audio.playNote(M.midi(current.note));
      finish(ok, letter + M.ACC_SYMBOL[settings.accidentals ? acc : 0]);
    }

    function answerMidi(m) {
      if (locked) return;
      const target = M.midi(current.note);
      const ok = settings.exactOctave ? m === target : M.pitchClass(m) === M.pitchClass(target);
      piano.mark(m, ok ? 'good' : 'bad');
      finish(ok, null);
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
        feedbackEl.textContent = '✗ It was ' + correctName + (given ? ' (you said ' + given + ')' : '');
        feedbackEl.className = 'feedback bad';
        timer = setTimeout(next, 1800);
      }
      stats.draw();
    }

    return {
      mount: mount,
      unmount: function () { clearTimeout(timer); },
      onMidiOn: function (m) { piano.flash(m); answerMidi(m); },
      onKey: function (e) { return picker && !locked ? picker.handleKey(e) : false; },
    };
  }

  root.Modes = root.Modes || {};
  root.Modes.note = { id: 'note', title: 'Read notes', create: create };
})(window);
