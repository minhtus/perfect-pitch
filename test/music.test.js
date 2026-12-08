const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/music.js');
const C = require('../js/core.js');

const names = (chord) => chord.notes.map((n) => M.name(n, true));

test('midi numbers and staff steps', () => {
  assert.equal(M.midi(M.note('C', 0, 4)), 60);
  assert.equal(M.midi(M.note('A', 0, 4)), 69);
  assert.equal(M.midi(M.note('B', 1, 3)), 60); // B#3 == C4
  assert.equal(M.midi(M.note('C', -1, 4)), 59);
  assert.equal(M.step(M.note('C', 0, 4)), 28);
  assert.equal(M.step(M.note('E', 0, 4)), 30); // treble bottom line
  assert.equal(M.step(M.note('F', 0, 5)), 38); // treble top line
  assert.equal(M.step(M.note('G', 0, 2)), 18); // bass bottom line
  assert.deepEqual(M.fromStep(28), M.note('C', 0, 4));
  assert.deepEqual(M.fromStep(27), M.note('B', 0, 3));
});

test('triads are spelled correctly', () => {
  assert.deepEqual(names(M.buildChord(M.note('C', 0, 4), 'maj')), ['C4', 'E4', 'G4']);
  assert.deepEqual(names(M.buildChord(M.note('D', 0, 4), 'maj')), ['D4', 'F♯4', 'A4']);
  assert.deepEqual(names(M.buildChord(M.note('E', -1, 4), 'min')), ['E♭4', 'G♭4', 'B♭4']);
  assert.deepEqual(names(M.buildChord(M.note('B', 0, 3), 'dim')), ['B3', 'D4', 'F4']);
  assert.deepEqual(names(M.buildChord(M.note('C', 0, 4), 'aug')), ['C4', 'E4', 'G♯4']);
  assert.deepEqual(names(M.buildChord(M.note('A', 0, 3), 'min')), ['A3', 'C4', 'E4']);
});

test('seventh chords are spelled correctly', () => {
  assert.deepEqual(names(M.buildChord(M.note('G', 0, 3), 'dom7')), ['G3', 'B3', 'D4', 'F4']);
  assert.deepEqual(names(M.buildChord(M.note('C', 0, 4), 'maj7')), ['C4', 'E4', 'G4', 'B4']);
  assert.deepEqual(names(M.buildChord(M.note('B', 0, 3), 'hdim7')), ['B3', 'D4', 'F4', 'A4']);
  assert.deepEqual(names(M.buildChord(M.note('C', 0, 4), 'dim7')), ['C4', 'E♭4', 'G♭4', 'B𝄫4']);
});

test('inversions move bottom notes up an octave', () => {
  assert.deepEqual(names(M.buildChord(M.note('C', 0, 4), 'maj', 1)), ['E4', 'G4', 'C5']);
  assert.deepEqual(names(M.buildChord(M.note('C', 0, 4), 'maj', 2)), ['G4', 'C5', 'E5']);
});

test('chord names', () => {
  assert.equal(M.chordName(M.buildChord(M.note('F', 1, 3), 'min')), 'F♯m');
  assert.equal(M.chordName(M.buildChord(M.note('B', -1, 3), 'dom7')), 'B♭7');
});

test('matchesChord accepts any voicing, rejects wrong notes', () => {
  const cmaj = M.buildChord(M.note('C', 0, 4), 'maj');
  assert.ok(M.matchesChord([60, 64, 67], cmaj));
  assert.ok(M.matchesChord([52, 55, 60, 72], cmaj)); // E3 G3 C4 C5
  assert.ok(!M.matchesChord([60, 63, 67], cmaj));
  assert.ok(!M.matchesChord([60, 64], cmaj));
});

test('note items: ranges and accidental filtering', () => {
  const treble = C.noteItems({ clef: 'treble', range: 'beginner', accidentals: false });
  assert.deepEqual(treble.map((i) => M.name(i.note, true)), ['C4', 'D4', 'E4', 'F4', 'G4']);
  const acc = C.noteItems({ clef: 'treble', range: 'beginner', accidentals: true });
  const accNames = acc.map((i) => M.name(i.note, true));
  assert.ok(accNames.includes('F♯4'));
  assert.ok(!accNames.includes('E♯4'));
  assert.ok(!accNames.includes('C♭4'));
  const both = C.noteItems({ clef: 'both', range: 'beginner', accidentals: false });
  assert.equal(both.length, 10);
  assert.equal(new Set(both.map((i) => i.key)).size, both.length);
});

