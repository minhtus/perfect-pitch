// Chord reading: a chord appears on the staff; name it (root + type) or play it.
(function (root) {
  'use strict';
  const M = root.Music, C = root.Core, h = root.UI.h;

  const O = root.Options;
  const DEFAULTS = {
    clef: 'treble', range: 'normal', answerBy: 'choices', qualities: ['maj', 'min'], inversions: false, accidentals: false,
  };
  const CHOICES = 4;

  // "Normal (C4–A5)": the lowest and highest note any chord can use with these settings.
  function chordSpan(values, clef, range) {
    const items = C.chordReadingItems(Object.assign({}, values, { clef: clef, range: range }));
    let lo = Infinity, hi = -Infinity;
    items.forEach(function (i) {
      lo = Math.min(lo, M.step(i.chord.notes[0]));
      hi = Math.max(hi, M.step(i.chord.notes[i.chord.notes.length - 1]));
    });
    return O.span(lo, hi);
  }
  function rangeOptions(values) {
    return [['normal', 'Normal'], ['wide', 'Wide, also an octave up/down']].map(function (o) {
      const sp = values.clef === 'both'
        ? 'treble ' + chordSpan(values, 'treble', o[0]) + ', bass ' + chordSpan(values, 'bass', o[0])
        : chordSpan(values, values.clef, o[0]);
      return [o[0], o[1] + ' (' + sp + ')'];
    });
  }

  const FIELDS = [
    O.clef(),
    O.range(rangeOptions),
    O.answerBy([['choices', 'Picking the chord name'], ['build', 'Root, then type (harder)']]),
    O.chordTypes(),
    O.inversions(),
    O.accidentals(),
  ];
  const SETTLE_MS = 150; // wait for all keys of a chord played on a real piano

  function create(ctx) {
    let settings, items, current, lastKey, shownAt, locked, picker, piano, stats;
    const board = root.UI.scoreboard(); // survives settings changes, so the session score is kept
    let staffEl, feedbackEl, qualityRow, choiceRow, choices, hintEl, checkBtn, root_, selectedKeys, settleTimer, timer;

    function midis(chord) { return chord.notes.map(M.midi); }
    function spelled(chord) { return chord.notes.map(function (n) { return M.name(n); }).join(' – '); }
    function label(item) {
      return M.chordName(item.chord) + (item.chord.inversion ? ' (' + M.INVERSION_LABELS[item.chord.inversion] + ')' : '') + ', ' + item.clef;
    }

    function mount(container) {
      settings = O.migrate(ctx.store.getSettings('chord', DEFAULTS), {
        answerStyle: ['answerBy'],
        wide: ['range', function (v) { return v ? 'wide' : 'normal'; }],
        accidentalRoots: ['accidentals'],
      });
      stats = root.UI.statsPanel(ctx.store, 'chord');
      staffEl = h('div', { class: 'staff-wrap' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const answers = h('div', { class: 'answers' });
      const pianoEl = h('div', { class: 'piano-scroll' });
      checkBtn = h('button', { type: 'button', class: 'secondary-btn', onclick: checkSelected }, ['Check keys']);
      hintEl = h('p', { class: 'hint' });

      container.replaceChildren(
        root.UI.settingsForm(FIELDS, settings, function (s) { ctx.store.setSettings('chord', s); mount(container); }), // labels depend on other settings
        h('div', { class: 'card' }, [board.el, staffEl, feedbackEl, answers]),
        hintEl,
        pianoEl,
        h('div', { class: 'center' }, [checkBtn]),
        stats.el
      );
      rebuild(answers, pianoEl);
    }

    function rebuild(answers, pianoEl) {
      items = C.chordReadingItems(settings);
      picker = root.UI.letterPicker({
        accidentals: true,
        onLetter: function (letter, acc) {
          if (locked) return;
          root_ = { letter: letter, acc: acc };
          picker.select(letter);
          feedbackEl.textContent = 'Root: ' + letter + M.ACC_SYMBOL[acc] + ' — now pick the type';
          feedbackEl.className = 'feedback';
        },
      });
      qualityRow = h('div', { class: 'quality-row' }, settings.qualities.map(function (q, i) {
        return h('button', {
          type: 'button', class: 'answer-btn quality-btn',
          onclick: function () { answerName(q); },
        }, [h('span', { class: 'kbd', text: String(i + 1) }), M.QUALITIES[q].label]);
      }));
      choiceRow = h('div', { class: 'quality-row choice-row' });
      if (settings.answerBy === 'build') {
        answers.replaceChildren(picker.el, qualityRow);
        hintEl.textContent = 'Pick the root, then the chord type (computer keys: the letter, then the number on the type button). Or click the keys below and press Check, or play it on your piano.';
      } else {
        answers.replaceChildren(choiceRow);
        hintEl.textContent = 'Pick the chord name (or press its number). Or click the keys below and press Check, or play it on your piano.';
      }
      const all = [];
      items.forEach(function (i) { all.push.apply(all, midis(i.chord)); });
      const range = root.UI.pianoRange(all);
      piano = root.Input.Piano(pianoEl, { low: range.low, high: range.high, onPress: toggleKey });
      next();
    }

    function next() {
      clearTimeout(timer);
      locked = false;
      root_ = null;
      selectedKeys = new Set();
      current = C.pickWeighted(items, function (k) { return ctx.store.statsFor('chord', k); }, lastKey);
      lastKey = current.key;
      Staff.render(staffEl, { clef: current.clef, notes: current.chord.notes });
      feedbackEl.textContent = '';
      feedbackEl.className = 'feedback';
      piano.clear();
      picker.reset();
      picker.select(null);
      if (settings.answerBy !== 'build') {
        const sameClef = items.filter(function (i) { return i.clef === current.clef; });
        choices = C.chordChoices(current, sameClef, CHOICES);
        choiceRow.replaceChildren.apply(choiceRow, choices.map(function (name, i) {
          return h('button', {
            type: 'button', class: 'answer-btn quality-btn choice-btn', 'data-name': name,
            onclick: function () { answerChoice(name); },
          }, [h('span', { class: 'kbd', text: String(i + 1) }), name]);
        }));
      }
      board.draw(ctx.store.summary('chord').bestStreak);
      shownAt = performance.now();
    }

    function answerName(q) {
      if (locked) return;
      if (!root_) {
        feedbackEl.textContent = 'Pick the root note first';
        feedbackEl.className = 'feedback';
        return;
      }
      const r = current.chord.root;
      const ok = root_.letter === r.letter && root_.acc === r.acc && q === current.chord.quality;
      const given = root_.letter + M.ACC_SYMBOL[root_.acc] + M.QUALITIES[q].suffix;
      finish(ok, given);
    }

    function answerChoice(name) {
      if (locked) return;
      const correct = M.chordName(current.chord);
      Array.prototype.forEach.call(choiceRow.children, function (b) {
        if (b.dataset.name === correct) b.classList.add('good');
        else if (b.dataset.name === name) b.classList.add('bad');
      });
      finish(name === correct, name);
    }

    function toggleKey(m) {
      if (locked) return;
      ctx.audio.playNote(m, { duration: 1 });
      if (selectedKeys.has(m)) { selectedKeys.delete(m); piano.unmark(m, 'selected'); }
      else { selectedKeys.add(m); piano.mark(m, 'selected'); }
    }

    function checkSelected() {
      if (locked || selectedKeys.size === 0) return;
      const played = Array.from(selectedKeys);
      finish(M.matchesChord(played, current.chord), null);
    }

    function onMidiOn(m) {
      if (locked) return;
      piano.flash(m);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () {
        const held = Array.from(ctx.midi.held);
        if (held.length >= current.chord.notes.length && !locked) finish(M.matchesChord(held, current.chord), null);
      }, SETTLE_MS);
    }

    function finish(ok, given) {
      locked = true;
      const ms = performance.now() - shownAt;
      const streak = board.answer(ok);
      ctx.store.record('chord', current.key, ok, ms, streak, label(current));
      board.draw(ctx.store.summary('chord').bestStreak);
      const cls = current.chord.notes.map(function () { return ok ? 'good' : 'bad'; });
      Staff.render(staffEl, { clef: current.clef, notes: current.chord.notes, classes: cls });
      piano.clear();
      midis(current.chord).forEach(function (m) { piano.mark(m, 'good'); });
      ctx.audio.playNotes(midis(current.chord));
      const answer = M.chordName(current.chord) + '  ·  ' + spelled(current.chord) +
        (current.chord.inversion ? '  ·  ' + M.INVERSION_LABELS[current.chord.inversion] : '');
      if (ok) {
        feedbackEl.textContent = '✓ ' + answer;
        feedbackEl.className = 'feedback good';
        timer = setTimeout(next, 1100);
      } else {
        feedbackEl.textContent = '✗ It was ' + answer + (given ? ' (you said ' + given + ')' : '');
        feedbackEl.className = 'feedback bad';
        timer = setTimeout(next, 2600);
      }
      stats.draw();
    }

    return {
      mount: mount,
      unmount: function () { clearTimeout(timer); clearTimeout(settleTimer); },
      onMidiOn: onMidiOn,
      onKey: function (e) {
        if (locked) return false;
        const n = parseInt(e.key, 10);
        if (e.key === 'Enter') { checkSelected(); return true; }
        if (settings.answerBy !== 'build') {
          if (n >= 1 && n <= choices.length) { answerChoice(choices[n - 1]); return true; }
          return false;
        }
        if (n >= 1 && n <= settings.qualities.length) { answerName(settings.qualities[n - 1]); return true; }
        return picker.handleKey(e);
      },
    };
  }

  root.Modes = root.Modes || {};
  root.Modes.chord = { id: 'chord', title: 'Read chords', create: create };
})(window);
