// Chord reading: a chord appears on the staff.
//   Answer by "Chord name": click its root in the row for its type (one piano-shaped row per type).
//   Answer by "Exact keys": press exactly the notes shown, in the right octave.
// Like Read notes, the name mode also accepts the chord played on the piano in any voicing/octave.
(function (root) {
  'use strict';
  const M = root.Music, C = root.Core, h = root.UI.h, O = root.Options;

  const DEFAULTS = {
    clef: 'treble', range: 'beginner', answerBy: 'name', qualities: ['maj', 'min'], inversions: false, accidentals: false,
  };
  const FIELDS = [
    O.clef(),
    O.staffRange(),
    O.answerBy([['name', 'Chord name'], ['key', 'Exact keys']]),
    O.chordTypes(),
    O.inversions(),
    O.accidentals(),
  ];
  const SETTLE_MS = 150; // wait for all keys of a chord played on a real piano

  function create(ctx) {
    let settings, items, current, lastKey, shownAt, locked, piano, stats;
    let staffEl, feedbackEl, rows, pendingQ, selectedKeys, settleTimer, timer;
    const board = root.UI.scoreboard(); // survives settings changes, so the session score is kept

    function byKey() { return settings.answerBy === 'key'; }
    function midis(chord) { return chord.notes.map(M.midi); }
    function spelled(chord) { return chord.notes.map(function (n) { return M.name(n); }).join(' – '); }
    function label(item) {
      return M.chordName(item.chord) + (item.chord.inversion ? ' (' + M.INVERSION_LABELS[item.chord.inversion] + ')' : '') + ', ' + item.clef;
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
      stats = root.UI.statsPanel(ctx.store, 'chord');
      staffEl = h('div', { class: 'staff-wrap' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const answers = h('div', { class: 'answers' });
      const pianoEl = h('div', { class: 'piano-scroll' + (byKey() ? ' piano-main' : '') });
      const checkBtn = h('button', { type: 'button', class: 'secondary-btn', onclick: checkSelected }, ['Check chord']);

      container.replaceChildren(
        root.UI.settingsForm(FIELDS, settings, function (s) { ctx.store.setSettings('chord', s); mount(container); }),
        h('div', { class: 'card' }, [board.el, staffEl, feedbackEl, answers]),
        h('p', {
          class: 'hint',
          text: byKey()
            ? 'Press exactly the notes shown, in the right octave: click the keys below and press Check chord (or Enter), or play them on your piano.'
            : 'Click the chord name. Keyboard: the row number (1 = top row), then the letter (Shift + letter = ♯). The chord played on the keys below or your piano, any octave, also counts.',
        }),
        pianoEl,
        h('div', { class: 'center' }, [checkBtn]),
        stats.el
      );

      items = C.chordReadingItems(settings);
      rows = [];
      if (!byKey()) {
        const grid = h('div', { class: 'chord-grid' });
        // One size for every row, set by the longest chord names, so the columns line up.
        const long = settings.qualities.some(function (q) { return M.QUALITIES[q].suffix.length >= 2; });
        settings.qualities.forEach(function (q, i) {
          // Each button is a full chord name: C, Cm, C°, Cmaj7, … (row i+1 for the keyboard).
          const buttons = root.UI.noteButtons({
            accidentals: settings.accidentals, suffix: M.QUALITIES[q].suffix, long: long,
            onPick: function (pc) { answerName(pc, q); },
          });
          const row = h('div', { class: 'chord-row', title: M.QUALITIES[q].label + ' (key ' + (i + 1) + ')' }, [buttons.el]);
          rows.push({ q: q, buttons: buttons, el: row });
          grid.appendChild(row);
        });
        answers.appendChild(grid);
      }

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

    function setPending(q) {
      pendingQ = q;
      rows.forEach(function (r) { r.el.classList.toggle('pending', r.q === q); });
    }

    function next() {
      clearTimeout(timer);
      locked = false;
      selectedKeys = new Set();
      setPending(null);
      current = C.pickWeighted(items, function (k) { return ctx.store.statsFor('chord', k); }, lastKey);
      lastKey = current.key;
      Staff.render(staffEl, { clef: current.clef, notes: current.chord.notes });
      feedbackEl.textContent = byKey() ? 'Press these keys' : '';
      feedbackEl.className = 'feedback';
      piano.clear();
      rows.forEach(function (r) { r.buttons.reset(); });
      board.draw(ctx.store.summary('chord').bestStreak);
      shownAt = performance.now();
    }

    // Name mode: root (as a piano key, so C♯/D♭ is one button) + type.
    function answerName(pc, q) {
      if (locked || byKey()) return;
      const rootPc = M.pitchClass(M.midi(current.chord.root));
      const ok = pc === rootPc && q === current.chord.quality;
      rows.forEach(function (r) {
        if (r.q === current.chord.quality) r.buttons.mark(rootPc, 'good');
        if (!ok && r.q === q) r.buttons.mark(pc, 'bad');
      });
      finish(ok, 'you said ' + root.UI.pcLabel(pc) + ' ' + M.QUALITIES[q].label.toLowerCase());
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
        feedbackEl.textContent = '✓ ' + answer;
        feedbackEl.className = 'feedback good';
        timer = setTimeout(next, 1100);
      } else {
        feedbackEl.textContent = '✗ It was ' + answer + (given ? ' (' + given + ')' : '');
        feedbackEl.className = 'feedback bad';
        timer = setTimeout(next, 2600);
      }
      stats.draw();
    }

    function onKey(e) {
      if (locked) return false;
      if (e.key === 'Enter') { checkSelected(); return true; }
      if (byKey()) return false;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= rows.length) { setPending(rows[n - 1].q); return true; }
      // With one chord type there is nothing to choose; otherwise pick the row first.
      const q = rows.length === 1 ? rows[0].q : pendingQ;
      if (!q) return false;
      return rows.filter(function (r) { return r.q === q; })[0].buttons.handleKey(e);
    }

    return {
      mount: mount,
      unmount: function () { clearTimeout(timer); clearTimeout(settleTimer); },
      onMidiOn: onMidiOn,
      onKey: onKey,
    };
  }

  root.Modes = root.Modes || {};
  root.Modes.chord = { id: 'chord', title: 'Read chords', create: create };
})(window);
