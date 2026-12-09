// App shell: tabs, routing keyboard + MIDI input to the active exercise.
(function (root) {
  'use strict';
  const t = root.I18n.t;
  root.I18n.apply(document); // static text in index.html (data-i18n)
  const store = root.Core.createStore();
  const ctx = { store: store, audio: root.PPAudio, midi: root.Input.Midi };
  const ORDER = ['note', 'chord', 'hearnote', 'listen'];
  // Single-note hearing used to live inside the 'listen' tab.
  store.moveItems('listen', 'hearnote', 'n:');
  const main = document.getElementById('main');
  const tabs = document.getElementById('tabs');
  const midiStatus = document.getElementById('midi-status');
  let active = null;

  function show(id) {
    if (!root.Modes[id]) id = 'note';
    if (active && active.unmount) active.unmount();
    Array.prototype.forEach.call(tabs.querySelectorAll('button'), function (b) {
      const on = b.dataset.mode === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    active = root.Modes[id].create(ctx);
    active.mount(main);
    try { root.localStorage.setItem('perfectPitch.tab', id); } catch (e) { /* ignore */ }
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  }

  ORDER.forEach(function (id) {
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.dataset.mode = id;
    b.textContent = t('tab.' + id);
    b.addEventListener('click', function () { show(id); });
    tabs.appendChild(b);
  });

  document.addEventListener('keydown', function (e) {
    const t = e.target;
    if (t && t.closest && t.closest('select, input, textarea')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (active && active.onKey && active.onKey(e)) { e.preventDefault(); return; }
    // A clicked answer button keeps focus; don't let Enter/Space re-press it on the next question.
    if ((e.key === 'Enter' || e.key === ' ') && t && t.closest && t.closest('.answers button, .piano button')) e.preventDefault();
  });

  // Interactions unlock audio (browsers block sound until a gesture; iOS needs a
  // completed tap, so listen for click/touchend too). unlock() is a no-op once running.
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (t) {
    document.addEventListener(t, function () { ctx.audio.unlock(); }, { capture: true, passive: true });
  });

  ctx.midi.on('on', function (m) { if (active && active.onMidiOn) active.onMidiOn(m); });
  ctx.midi.init(function (state, text) {
    midiStatus.textContent = t('midi.' + ({ connected: 1, denied: 1, unsupported: 1 }[state] ? state : 'none'));
    midiStatus.title = text;
    midiStatus.className = 'midi-status ' + state;
  });

  let initial = location.hash.slice(1);
  if (!initial) { try { initial = root.localStorage.getItem('perfectPitch.tab'); } catch (e) { /* ignore */ } }
  show(initial || 'note');
})(window);
