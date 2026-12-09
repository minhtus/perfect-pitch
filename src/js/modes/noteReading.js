// Note reading: a note appears on the staff; name it, or press the exact key.
(function (root) {
  'use strict';
  const t = root.I18n.t;
  const M = root.Music, C = root.Core, h = root.UI.h;

  const DEFAULTS = { clef: 'treble', range: 'beginner', accidentals: false, answerBy: 'name' };
  const O = root.Options;
  const FIELDS = [
    O.clef(),
    O.staffRange(),
    O.answerBy([['name', t('opt.answerBy.noteName')], ['key', t('opt.answerBy.exactKey')]]),
    O.accidentals(),
  ];

  function create(ctx) {
    let settings, items, current, lastKey, shownAt, locked, picker, piano, stats, staffEl, feedbackEl, timer;
    const board = root.UI.scoreboard(); // survives settings changes, so the session score is kept

    function label(item) { return t('note.item', { note: M.name(item.note, true), clef: t('clef.' + item.clef) }); }
    function byKey() { return settings.answerBy === 'key'; }

    function mount(container) {
      settings = ctx.store.getSettings('note', DEFAULTS);
      O.migrate(settings, { exactOctave: ['answerBy', function () { return 'name'; }] });
      stats = root.UI.statsPanel(ctx.store, 'note');
      staffEl = h('div', { class: 'staff-wrap' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const answers = h('div', { class: 'answers' });
      const pianoEl = h('div', { class: 'piano-scroll' + (byKey() ? ' piano-main' : '') });

      container.replaceChildren(
        root.UI.settingsForm(FIELDS, settings, function (s) {
          ctx.store.setSettings('note', s);
          mount(container); // answer mode changes the layout
        }),
        h('div', { class: 'card' }, [board.el, staffEl, feedbackEl, answers]),
        h('p', {
          class: 'hint',
          text: byKey()
            ? t('note.hint.key')
            : t('note.hint.name'),
        }),
        pianoEl,
        stats.el
      );

      items = C.noteItems(settings);
      picker = root.UI.noteButtons({ accidentals: settings.accidentals, onPick: answerPc });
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
      feedbackEl.textContent = byKey() ? t('note.prompt.key') : '';
      feedbackEl.className = 'feedback';
      piano.clear();
      picker.reset();
      board.draw(ctx.store.summary('note').bestStreak);
      shownAt = performance.now();
    }

    // A note-name button names a piano key (C♯/D♭ is one button), so compare pitch classes.
    function answerPc(pc) {
      if (locked || byKey()) return;
      const target = M.midi(current.note);
      // Always sound the key you picked, in the octave of the note shown.
      ctx.audio.playNote(target - M.pitchClass(target) + pc);
      finish(pc === M.pitchClass(target), t('feedback.youSaid', { answer: root.UI.pcLabel(pc) }));
    }

    function answerMidi(m) {
      if (locked) return;
      const target = M.midi(current.note);
      const ok = byKey() ? m === target : M.pitchClass(m) === M.pitchClass(target);
      piano.mark(m, ok ? 'good' : 'bad');
      let given = null;
      if (!ok && byKey()) {
        const pcName = C.hearNoteItems({ accidentals: true })[M.pitchClass(m)].label;
        given = t('feedback.youPressed', { answer: pcName + (Math.floor(m / 12) - 1) });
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
        feedbackEl.textContent = t('feedback.right', { answer: correctName });
        feedbackEl.className = 'feedback good';
        timer = setTimeout(next, 700);
      } else {
        feedbackEl.textContent = given ? t('feedback.wrongGiven', { answer: correctName, given: given }) : t('feedback.wrong', { answer: correctName });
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
  root.Modes.note = { id: 'note', title: t('tab.note'), create: create };
})(window);
