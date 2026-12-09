// Chord reading: a chord appears on the staff.
//   Answer by "Chord name": click its root in the row for its type (one piano-shaped row per type).
//   Answer by "Exact keys": press exactly the notes shown, in the right octave.
// Like Read notes, the name mode also accepts the chord played on the piano in any voicing/octave.
(function (root) {
  'use strict';
  const t = root.I18n.t;
  const M = root.Music, C = root.Core, h = root.UI.h, O = root.Options;

  const DEFAULTS = {
    clef: 'treble', range: 'beginner', answerBy: 'name', qualities: ['maj', 'min'], inversions: false, accidentals: false,
  };
  const FIELDS = [
    O.clef(),
    O.staffRange(),
    O.answerBy([['name', t('opt.answerBy.chordName')], ['key', t('opt.answerBy.exactKeys')]]),
    O.chordTypes(),
    O.inversions(),
    O.accidentals(),
  ];
  const SETTLE_MS = 150; // wait for all keys of a chord played on a real piano

  function create(ctx) {
    let settings, items, current, lastKey, shownAt, locked, piano, stats;
    let staffEl, feedbackEl, grid, selectedKeys, settleTimer, timer;
    const board = root.UI.scoreboard(); // survives settings changes, so the session score is kept

    function byKey() { return settings.answerBy === 'key'; }
    function midis(chord) { return chord.notes.map(M.midi); }
    function spelled(chord) { return chord.notes.map(function (n) { return M.name(n); }).join(' – '); }
    function label(item) {
      const v = { chord: M.chordName(item.chord), inversion: M.INVERSION_LABELS[item.chord.inversion], clef: t('clef.' + item.clef) };
      return t(item.chord.inversion ? 'chord.itemInv' : 'chord.item', v);
    }
    function sameSet(a, b) {
      const x = a.slice().sort(), y = b.slice().sort();
      return x.length === y.length && x.every(function (v, i) { return v === y[i]; });
    }

    function mount(container) {
      settings = O.migrate(ctx.store.getSettings('chord', DEFAULTS), {
        answerStyle: ['answerBy'],
        wide: ['range', function (v) { return v ? 'wide' : 'ledger'; }],
        accidentalRoots: ['accidentals'],
      });
      if (settings.answerBy !== 'key') settings.answerBy = 'name';      // old 'choices' / 'build'
      if (settings.range === 'normal') settings.range = 'ledger';      // old range name
      O.withChordTypes(settings, ctx.store);
      stats = root.UI.statsPanel(ctx.store, 'chord');
      staffEl = h('div', { class: 'staff-wrap' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const answers = h('div', { class: 'answers' });
      const pianoEl = h('div', { class: 'piano-scroll' + (byKey() ? ' piano-main' : '') });
      const checkBtn = h('button', { type: 'button', class: 'secondary-btn', onclick: checkSelected }, [t('ui.checkChord')]);

      container.replaceChildren(
        root.UI.settingsForm(FIELDS, settings, function (s) { ctx.store.setSettings('chord', O.saveChordTypes(s, ctx.store)); mount(container); }),
        h('div', { class: 'card' }, [board.el, staffEl, feedbackEl, answers]),
        h('p', {
          class: 'hint',
          text: byKey()
            ? t('chord.hint.key')
            : t('chord.hint.name'),
        }),
        pianoEl,
        h('div', { class: 'center' }, [checkBtn]),
        stats.el
      );

      items = C.chordReadingItems(settings);
      grid = byKey() ? null : root.UI.chordGrid({ qualities: settings.qualities, accidentals: settings.accidentals, onPick: answerName });
      if (grid) answers.appendChild(grid.el);

      const all = [];
      items.forEach(function (i) { all.push.apply(all, midis(i.chord)); });
      const range = root.UI.pianoRange(all);
      if (byKey()) { // an extra octave each side, so the octave matters
        range.low = Math.max(21, range.low - 12);
        range.high = Math.min(108, range.high + 12);
      }
      piano = root.Input.Piano(pianoEl, { low: range.low, high: range.high, onPress: toggleKey });
      next();
    }

    function next() {
      clearTimeout(timer);
      locked = false;
      selectedKeys = new Set();
      current = C.pickWeighted(items, function (k) { return ctx.store.statsFor('chord', k); }, lastKey);
      lastKey = current.key;
      Staff.render(staffEl, { clef: current.clef, notes: current.chord.notes });
      feedbackEl.textContent = byKey() ? t('chord.prompt.key') : '';
      feedbackEl.className = 'feedback';
      piano.clear();
      if (grid) grid.reset();
      board.draw(ctx.store.summary('chord').bestStreak);
      shownAt = performance.now();
    }

    // Name mode: root (as a piano key, so C♯/D♭ is one button) + type.
    function answerName(pc, q) {
      if (locked || byKey()) return;
      const rootPc = M.pitchClass(M.midi(current.chord.root));
      const ok = pc === rootPc && q === current.chord.quality;
      grid.mark(rootPc, current.chord.quality, 'good');
      if (!ok) grid.mark(pc, q, 'bad');
      finish(ok, t('chord.youSaid', { root: root.UI.pcLabel(pc), quality: M.QUALITIES[q].label.toLocaleLowerCase(root.I18n.locale()) }));
    }

    function toggleKey(m) {
      if (locked) return;
      ctx.audio.playNote(m, { duration: 1 });
      if (selectedKeys.has(m)) { selectedKeys.delete(m); piano.unmark(m, 'selected'); }
      else { selectedKeys.add(m); piano.mark(m, 'selected'); }
    }

    function judgeKeys(played) {
      return byKey() ? sameSet(played, midis(current.chord)) : M.matchesChord(played, current.chord);
    }

    function checkSelected() {
      if (locked || selectedKeys.size === 0) return;
      const played = Array.from(selectedKeys);
      finish(judgeKeys(played), null, played);
    }

    function onMidiOn(m) {
      if (locked) return;
      piano.flash(m);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () {
        const held = Array.from(ctx.midi.held);
        if (held.length >= current.chord.notes.length && !locked) finish(judgeKeys(held), null, held);
      }, SETTLE_MS);
    }

    // played: the keys pressed (piano answers), so wrong ones can stay red like in Read notes.
    function finish(ok, given, played) {
      locked = true;
      const ms = performance.now() - shownAt;
      const streak = board.answer(ok);
      ctx.store.record('chord', current.key, ok, ms, streak, label(current));
      board.draw(ctx.store.summary('chord').bestStreak);
      const cls = current.chord.notes.map(function () { return ok ? 'good' : 'bad'; });
      Staff.render(staffEl, { clef: current.clef, notes: current.chord.notes, classes: cls });
      piano.clear();
      const target = midis(current.chord);
      const targetPcs = target.map(M.pitchClass);
      (played || []).forEach(function (m) {
        // Exact keys: right key = right octave. Chord name: any octave of a chord note is fine.
        const right = byKey() ? target.indexOf(m) >= 0 : targetPcs.indexOf(M.pitchClass(m)) >= 0;
        piano.mark(m, right ? 'good' : 'bad');
      });
      target.forEach(function (m) { piano.mark(m, 'good'); });
      ctx.audio.playNotes(target);
      const answer = M.chordName(current.chord) + '  ·  ' + spelled(current.chord) +
        (current.chord.inversion ? '  ·  ' + M.INVERSION_LABELS[current.chord.inversion] : '');
      if (ok) {
        feedbackEl.textContent = t('feedback.right', { answer: answer });
        feedbackEl.className = 'feedback good';
        timer = setTimeout(next, 1100);
      } else {
        feedbackEl.textContent = given ? t('feedback.wrongGiven', { answer: answer, given: given }) : t('feedback.wrong', { answer: answer });
        feedbackEl.className = 'feedback bad';
        timer = setTimeout(next, 2600);
      }
      stats.draw();
    }

    function onKey(e) {
      if (locked) return false;
      if (e.key === 'Enter') { checkSelected(); return true; }
      return grid ? grid.handleKey(e) : false;
    }

    return {
      mount: mount,
      unmount: function () { clearTimeout(timer); clearTimeout(settleTimer); },
      onMidiOn: onMidiOn,
      onKey: onKey,
    };
  }

  root.Modes = root.Modes || {};
  root.Modes.chord = { id: 'chord', title: t('tab.chord'), create: create };
})(window);
