// Tiny DOM helpers shared by the exercise modes.
(function (root) {
  'use strict';
  const t = root.I18n.t;

  function h(tag, attrs, children) {
    const e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }

  // A translated sentence with elements in it: tNodes('score.best', { value: h('b', …) }).
  // String values are filled in as text; element values are placed where their {placeholder} is,
  // so each language can put them in its own word order.
  function tNodes(key, vars) {
    const marks = {}, plain = {};
    Object.keys(vars).forEach(function (k) {
      if (typeof vars[k] === 'object') marks[k] = vars[k]; else plain[k] = vars[k];
    });
    Object.keys(marks).forEach(function (k) { plain[k] = '\u0000' + k + '\u0000'; });
    return t(key, plain).split('\u0000').map(function (part, i) { return i % 2 ? marks[part] : part; })
      .filter(function (part) { return part !== ''; });
  }

  // Which multi-select dropdown is open, so it survives the tab re-rendering after a change.
  let openMulti = null;
  document.addEventListener('pointerdown', function (e) {
    if (openMulti && !(e.target.closest && e.target.closest('.multi-dd'))) {
      openMulti = null;
      document.querySelectorAll('.multi-dd[open]').forEach(function (d) { d.open = false; });
    }
  });

  // fields: [{ key, label, type: 'select'|'check'|'multi', options: [[value, label, class?]] }]
  // A multi field may have valid(set): a change that makes it false is undone.
  function settingsForm(fields, values, onChange) {
    const form = h('form', { class: 'settings', onsubmit: function (e) { e.preventDefault(); } });
    fields.forEach(function (f) {
      if (f.when && !f.when(values)) return;
      if (f.type === 'select') {
        const options = typeof f.options === 'function' ? f.options(values) : f.options;
        const sel = h('select', {
          onchange: function () { values[f.key] = sel.value; onChange(values); },
        }, options.map(function (o) {
          return h('option', { value: o[0], selected: values[f.key] === o[0] }, [o[1]]);
        }));
        form.appendChild(h('label', { class: 'field' }, [h('span', { text: f.label }), sel]));
      } else if (f.type === 'check') {
        const cb = h('input', {
          type: 'checkbox', checked: !!values[f.key],
          onchange: function () { values[f.key] = cb.checked; onChange(values); },
        });
        form.appendChild(h('label', { class: 'field check' }, [cb, h('span', { text: f.label })]));
      } else if (f.type === 'multi') {
        // Compact dropdown: the summary lists what's picked; it opens a checklist.
        const summaryText = function () {
          return f.options.filter(function (o) { return values[f.key].indexOf(o[0]) >= 0; })
            .map(function (o) { return o[1]; }).join(', ');
        };
        const dd = h('details', { class: 'multi-dd', open: openMulti === f.key }, [
          h('summary', {}, [h('span', { class: 'multi-value', text: summaryText() })]),
        ]);
        const menu = h('div', { class: 'multi-menu' });
        f.options.forEach(function (o) {
          const cb = h('input', {
            type: 'checkbox', checked: values[f.key].indexOf(o[0]) >= 0,
            onchange: function () {
              const set = f.options.map(function (x) { return x[0]; }).filter(function (v) {
                return v === o[0] ? cb.checked : values[f.key].indexOf(v) >= 0;
              });
              if (!set.length || (f.valid && !f.valid(set))) { cb.checked = true; return; } // keep at least one
              values[f.key] = set;
              openMulti = f.key; // stay open while the tab re-renders
              onChange(values);
            },
          });
          menu.appendChild(h('label', { class: 'multi-opt' + (o[2] ? ' ' + o[2] : '') }, [cb, h('span', { text: o[1] })]));
        });
        dd.appendChild(menu);
        dd.addEventListener('toggle', function () { openMulti = dd.open ? f.key : null; });
        form.appendChild(h('div', { class: 'field multi' }, [h('span', { text: f.label }), dd]));
      }
    });
    return form;
  }

  // Note-name buttons: one row in piano (chromatic) order, C · C♯/D♭ · D · …, black-key names
  // on dark chips. Without accidentals it's just C D E F G A B.
  // onPick(pitchClass). opts.suffix (e.g. 'm', '7') is appended to every name, for chord buttons;
  // opts.long forces the wide layout (so stacked rows can share one size).
  // Keyboard: letter = white key, Shift + letter = the sharp above it.
  const WHITE = [['C', 0], ['D', 2], ['E', 4], ['F', 5], ['G', 7], ['A', 9], ['B', 11]];
  const BLACK = [[1, 'C♯', 'D♭'], [3, 'D♯', 'E♭'], [6, 'F♯', 'G♭'], [8, 'G♯', 'A♭'], [10, 'A♯', 'B♭']];
  const SHARP_OF = { c: 1, d: 3, f: 6, g: 8, a: 10 };

  function noteButtons(opts) {
    const buttons = {};
    const sfx = opts.suffix || '';
    const grid = h('div', { class: 'note-buttons' + (opts.accidentals ? ' with-black' : '') + ((opts.long !== undefined ? opts.long : sfx.length >= 2) ? ' long' : '') });
    for (let pc = 0; pc < 12; pc++) {
      const w = WHITE.filter(function (x) { return x[1] === pc; })[0];
      const k = BLACK.filter(function (x) { return x[0] === pc; })[0];
      let b;
      if (w) {
        b = h('button', {
          type: 'button', class: 'answer-btn note-btn white',
          'aria-label': w[0] + sfx, onclick: function () { opts.onPick(pc); },
        }, [w[0] + sfx]);
      } else if (opts.accidentals) {
        b = h('button', {
          type: 'button', class: 'answer-btn note-btn black',
          'aria-label': t('ui.either', { a: k[1] + sfx, b: k[2] + sfx }), onclick: function () { opts.onPick(pc); },
        }, [h('span', { text: k[1] + sfx }), h('span', { text: k[2] + sfx })]);
      } else {
        continue;
      }
      buttons[pc] = b;
      grid.appendChild(b);
    }
    return {
      el: grid,
      reset: function () {
        Object.keys(buttons).forEach(function (k) { buttons[k].classList.remove('on', 'good', 'bad'); });
      },
      mark: function (pc, cls) { if (buttons[pc]) buttons[pc].classList.add(cls); },
      select: function (pc) {
        Object.keys(buttons).forEach(function (k) { buttons[k].classList.toggle('on', Number(k) === pc); });
      },
      handleKey: function (e) {
        if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return false;
        const k = e.key.toLowerCase();
        const white = WHITE.filter(function (w) { return w[0].toLowerCase() === k; })[0];
        if (!white) return false;
        if (e.shiftKey) {
          if (!opts.accidentals || !(k in SHARP_OF)) return false;
          opts.onPick(SHARP_OF[k]);
        } else {
          opts.onPick(white[1]);
        }
        return true;
      },
    };
  }

  // Chord-name grid shared by Read chords and Hear chords: one piano-shaped row of note
  // buttons per chord type, each button a full chord name (C, Cm, C°, Cmaj7, …).
  // onPick(pitchClass, quality). Keyboard: row number (1 = top), then the letter.
  function chordGrid(opts) {
    const M = root.Music;
    // One size for every row, set by the longest names, so the columns line up.
    const long = opts.qualities.some(function (q) { return M.QUALITIES[q].suffix.length >= 2; });
    const el = h('div', { class: 'chord-grid' });
    const rows = opts.qualities.map(function (q, i) {
      const buttons = noteButtons({
        accidentals: opts.accidentals, suffix: M.QUALITIES[q].suffix, long: long,
        onPick: function (pc) { opts.onPick(pc, q); },
      });
      const row = h('div', { class: 'chord-row', title: t('ui.chordRow', { quality: M.QUALITIES[q].label, n: i + 1 }) }, [buttons.el]);
      el.appendChild(row);
      return { q: q, buttons: buttons, el: row };
    });
    let pending = null;
    function setPending(q) {
      pending = q;
      rows.forEach(function (r) { r.el.classList.toggle('pending', r.q === q); });
    }
    return {
      el: el,
      reset: function () { setPending(null); rows.forEach(function (r) { r.buttons.reset(); }); },
      mark: function (pc, q, cls) { rows.forEach(function (r) { if (r.q === q) r.buttons.mark(pc, cls); }); },
      handleKey: function (e) {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= rows.length) { setPending(rows[n - 1].q); return true; }
        const q = rows.length === 1 ? rows[0].q : pending; // one type: nothing to choose
        if (!q) return false;
        return rows.filter(function (r) { return r.q === q; })[0].buttons.handleKey(e);
      },
    };
  }

  // The usual name for a pitch class: C, C♯/D♭, D, D♯/E♭, ...
  function pcLabel(pc) {
    const w = WHITE.filter(function (x) { return x[1] === pc; })[0];
    if (w) return w[0];
    const b = BLACK.filter(function (x) { return x[0] === pc; })[0];
    return b[1] + '/' + b[2];
  }

  function scoreboard() {
    const el = h('div', { class: 'scoreboard', 'aria-live': 'polite' });
    const s = { correct: 0, total: 0, streak: 0 };
    function draw(best) {
      el.replaceChildren(
        h('span', { class: 'sb-item' }, tNodes('score.correct', { value: h('b', { text: s.correct + '/' + s.total }) })),
        h('span', { class: 'sb-item' }, tNodes('score.streak', { value: h('b', { text: String(s.streak) }) })),
        h('span', { class: 'sb-item muted' }, tNodes('score.best', { value: h('b', { text: String(best || 0) }) }))
      );
    }
    return {
      el: el,
      state: s,
      answer: function (ok) {
        s.total++;
        if (ok) { s.correct++; s.streak++; } else s.streak = 0;
        return s.streak;
      },
      draw: draw,
    };
  }

  function statsPanel(store, modeId) {
    const body = h('div', { class: 'stats-body' });
    const panel = h('details', { class: 'stats' }, [h('summary', { text: t('stats.title') }), body]);
    function draw() {
      const s = store.summary(modeId);
      const pct = s.accuracy == null ? '–' : Math.round(s.accuracy * 100) + '%';
      const avg = s.avgSec == null ? '–' : t('stats.seconds', { value: s.avgSec.toFixed(1) });
      body.replaceChildren(
        h('div', { class: 'stat-grid' }, [
          stat(t('stats.answered'), String(s.total)), stat(t('stats.accuracy'), pct), stat(t('stats.avgTime'), avg),
          stat(t('stats.today'), String(s.today)), stat(t('stats.bestStreak'), String(s.bestStreak)),
        ]),
        s.weakest.length
          ? h('div', { class: 'weakest' }, [
            h('h4', { text: t('stats.needsWork') }),
            h('ul', {}, s.weakest.map(function (w) {
              return h('li', {}, [h('span', { text: w.label || w.key }), h('span', { class: 'muted', text: t('stats.rightWrong', { right: w.c, wrong: w.w }) })]);
            })),
          ])
          : h('p', { class: 'muted', text: t('stats.empty') }),
        h('button', {
          type: 'button', class: 'link-btn',
          onclick: function () {
            if (resetArmed) { store.resetMode(modeId); resetArmed = false; draw(); return; }
            resetArmed = true;
            this.textContent = t('stats.resetConfirm');
          },
        }, [t('stats.reset')])
      );
    }
    let resetArmed = false;
    function stat(label, value) {
      return h('div', { class: 'stat' }, [h('div', { class: 'stat-value', text: value }), h('div', { class: 'stat-label', text: label })]);
    }
    panel.addEventListener('toggle', function () { resetArmed = false; draw(); });
    draw();
    return { el: panel, draw: draw };
  }

  // Midi range for the on-screen piano covering all given midi notes, snapped to whole octaves C..B.
  function pianoRange(midis) {
    const lo = Math.min.apply(null, midis), hi = Math.max.apply(null, midis);
    return { low: lo - M().pitchClass(lo), high: hi + (11 - M().pitchClass(hi)) };
  }
  function M() { return root.Music; }

  root.UI = { h, tNodes, settingsForm, noteButtons, chordGrid, pcLabel, scoreboard, statsPanel, pianoRange };
})(window);
