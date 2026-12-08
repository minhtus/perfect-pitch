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
        e.preventDefault();
        opts.onPress(m);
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
