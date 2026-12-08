// Tiny DOM helpers shared by the exercise modes.
(function (root) {
  'use strict';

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

  // fields: [{ key, label, type: 'select'|'check'|'multi', options: [[value, label]] }]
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
        const group = h('fieldset', { class: 'field multi' }, [h('legend', { text: f.label })]);
        f.options.forEach(function (o) {
          const cb = h('input', {
            type: 'checkbox', checked: values[f.key].indexOf(o[0]) >= 0,
            onchange: function () {
              const set = f.options.map(function (x) { return x[0]; }).filter(function (v) {
                return v === o[0] ? cb.checked : values[f.key].indexOf(v) >= 0;
              });
              if (!set.length) { cb.checked = true; return; } // keep at least one
              values[f.key] = set;
              onChange(values);
            },
          });
          group.appendChild(h('label', { class: 'chip' }, [cb, h('span', { text: o[1] })]));
        });
        form.appendChild(group);
      }
    });
    return form;
  }

  // Accidental toggle (♭ ♮ ♯) + letter buttons. onLetter(letter, acc).
  function letterPicker(opts) {
    let acc = 0;
    const accButtons = {};
    const accRow = h('div', { class: 'acc-row', hidden: !opts.accidentals });
    [[-1, '♭'], [0, '♮'], [1, '♯']].forEach(function (a) {
      const b = h('button', {
        type: 'button', class: 'acc-btn' + (a[0] === 0 ? ' on' : ''), 'aria-pressed': a[0] === 0 ? 'true' : 'false',
        title: a[0] === -1 ? 'Flat ( [ key )' : a[0] === 1 ? 'Sharp ( ] key )' : 'Natural',
        onclick: function () { setAcc(a[0]); },
      }, [a[1]]);
      accButtons[a[0]] = b;
      accRow.appendChild(b);
    });
    function setAcc(v) {
      acc = v;
      Object.keys(accButtons).forEach(function (k) {
        const on = Number(k) === v;
        accButtons[k].classList.toggle('on', on);
        accButtons[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    const letterButtons = {};
    const letters = h('div', { class: 'letter-row' }, ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map(function (l) {
      const b = h('button', {
        type: 'button', class: 'answer-btn letter-btn',
        onclick: function () { opts.onLetter(l, acc); },
      }, [l]);
      letterButtons[l] = b;
      return b;
    }));
    return {
      el: h('div', { class: 'letter-picker' }, [accRow, letters]),
      setAcc: setAcc,
      reset: function () { setAcc(0); },
      select: function (letter) {
        Object.keys(letterButtons).forEach(function (l) { letterButtons[l].classList.toggle('on', l === letter); });
      },
      handleKey: function (e) {
        const k = e.key.toLowerCase();
        if (opts.accidentals && (k === '[' || k === '-')) { setAcc(acc === -1 ? 0 : -1); return true; }
        if (opts.accidentals && (k === ']' || k === '=' || k === '#')) { setAcc(acc === 1 ? 0 : 1); return true; }
        if ('cdefgab'.indexOf(k) >= 0 && k.length === 1 && !e.metaKey && !e.ctrlKey) {
          opts.onLetter(k.toUpperCase(), acc);
          return true;
        }
        return false;
      },
    };
  }

  function scoreboard() {
    const el = h('div', { class: 'scoreboard', 'aria-live': 'polite' });
    const s = { correct: 0, total: 0, streak: 0 };
    function draw(best) {
      el.replaceChildren(
        h('span', { class: 'sb-item' }, [h('b', { text: s.correct + '/' + s.total }), ' correct']),
        h('span', { class: 'sb-item' }, [h('b', { text: String(s.streak) }), ' streak']),
        h('span', { class: 'sb-item muted' }, ['best ', h('b', { text: String(best || 0) })])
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
    const panel = h('details', { class: 'stats' }, [h('summary', { text: 'Your progress' }), body]);
    function draw() {
      const s = store.summary(modeId);
      const pct = s.accuracy == null ? '–' : Math.round(s.accuracy * 100) + '%';
      const avg = s.avgSec == null ? '–' : s.avgSec.toFixed(1) + 's';
      body.replaceChildren(
        h('div', { class: 'stat-grid' }, [
          stat('Answered', String(s.total)), stat('Accuracy', pct), stat('Avg time', avg),
          stat('Today', String(s.today)), stat('Best streak', String(s.bestStreak)),
        ]),
        s.weakest.length
          ? h('div', { class: 'weakest' }, [
            h('h4', { text: 'Needs work (shown more often)' }),
            h('ul', {}, s.weakest.map(function (w) {
              return h('li', {}, [h('span', { text: w.label || w.key }), h('span', { class: 'muted', text: w.c + '✓ ' + w.w + '✗' })]);
            })),
          ])
          : h('p', { class: 'muted', text: 'Missed items will show up here.' }),
        h('button', {
          type: 'button', class: 'link-btn',
          onclick: function () {
            if (resetArmed) { store.resetMode(modeId); resetArmed = false; draw(); return; }
            resetArmed = true;
            this.textContent = 'Click again to erase progress for this exercise';
          },
        }, ['Reset progress'])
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

  root.UI = { h, settingsForm, letterPicker, scoreboard, statsPanel, pianoRange };
})(window);
