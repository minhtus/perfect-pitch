// App shell: tabs, routing keyboard + MIDI input to the active exercise.
(function (root) {
  'use strict';
  const t = root.I18n.t;
  root.I18n.apply(document); // static text in index.html (data-i18n)
  const store = root.Core.createStore();
  const ctx = { store: store, audio: root.PPAudio, midi: root.Input.Midi };
  const ORDER = ['note', 'chord', 'hearnote', 'listen'];
  // The URL #hash for each tab. The ids above stay as they are: saved progress and settings use them.
  const HASH = { note: 'read-notes', chord: 'read-chords', hearnote: 'hear-notes', listen: 'hear-chords' };
  // A #hash (or a saved tab) → tab id; the old hashes (#note, #listen …) still open their tab.
  function idFor(name) {
    if (root.Modes[name]) return name;
    return ORDER.filter(function (id) { return HASH[id] === name; })[0] || null;
  }
  // Single-note hearing used to live inside the 'listen' tab.
  store.moveItems('listen', 'hearnote', 'n:');
  const main = document.getElementById('main');
  const tabs = document.getElementById('tabs');
  const midiStatus = document.getElementById('midi-status');
  let active = null;

  function show(id) {
    id = idFor(id) || 'note';
    if (active && active.unmount) active.unmount();
    Array.prototype.forEach.call(tabs.querySelectorAll('button'), function (b) {
      const on = b.dataset.mode === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // phones: tabs row scrolls
    });
    active = root.Modes[id].create(ctx);
    active.mount(main);
    try { root.localStorage.setItem('perfectPitch.tab', id); } catch (e) { /* ignore */ }
    if (location.hash !== '#' + HASH[id]) history.replaceState(null, '', '#' + HASH[id]);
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

  // Language menu (only when there is more than one language); each option in its own language.
  const langs = root.I18n.locales();
  if (langs.length > 1) {
    const sel = document.createElement('select');
    sel.className = 'lang-select';
    sel.setAttribute('aria-label', t('lang.label'));
    langs.forEach(function (code) {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = root.I18n.tIn(code, 'lang.name');
      o.selected = code === root.I18n.locale();
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { root.I18n.switchTo(sel.value); });
    midiStatus.after(sel);
  }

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