test('chord reading items stay in window and avoid double accidentals', () => {
  const items = C.chordReadingItems({
    clef: 'both', qualities: Object.keys(M.QUALITIES), inversions: true, accidentalRoots: true,
  });
  assert.ok(items.length > 100);
  assert.equal(new Set(items.map((i) => i.key)).size, items.length);
  for (const item of items) {
    assert.ok(M.maxAbsAccidental(item.chord) <= 1, item.key);
    const steps = item.chord.notes.map(M.step);
    const win = item.clef === 'treble' ? [19, 48] : [7, 37];
    assert.ok(steps[0] >= win[0] && steps[steps.length - 1] <= win[1], item.key);
  }
});

test('random listening chord is valid', () => {
  for (let i = 0; i < 50; i++) {
    const chord = C.randomListeningChord({ quality: 'dim7', inversion: 0 });
    assert.ok(M.maxAbsAccidental(chord) <= 1);
    assert.equal(chord.notes.length, 4);
  }
});

test('weighting favours missed items and never repeats the last one', () => {
  assert.ok(C.itemWeight({ c: 0, w: 5, ms: 5000 }) > C.itemWeight({ c: 5, w: 0, ms: 5000 }));
  const items = [{ key: 'a' }, { key: 'b' }];
  for (let i = 0; i < 20; i++) assert.equal(C.pickWeighted(items, () => null, 'a').key, 'b');
});

test('store records stats and settings', () => {
  const store = C.createStore(C.memoryStorage());
  store.record('note', 'x', true, 1000, 1);
  store.record('note', 'x', false, 3000, 0);
  const s = store.summary('note');
  assert.equal(s.total, 2);
  assert.equal(s.accuracy, 0.5);
  assert.equal(s.avgSec, 2);
  assert.equal(s.weakest[0].key, 'x');
  store.setSettings('note', { clef: 'bass' });
  assert.deepEqual(store.getSettings('note', { clef: 'treble', range: 'staff' }), { clef: 'bass', range: 'staff' });
});

test('wide note range reaches 4 ledger lines', () => {
  const t = C.noteItems({ clef: 'treble', range: 'wide', accidentals: false }).map((i) => M.name(i.note, true));
  assert.equal(t[0], 'F3');
  assert.equal(t[t.length - 1], 'G6');
  const b = C.noteItems({ clef: 'bass', range: 'wide', accidentals: false }).map((i) => M.name(i.note, true));
  assert.equal(b[0], 'F1');
  assert.equal(b[b.length - 1], 'C5');
});

test('wider chord range adds octave placements within the wide window', () => {
  const base = { clef: 'treble', qualities: ['maj', 'min'], inversions: false, accidentalRoots: false };
  const normal = C.chordReadingItems(base);
  const wide = C.chordReadingItems({ ...base, wide: true });
  assert.ok(wide.length > normal.length);
  assert.equal(new Set(wide.map((i) => i.key)).size, wide.length);
  for (const i of wide) {
    const steps = i.chord.notes.map(M.step);
    assert.ok(steps[0] >= 24 && steps[steps.length - 1] <= 46, i.key);
  }
});

test('chord choices: 4 unique names, correct one included, close distractors first', () => {
  const items = C.chordReadingItems({ clef: 'treble', qualities: ['maj', 'min'], inversions: false, accidentalRoots: false });
  for (const item of items) {
    const ch = C.chordChoices(item, items, 4);
    assert.equal(ch.length, 4);
    assert.equal(new Set(ch).size, 4);
    assert.ok(ch.includes(M.chordName(item.chord)));
    // with major+minor enabled, the same root with the other type is always offered
    const other = M.chordName(item.chord).endsWith('m') ? M.name(item.chord.root) : M.name(item.chord.root) + 'm';
    assert.ok(ch.includes(other), ch.join(','));
  }
  const tiny = C.chordReadingItems({ clef: 'treble', qualities: ['maj'], inversions: false, accidentalRoots: false }).slice(0, 2);
  assert.equal(C.chordChoices(tiny[0], tiny, 4).length, 2);
});

test('hear-note items: white keys by default, 12 with black keys, labelled', () => {
  assert.equal(C.hearNoteItems({ blackKeys: false }).length, 7);
  const all = C.hearNoteItems({ blackKeys: true });
  assert.equal(all.length, 12);
  assert.equal(all[1].label, 'C♯/D♭');
  assert.equal(all[0].label, 'C');
  all.forEach((it, pc) => assert.equal(M.pitchClass(M.midi(C.noteForPc(it.pc, 4))), pc));
});

test('moveItems migrates prefixed stats between exercises', () => {
  const store = C.createStore(C.memoryStorage());
  store.record('listen', 'n:0', true, 1000, 1);
  store.record('listen', 'maj/i0', false, 1000, 0);
  store.moveItems('listen', 'hearnote', 'n:');
  assert.equal(store.summary('listen').total, 1);
  assert.equal(store.summary('hearnote').total, 1);
  assert.equal(store.statsFor('hearnote', 'n:0').c, 1);
  assert.equal(store.statsFor('listen', 'n:0'), undefined);
});
