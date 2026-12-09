// Input sources: on-screen piano keyboard and Web MIDI (a real digital piano over USB).
(function (root) {
  'use strict';
  const M = root.Music;
  const BLACK = { 1: true, 3: true, 6: true, 8: true, 10: true };

  // ---------- On-screen piano ----------
  // opts: { low, high (midi, inclusive), onPress(midi) }
  function Piano(container, opts) {
    const low = opts.low, high = opts.high;
    const wrap = document.createElement('div');
    wrap.className = 'piano';
    const keys = {};
    // Touch: a key counts only as a tap (released without moving), so dragging over the
    // keys to scroll the piano or the page never plays one. The browser cancels the
    // pointer when it starts scrolling.
    const TAP_SLOP = 10; // px a finger may move and still be a tap
    let touch = null;
    function endTouch() {
      if (touch) touch.key.classList.remove('pressed');
      touch = null;
    }
    wrap.addEventListener('pointercancel', endTouch);
    wrap.addEventListener('pointermove', function (e) {
      if (touch && touch.id === e.pointerId && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) >= TAP_SLOP) endTouch();
    });
    let whiteCount = 0;
    for (let m = low; m <= high; m++) if (!BLACK[M.pitchClass(m)]) whiteCount++;
    const whiteW = 100 / whiteCount;
    // Fit the screen on a PC (keys 22–56px wide); scroll only when the screen is too narrow (phones).
    wrap.style.minWidth = (whiteCount * 22) + 'px';
    wrap.style.maxWidth = (whiteCount * 56) + 'px';

    let wi = 0;
    for (let m = low; m <= high; m++) {
      const k = document.createElement('button');
      k.type = 'button';
      k.dataset.midi = m;
      const isBlack = !!BLACK[M.pitchClass(m)];
      k.className = 'key ' + (isBlack ? 'black' : 'white');
      if (isBlack) {
        k.style.left = (wi * whiteW - whiteW * 0.3) + '%';
        k.style.width = (whiteW * 0.6) + '%';
      } else {
        k.style.left = (wi * whiteW) + '%';
        k.style.width = whiteW + '%';
        if (M.pitchClass(m) === 0) {
          const label = document.createElement('span');
          label.className = 'key-label';
          label.textContent = 'C' + (Math.floor(m / 12) - 1);
          k.appendChild(label);
        }
        wi++;
      }
      k.setAttribute('aria-label', 'Piano key ' + m);
      k.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') { // decide on release: the touch may be a scroll
          touch = { id: e.pointerId, x: e.clientX, y: e.clientY, key: k };
          k.classList.add('pressed');
          return;
        }
        e.preventDefault(); // mouse / pen: press immediately
        opts.onPress(m);
      });
      k.addEventListener('pointerup', function (e) {
        const t = touch;
        if (!t || t.id !== e.pointerId) return;
        endTouch();
        if (t.key === k && Math.hypot(e.clientX - t.x, e.clientY - t.y) < TAP_SLOP) opts.onPress(m);
      });
      keys[m] = k;
      wrap.appendChild(k);
    }
    container.replaceChildren(wrap);

    // Scroll so the middle of the range is visible on narrow screens.
    requestAnimationFrame(function () {
      container.scrollLeft = (container.scrollWidth - container.clientWidth) / 2;
    });

    return {
      mark: function (midi, cls) { if (keys[midi]) keys[midi].classList.add(cls); },
      unmark: function (midi, cls) { if (keys[midi]) keys[midi].classList.remove(cls); },
      clear: function () {
        Object.keys(keys).forEach(function (m) { keys[m].classList.remove('selected', 'good', 'bad', 'pressed'); });
      },
      flash: function (midi) {
        const k = keys[midi];
        if (!k) return;
        k.classList.add('pressed');
        setTimeout(function () { k.classList.remove('pressed'); }, 180);
      },
      has: function (midi) { return !!keys[midi]; },
    };
  }

  // ---------- Web MIDI ----------
  const Midi = {
    held: new Set(),
    listeners: { on: [], off: [] },
    status: 'unknown',
    onStatus: null,

    init: function (onStatus) {
      Midi.onStatus = onStatus;
      if (!navigator.requestMIDIAccess) {
        Midi.setStatus('unsupported', 'MIDI not supported in this browser (use Chrome or Edge)');
        return;
      }
      navigator.requestMIDIAccess().then(function (access) {
        const refresh = function () {
          const names = [];
          access.inputs.forEach(function (input) {
            input.onmidimessage = Midi.handle;
            names.push(input.name);
          });
          if (names.length) Midi.setStatus('connected', 'Piano connected: ' + names.join(', '));
          else Midi.setStatus('none', 'No piano connected (on-screen keys work)');
        };
        access.onstatechange = refresh;
        refresh();
      }, function () {
        Midi.setStatus('denied', 'MIDI access was blocked');
      });
    },

    setStatus: function (s, text) {
      Midi.status = s;
      if (Midi.onStatus) Midi.onStatus(s, text);
    },

    handle: function (msg) {
      const d = msg.data;
      const cmd = d[0] & 0xf0;
      if (cmd === 0x90 && d[2] > 0) {
        Midi.held.add(d[1]);
        Midi.listeners.on.forEach(function (f) { f(d[1], d[2]); });
      } else if (cmd === 0x80 || (cmd === 0x90 && d[2] === 0)) {
        Midi.held.delete(d[1]);
        Midi.listeners.off.forEach(function (f) { f(d[1]); });
      }
    },

    on: function (type, fn) { Midi.listeners[type].push(fn); },
  };

  root.Input = { Piano, Midi };
})(window);
