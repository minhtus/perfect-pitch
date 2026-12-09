// Ear training, used by two tabs: "Hear notes" and "Hear chords".
//   Notes:              name the note (or press it on the piano).
//   Chords, type only:  pick major / minor / ...
//   Chords, exact:      name root + type (or play the chord back on the piano).
// By ear, enharmonic spellings are equivalent (F♯ = G♭), so answers compare pitch classes.
(function (root) {
  'use strict';
  const t = root.I18n.t;
  const M = root.Music, C = root.Core, h = root.UI.h;

  const O = root.Options;
  const isNotes = function (v) { return v.what === 'notes'; };
  const SETUP = {
    notes: {
      defaults: { range: '1', answerBy: 'name', accidentals: false },
      fields: [
        O.octaveRange(),
        O.answerBy([['name', t('opt.answerBy.noteName')], ['key', t('opt.answerBy.exactKey')]]),
        O.accidentals(),
      ],
      renames: { blackKeys: ['accidentals'], wideRange: ['range', function (v) { return v ? '3' : '1'; }] },
    },
    chords: {
      defaults: { range: '1', answerBy: 'type', qualities: ['maj', 'min'], inversions: false, playback: 'block' },
      fields: [
        O.octaveRange(),
        O.answerBy([['type', t('opt.answerBy.chordType')], ['exact', t('opt.answerBy.exactChord')]]),
        O.chordTypes(),
        O.inversions(),
        O.playback(),
      ],
      renames: { answer: ['answerBy'] },
    },
  };
  const SETTLE_MS = 150;
  const REPEAT_WEIGHT = 0.5; // chance of the same note / chord type again, relative to its weight

  function create(ctx, MODE_ID, WHAT) {
    let settings, items, current, target, lastKey, playedAt, locked, stats, picker, piano;
    const board = root.UI.scoreboard(); // survives settings changes, so the session score is kept
    const setup = SETUP[WHAT];
    let staffEl, feedbackEl, answersEl, playBtn, hintEl, checkWrap, qualityRow, grid;
    let hearCorrectBtn, hearYoursBtn, nextBtn, yoursForCompare;
    let selectedKeys = new Set(), settleTimer, timer, started = false, container_;

    const mode = function () { return isNotes(settings) ? 'notes' : settings.answerBy === 'exact' ? 'exact' : 'type'; };
    const exactKey = function () { return isNotes(settings) && settings.answerBy === 'key'; };
    const octaves = function () { return C.HEAR_OCTAVES[settings.range] || [4]; };
    const targetMidis = function () { return target.notes ? target.notes.map(M.midi) : [M.midi(target)]; };

    // ----- playback lock -----
    // While the question is sounding as a broken chord, everything is disabled and
    // auto-advance waits, so you hear it fully before answering. Any other sound (your
    // answer, Hear correct / yours, Reference C) never locks: a new sound cuts it off.
    let busyUntil = 0, busyTimer, deferTimer;
    function isBusy() { return performance.now() < busyUntil; }
    // Everything you can press is disabled while sounding: play/reference, compare, answers, keys.
    function refreshBusy() {
      const b = isBusy();
      Array.prototype.forEach.call(container_.querySelectorAll('.card button, .piano button, .check-wrap button'), function (x) {
        if (x === playBtn && !started) return; // Start stays available
        x.disabled = b;
      });
    }
    function afterPlayback(fn) { return setTimeout(fn, Math.max(0, busyUntil - performance.now())); }

    // lock: only for the question played as a broken chord (a single note or a block chord
    // is instant, so it never blocks anything).
    function sound(ms, opts, lock) {
      if (isBusy()) return;
      if (ctx.audio.stop) ctx.audio.stop();
      const sec = ctx.audio.playNotes(ms, opts) || 0;
      const locks = !!lock && !!(opts && opts.arpeggio) && ms.length > 1;
      busyUntil = locks ? performance.now() + sec * 1000 : 0;
      refreshBusy();
      clearTimeout(busyTimer);
      busyTimer = setTimeout(refreshBusy, sec * 1000 + 30);
    }

    // question: true for the question itself (the only sound that locks).
    function play(x, question) { // x: a note or a chord
      const ms = x.notes ? x.notes.map(M.midi) : [M.midi(x)];
      sound(ms, ms.length > 1 ? {
        arpeggio: settings.playback !== 'block',
        thenBlock: settings.playback === 'both',
      } : { duration: 1.8 }, question);
    }

    function hideCompare() {
      yoursForCompare = null;
      [hearCorrectBtn, hearYoursBtn, nextBtn].forEach(function (b) { b.classList.add('ghost'); });
    }
    function showCompare(yours, yourLabel) {
      yoursForCompare = yours || null;
      hearCorrectBtn.classList.remove('ghost');
      nextBtn.classList.remove('ghost');
      hearYoursBtn.title = yourLabel ? t('hear.yoursTitle', { answer: yourLabel }) : ''; // label stays "Hear yours" so the row never re-wraps
      hearYoursBtn.classList.toggle('ghost', !yours);
    }

    function goNext() { // Next button / Enter: only when nothing is sounding
      if (!isBusy()) next(true);
    }
    function describe(x) { // x: a note or a chord
      if (!x.notes) return C.hearNoteItems({ accidentals: true })[M.pitchClass(M.midi(x))].label + ' (' + M.name(x, true) + ')';
      return M.chordName(x) + ' · ' + M.QUALITIES[x.quality].label + (x.inversion ? ' · ' + M.INVERSION_LABELS[x.inversion] : '');
    }
    function label(item) {
      if (item.label) return item.label;
      const q = M.QUALITIES[item.quality].label;
      const base = item.inversion ? t('hear.itemInv', { quality: q, inversion: M.INVERSION_LABELS[item.inversion] }) : t('hear.item', { quality: q });
      return mode() === 'exact' ? t('hear.itemExact', { item: base }) : base;
    }

    function mount(container) {
      container_ = container;
      settings = O.migrate(ctx.store.getSettings(MODE_ID, setup.defaults), setup.renames);
      settings.what = WHAT;
      if (WHAT === 'chords') O.withChordTypes(settings, ctx.store);
      settings.range = { middle: '1', wide: '3' }[settings.range] || settings.range; // older names
      if (!C.HEAR_OCTAVES[settings.range]) settings.range = '1';
      stats = root.UI.statsPanel(ctx.store, MODE_ID);
      staffEl = h('div', { class: 'staff-wrap listen-staff' });
      feedbackEl = h('div', { class: 'feedback', 'aria-live': 'polite' });
      // Two centred rows: [Play again · Reference C] on top, [Hear correct · Hear yours · Next] below.
      // The result row only shows after a miss, but always keeps its place (no layout shift).
      hearCorrectBtn = h('button', { type: 'button', class: 'secondary-btn ghost', onclick: function () { play(target); } }, [t('hear.correct')]);
      hearYoursBtn = h('button', { type: 'button', class: 'secondary-btn ghost', onclick: function () { if (yoursForCompare) play(yoursForCompare); } }, [t('hear.yours')]);
      nextBtn = h('button', { type: 'button', class: 'primary-btn ghost', onclick: goNext }, [t('hear.next')]);
      answersEl = h('div', { class: 'answers' });
      hintEl = h('p', { class: 'hint' });
      // Both labels sit in one grid cell, so the button is always as wide as the longer one and
      // nothing beside it moves when "Start" becomes "Play again".
      playBtn = h('button', { type: 'button', class: 'play-btn', onclick: onPlay }, [h('span', { class: 'swap' }, [
        h('span', { text: t('hear.start') }), h('span', { class: 'off', text: t('hear.again') }),
      ])]);
      const refBtn = h('button', {
        type: 'button', class: 'secondary-btn', title: t('hear.referenceTitle'),
        onclick: function () { sound([60], { duration: 1.2 }); },
      }, [t('hear.reference')]);
      const pianoEl = h('div', { class: 'piano-scroll' });
      checkWrap = h('div', { class: 'center check-wrap' }, [h('button', { type: 'button', class: 'secondary-btn', onclick: checkSelected }, [t('ui.checkChord')])]);
      const usesPiano = mode() !== 'type';

      // replaceChildren would print an empty (null) slot as the text "null", so drop empty slots.
      container.replaceChildren.apply(container, [
        root.UI.settingsForm(setup.fields, settings, function (s) {
          ctx.store.setSettings(MODE_ID, WHAT === 'chords' ? O.saveChordTypes(s, ctx.store) : s);
          mount(container_); // fields shown depend on the settings
        }),
        h('div', { class: 'card' }, [
          board.el, staffEl, feedbackEl,
          h('div', { class: 'actions' }, [
            h('div', { class: 'action-row' }, [playBtn, mode() !== 'type' ? refBtn : null].filter(Boolean)),
            h('div', { class: 'action-row' }, [hearCorrectBtn, hearYoursBtn, nextBtn]),
          ]),
          answersEl,
        ]),
        hintEl,
        usesPiano ? pianoEl : null,
        usesPiano && mode() === 'exact' ? checkWrap : null,
        stats.el,
      ].filter(Boolean));
      // The chosen octaves plus one octave each side (chords also reach up into the next octave).
      const octs = octaves();
      const low = Math.max(21, 12 * octs[0]);                          // C one octave below the lowest
      const high = Math.min(108, 12 * (octs[octs.length - 1] + 2) + 11); // B one octave above the highest
      piano = usesPiano ? root.Input.Piano(pianoEl, { low: low, high: high, onPress: onPianoPress }) : null;
      buildAnswers();
      if (started) next(true); else showIdle();
      refreshBusy(); // a settings change mid-sound keeps everything disabled until it ends
    }

    function buildAnswers() {
      const m = mode();
      picker = null; grid = null;
      items = m === 'notes' ? C.hearNoteItems(settings)
        : C.listeningItems(settings).map(function (i) { return m === 'exact' ? Object.assign({}, i, { key: 'x:' + i.key }) : i; });
      qualityRow = h('div', { class: 'quality-row' }, (m === 'notes' ? [] : settings.qualities).map(function (q, i) {
        return h('button', {
          type: 'button', class: 'answer-btn quality-btn', 'data-q': q,
          onclick: function () { m === 'exact' ? answerExact(q) : answerType(q); },
        }, [h('span', { class: 'kbd', text: String(i + 1) }), M.QUALITIES[q].label]);
      }));
      if (m === 'type') {
        answersEl.replaceChildren(qualityRow);
        hintEl.textContent = t('hear.hint.type');
      } else if (m === 'exact') {
        // Same one-click chord-name grid as Read chords (heard roots can be any of the 12 keys).
        grid = root.UI.chordGrid({ qualities: settings.qualities, accidentals: true, onPick: answerExact });
        answersEl.replaceChildren(grid.el);
        hintEl.textContent = t('hear.hint.exact');
      } else {
        picker = root.UI.noteButtons({ accidentals: settings.accidentals, onPick: answerNoteName });
        answersEl.replaceChildren(exactKey() ? '' : picker.el);
        hintEl.textContent = exactKey()
          ? t('hear.hint.noteKey')
          : t('hear.hint.noteName');
      }
    }

    // Before Start: a quiet "listen" picture where the staff will be (same box, no layout shift).
    const IDLE_ART = '<svg class="idle-art" viewBox="0 0 120 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">' +
      '<path d="M30 30h10l14-12v44L40 50H30z" stroke-linejoin="round"/><path d="M66 30a14 14 0 0 1 0 20"/><path d="M76 22a26 26 0 0 1 0 36"/><path d="M86 14a38 38 0 0 1 0 52"/></svg>';
    function showIdle() {
      locked = true;
      staffEl.innerHTML = IDLE_ART;
      hideCompare();
      feedbackEl.textContent = t('hear.idle');
      feedbackEl.className = 'feedback';
      board.draw(ctx.store.summary(MODE_ID).bestStreak);
    }

    function onPlay() {
      // Always "play again" (its label never changes, so the layout doesn't shift);
      // moving on is the Next button / Enter.
      if (!started) { started = true; next(true); return; }
      if (target) play(target, true); // ignored while still sounding
    }

    function next(autoplay) {
      clearTimeout(timer);
      locked = false;
      selectedKeys = new Set();
      // The same note or chord type may come again (a third of its usual chance), but never
      // the exact same sound twice in a row: a repeat gets a new root / octave, and if there is
      // none (one note in a one-octave range), a different item.
      const statsFor = function (k) { return ctx.store.statsFor(MODE_ID, k); };
      const prevSound = target ? targetMidis().join() : null;
      for (let tries = 0; ; tries++) {
        current = C.pickWeighted(items, statsFor, lastKey, null, tries < 8 ? REPEAT_WEIGHT : 0);
        if (mode() === 'notes') {
          const octs = octaves();
          target = C.noteForPc(current.pc, octs[Math.floor(Math.random() * octs.length)]);
        } else {
          target = C.randomListeningChord(current, null, octaves());
        }
        if (targetMidis().join() !== prevSound || items.length < 2 && tries > 8 || tries > 20) break;
      }
      lastKey = current.key;
      staffEl.replaceChildren(h('div', { class: 'mystery', text: '?' }));
      hideCompare();
      feedbackEl.textContent = t('hear.ask.' + mode());
      feedbackEl.className = 'feedback';
      playBtn.firstChild.children[0].classList.add('off');
      playBtn.firstChild.children[1].classList.remove('off');
      Array.prototype.forEach.call(qualityRow.children, function (b) { b.classList.remove('good', 'bad'); });
      if (picker) picker.reset();
      if (grid) grid.reset();
      if (piano) piano.clear();
      board.draw(ctx.store.summary(MODE_ID).bestStreak);
      if (autoplay) { // wait for anything still sounding, then play the new question
        clearTimeout(deferTimer);
        if (isBusy()) deferTimer = afterPlayback(function () { play(target, true); }); else play(target, true);
      }
      playedAt = performance.now();
    }

    // ----- answering -----
    function answerType(q) {
      if (locked || isBusy()) return;
      markQuality(q);
      const yours = M.buildChord(target.root, q, Math.min(target.inversion, M.QUALITIES[q].intervals.length - 1));
      sound(yours.notes.map(M.midi), { duration: 1.2 }); // your pick sounds, like a note button
      finish(q === target.quality, yours, M.QUALITIES[q].label);
    }

    function answerExact(pc, q) {
      if (locked || isBusy()) return;
      const rootPc = M.pitchClass(M.midi(target.root));
      const ok = q === target.quality && pc === rootPc;
      grid.mark(rootPc, target.quality, 'good');
      if (!ok) grid.mark(pc, q, 'bad');
      const yourRoot = C.noteForPc(pc, target.root.octave);
      const yours = M.buildChord(yourRoot, q, Math.min(target.inversion, M.QUALITIES[q].intervals.length - 1));
      sound(yours.notes.map(M.midi), { duration: 1.2 }); // your pick sounds, like a note button
      finish(ok, yours, M.chordName(yours));
    }

    function answerNoteName(pc) {
      if (locked || exactKey() || isBusy()) return;
      const yours = C.noteForPc(pc, target.octave);
      sound([M.midi(yours)], { duration: 1 });
      finish(pc === M.pitchClass(M.midi(target)), yours, root.UI.pcLabel(pc));
    }

    function answerNoteMidi(m) {
      if (locked || isBusy()) return;
      const ok = exactKey() ? m === M.midi(target) : M.pitchClass(m) === M.pitchClass(M.midi(target));
      if (piano) piano.mark(m, ok ? 'good' : 'bad');
      const sp = C.noteForPc(M.pitchClass(m), Math.floor(m / 12) - 1);
      finish(ok, sp, M.name(sp, exactKey()), [m]);
    }

    function onPianoPress(m) {
      if (locked || isBusy()) return;
      if (mode() === 'notes') { ctx.audio.playNote(m, { duration: 1 }); answerNoteMidi(m); return; }
      ctx.audio.playNote(m, { duration: 1 });
      if (selectedKeys.has(m)) { selectedKeys.delete(m); piano.unmark(m, 'selected'); }
      else { selectedKeys.add(m); piano.mark(m, 'selected'); }
    }

    function checkSelected() {
      if (locked || isBusy() || mode() !== 'exact' || selectedKeys.size === 0) return;
      const played = Array.from(selectedKeys);
      finish(M.matchesChord(played, target), { notes: played.map(function (m) { return C.noteForPc(M.pitchClass(m), Math.floor(m / 12) - 1); }) }, t('hear.yourKeys'), played);
    }

    function onMidiOn(m) {
      if (locked || isBusy()) return; // no answering while the question is still sounding
      if (piano) piano.flash(m);
      if (mode() === 'notes') { answerNoteMidi(m); return; }
      if (mode() !== 'exact') return;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () {
        const held = Array.from(ctx.midi.held);
        if (held.length >= target.notes.length && !locked) {
          finish(M.matchesChord(held, target), null, t('hear.yourPlaying'), held);
        }
      }, SETTLE_MS);
    }

    function markQuality(q) {
      Array.prototype.forEach.call(qualityRow.children, function (b) {
        if (b.dataset.q === target.quality) b.classList.add('good');
        else if (b.dataset.q === q) b.classList.add('bad');
      });
    }

    function finish(ok, yours, yourLabel, played) {
      locked = true;
      const ms = performance.now() - playedAt;
      const streak = board.answer(ok);
      ctx.store.record(MODE_ID, current.key, ok, ms, streak, label(current));
      board.draw(ctx.store.summary(MODE_ID).bestStreak);
      const notes = target.notes || [target];
      const clef = M.step(notes[0]) < 26 ? 'bass' : 'treble';
      Staff.render(staffEl, { clef: clef, notes: notes, classes: notes.map(function () { return ok ? 'good' : 'bad'; }) });
      if (piano) {
        // Keep wrong keys red, like Read notes: a note in the wrong octave (Exact key) or
        // a key outside the chord; then show the right keys in green.
        piano.clear();
        const tm = targetMidis(), pcs = tm.map(M.pitchClass);
        (played || []).forEach(function (m) {
          const right = exactKey() ? tm.indexOf(m) >= 0 : pcs.indexOf(M.pitchClass(m)) >= 0;
          piano.mark(m, right ? 'good' : 'bad');
        });
        tm.forEach(function (m) { piano.mark(m, 'good'); });
      }
      if (ok) {
        feedbackEl.textContent = t('feedback.right', { answer: describe(target) });
        feedbackEl.className = 'feedback good';
        timer = setTimeout(function () { timer = afterPlayback(function () { next(true); }); }, 1300);
      } else {
        feedbackEl.textContent = t('feedback.wrong', { answer: describe(target) });
        feedbackEl.className = 'feedback bad';
        showCompare(yours, yourLabel);
        refreshBusy();
      }
      stats.draw();
    }

    return {
      mount: mount,
      unmount: function () { clearTimeout(timer); clearTimeout(settleTimer); clearTimeout(busyTimer); clearTimeout(deferTimer); },
      onMidiOn: onMidiOn,
      onKey: function (e) {
        if (e.key === ' ') { onPlay(); return true; }
        if (e.key === 'Enter') {
          if (started && locked) { goNext(); return true; }
          if (mode() === 'exact') { checkSelected(); return true; }
          return false;
        }
        if (locked || isBusy()) return false;
        if (mode() === 'exact') return grid.handleKey(e);
        const n = parseInt(e.key, 10);
        if (mode() === 'type' && n >= 1 && n <= settings.qualities.length) { answerType(settings.qualities[n - 1]); return true; }
        return picker && mode() === 'notes' && !exactKey() ? picker.handleKey(e) : false;
      },
    };
  }

  root.Modes = root.Modes || {};
  // 'listen' keeps its id so existing chord-hearing progress stays.
  root.Modes.listen = { id: 'listen', title: t('tab.listen'), create: function (ctx) { return create(ctx, 'listen', 'chords'); } };
  root.Modes.hearnote = { id: 'hearnote', title: t('tab.hearnote'), create: function (ctx) { return create(ctx, 'hearnote', 'notes'); } };
})(window);
