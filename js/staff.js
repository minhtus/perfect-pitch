// Draws a single staff (treble or bass) with whole notes as inline SVG.
(function (root) {
  'use strict';
  const M = root.Music;
  const NS = 'http://www.w3.org/2000/svg';

  const W = 300, H = 176;
  const GAP = 14;          // distance between staff lines
  const HALF = GAP / 2;    // one diatonic step
  const STAFF_TOP = 60;    // y of the top line (room for ~8 steps of ledger lines above/below)
  const LEFT = 8, RIGHT = W - 8;
  const NOTE_X = 186;
  const TOP_STEP = { treble: 38, bass: 26 };       // F5, A3
  // Baseline offsets measured from the bundled Noto Music font at 56px (css .clef):
  // treble ink bottom is 21px below baseline -> baseline on the bottom (E4) line;
  // bass clef dots are centred 37px above baseline -> baseline 37px below the F3 line.
  const CLEF = {
    treble: { glyph: '\u{1D11E}', anchorStep: 30, dy: 0 },
    bass: { glyph: '\u{1D122}', anchorStep: 24, dy: 37 },
  };
  const ACC_DY = 5; // accidental glyph (34px) ink is centred ~5px above its baseline
  const ACC_GLYPH = { '-2': '\u{1D12B}', '-1': '♭', '0': '♮', '1': '♯', '2': '\u{1D12A}' };

  function el(name, attrs, text) {
    const e = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  function yOf(clef, s) {
    return STAFF_TOP + (TOP_STEP[clef] - s) * HALF;
  }

  function wholeNote(x, y, cls) {
    const g = el('g', { class: 'note ' + (cls || ''), transform: 'translate(' + x + ' ' + y + ')' });
    g.appendChild(el('ellipse', { class: 'note-head', cx: 0, cy: 0, rx: 9.5, ry: 6.6 }));
    g.appendChild(el('ellipse', { class: 'note-hole', cx: 0, cy: 0, rx: 4.6, ry: 3.4, transform: 'rotate(-35)' }));
    return g;
  }

  // opts: { clef, notes: [note], classes?: [string per note] }
  function render(container, opts) {
    const clef = opts.clef;
    const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'staff', role: 'img' });
    svg.setAttribute('aria-label', clef + ' staff: ' + opts.notes.map(function (n) { return M.name(n, true); }).join(', '));

    for (let i = 0; i < 5; i++) {
      const y = STAFF_TOP + i * GAP;
      svg.appendChild(el('line', { class: 'staff-line', x1: LEFT, x2: RIGHT, y1: y, y2: y }));
    }
    svg.appendChild(el('line', { class: 'staff-line', x1: LEFT, x2: LEFT, y1: STAFF_TOP, y2: STAFF_TOP + 4 * GAP }));
    svg.appendChild(el('text', {
      class: 'clef', x: LEFT + 6, y: yOf(clef, CLEF[clef].anchorStep) + CLEF[clef].dy,
    }, CLEF[clef].glyph));

    // Sort low → high, keep original index for per-note classes.
    const notes = opts.notes.map(function (n, i) { return { n, s: M.step(n), cls: (opts.classes || [])[i] }; })
      .sort(function (a, b) { return a.s - b.s; });

    // Seconds (adjacent steps) can't share a column: push the upper note right.
    let prev = null;
    notes.forEach(function (o) {
      o.x = NOTE_X;
      if (prev && o.s - prev.s === 1 && prev.x === NOTE_X) o.x = NOTE_X + 19;
      prev = o;
    });

    const top = TOP_STEP[clef], bottom = top - 8;
    const maxS = Math.max.apply(null, notes.map(function (o) { return o.s; }));
    const minS = Math.min.apply(null, notes.map(function (o) { return o.s; }));
    const shifted = notes.some(function (o) { return o.x !== NOTE_X; });
    const lx1 = NOTE_X - 15, lx2 = (shifted ? NOTE_X + 19 : NOTE_X) + 15;
    for (let s = top + 2; s <= maxS; s += 2) {
      svg.appendChild(el('line', { class: 'ledger', x1: lx1, x2: lx2, y1: yOf(clef, s), y2: yOf(clef, s) }));
    }
    for (let s = bottom - 2; s >= minS; s -= 2) {
      svg.appendChild(el('line', { class: 'ledger', x1: lx1, x2: lx2, y1: yOf(clef, s), y2: yOf(clef, s) }));
    }

    // Accidentals: top → bottom, each in the first column with no clash within a 6th.
    const cols = [];
    notes.slice().reverse().forEach(function (o) {
      if (!o.n.acc) return;
      let c = 0;
      while ((cols[c] || []).some(function (s) { return Math.abs(s - o.s) < 6; })) c++;
      (cols[c] = cols[c] || []).push(o.s);
      const x = NOTE_X - 24 - c * 15;
      svg.appendChild(el('text', { class: 'accidental ' + (o.cls || ''), x: x, y: yOf(clef, o.s) + ACC_DY }, ACC_GLYPH[o.n.acc]));
    });

    notes.forEach(function (o) { svg.appendChild(wholeNote(o.x, yOf(clef, o.s), o.cls)); });

    container.replaceChildren(svg);
  }

  root.Staff = { render };
})(window);
