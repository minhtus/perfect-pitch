// Chord listening: hear a chord, pick its type. After a miss, compare both sounds.
(function (root) {
  'use strict';
  const M = root.Music, C = root.Core, h = root.UI.h;

  const QUALITY_OPTIONS = Object.keys(M.QUALITIES).map(function (q) { return [q, M.QUALITIES[q].label]; });
  const DEFAULTS = { qualities: ['maj', 'min'], inversions: false, playback: 'block' };
  const FIELDS = [
    { key: 'qualities', label: 'Chord types', type: 'multi', options: QUALITY_OPTIONS },
    { key: 'playback', label: 'Play as', type: 'select', options: [
      ['block', 'Block (all at once)'], ['arpeggio', 'Broken (one by one)'], ['both', 'Broken, then block']] },
    { key: 'inversions', label: 'Include inversions', type: 'check' },
  ];

  function create(ctx) {
    let settings, items, current, chord, lastKey, playedAt, locked, started, board, stats;
    let staffEl, feedbackEl, qualityButtons, playBtn, compareEl, timer;

    function midis(c) { return c.notes.map(M.midi); }
    function play(c) {
      ctx.audio.playNotes(midis(c), {
        arpeggio: settings.playback !== 'block',
        thenBlock: settings.playback === 'both',
      });
    }
    function label(item) {
      return M.QUALITIES[item.quality].label + (item.inversion ? ' (' + M.INVERSION_LABELS[item.inversion] + ')' : '');
    }

    function mount(container) {
      settings = ctx.store.getSettings('listen', DEFAULTS);
      board = root.UI.scoreboard();
      stats = root.UI.statsPanel(ctx.store, 'listen');
      staffEl = h('div', { class: 'staff-wrap listen-staff' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      compareEl = h('div', { class: 'compare' });
      playBtn = h('button', { type: 'button', class: 'play-btn', onclick: onPlay }, ['▶ Start']);
      const answers = h('div', { class: 'answers' });

      container.replaceChildren(
        root.UI.settingsForm(FIELDS, settings, function (s) { ctx.store.setSettings('listen', s); rebuild(answers); }),
        h('div', { class: 'card' }, [board.el, h('div', { class: 'center' }, [playBtn]), staffEl, feedbackEl, compareEl, answers]),
        h('p', { class: 'hint', text: 'Space = play again · number keys = answer · Enter = next' }),
        stats.el
      );
      rebuild(answers);
    }

    function rebuild(answers) {
      items = C.listeningItems(settings);
      qualityButtons = h('div', { class: 'quality-row' }, settings.qualities.map(function (q, i) {
        return h('button', {
          type: 'button', class: 'answer-btn quality-btn', 'data-q': q,
          onclick: function () { answer(q); },
        }, [h('span', { class: 'kbd', text: String(i + 1) }), M.QUALITIES[q].label]);
      }));
      answers.replaceChildren(qualityButtons);
      if (started) next(true); else showIdle();
    }

    function showIdle() {
      locked = true;
      staffEl.replaceChildren();
      compareEl.replaceChildren();
      feedbackEl.textContent = 'Press Start, listen, then pick the chord type.';
      feedbackEl.className = 'feedback';
      board.draw(ctx.store.summary('listen').bestStreak);
    }

    function onPlay() {
      if (!started) { started = true; next(true); return; }
      if (locked && chord && feedbackEl.classList.contains('bad')) { next(true); return; }
      if (chord) play(chord);
    }

    function next(autoplay) {
      clearTimeout(timer);
      locked = false;
      current = C.pickWeighted(items, function (k) { return ctx.store.statsFor('listen', k); }, lastKey);
      lastKey = current.key;
      chord = C.randomListeningChord(current);
      staffEl.replaceChildren(h('div', { class: 'mystery', text: '?' }));
      compareEl.replaceChildren();
      feedbackEl.textContent = 'Which chord type is it?';
      feedbackEl.className = 'feedback';
      playBtn.textContent = '↻ Play again';
      Array.prototype.forEach.call(qualityButtons.children, function (b) { b.classList.remove('good', 'bad'); });
      board.draw(ctx.store.summary('listen').bestStreak);
      if (autoplay) play(chord);
      playedAt = performance.now();
    }

    function answer(q) {
      if (locked) return;
      locked = true;
      const ok = q === current.quality;
      const ms = performance.now() - playedAt;
      const streak = board.answer(ok);
      ctx.store.record('listen', current.key, ok, ms, streak, label(current));
      board.draw(ctx.store.summary('listen').bestStreak);
      Array.prototype.forEach.call(qualityButtons.children, function (b) {
        if (b.dataset.q === current.quality) b.classList.add('good');
        else if (b.dataset.q === q) b.classList.add('bad');
      });
      Staff.render(staffEl, { clef: 'treble', notes: chord.notes, classes: chord.notes.map(function () { return ok ? 'good' : 'bad'; }) });
      const name = M.chordName(chord) + ' · ' + M.QUALITIES[current.quality].label +
        (chord.inversion ? ' · ' + M.INVERSION_LABELS[chord.inversion] : '');
      if (ok) {
        feedbackEl.textContent = '✓ ' + name;
        feedbackEl.className = 'feedback good';
        timer = setTimeout(function () { next(true); }, 1300);
      } else {
        feedbackEl.textContent = '✗ It was ' + name;
        feedbackEl.className = 'feedback bad';
        const yours = M.buildChord(chord.root, q, Math.min(chord.inversion, M.QUALITIES[q].intervals.length - 1));
        compareEl.replaceChildren(
          h('button', { type: 'button', class: 'secondary-btn', onclick: function () { play(chord); } }, ['Hear ' + M.QUALITIES[current.quality].label + ' (correct)']),
          h('button', { type: 'button', class: 'secondary-btn', onclick: function () { play(yours); } }, ['Hear ' + M.QUALITIES[q].label + ' (your pick)']),
          h('button', { type: 'button', class: 'primary-btn', onclick: function () { next(true); } }, ['Next →'])
        );
        playBtn.textContent = 'Next →';
      }
      stats.draw();
    }

    return {
      mount: mount,
      unmount: function () { clearTimeout(timer); },
      onKey: function (e) {
        if (e.key === ' ') { onPlay(); return true; }
        if (e.key === 'Enter' && started && locked) { next(true); return true; }
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= settings.qualities.length) { answer(settings.qualities[n - 1]); return true; }
        return false;
      },
    };
  }

  root.Modes = root.Modes || {};
  root.Modes.listen = { id: 'listen', title: 'Hear chords', create: create };
})(window);
