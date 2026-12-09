const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/js/music.js');
const C = require('../src/js/core.js');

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
    clef: 'both', qualities: Object.keys(M.QUALITIES), inversions: true, accidentals: true,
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

test('weighting favours missed items; by default never the same item twice', () => {
  assert.ok(C.itemWeight({ c: 0, w: 5, ms: 5000 }) > C.itemWeight({ c: 5, w: 0, ms: 5000 }));
  const items = [{ key: 'a' }, { key: 'b' }];
  for (let i = 0; i < 20; i++) assert.equal(C.pickWeighted(items, () => null, 'a').key, 'b');
});

test('soft repeats: two items no longer just alternate', () => {
  const items = [{ key: 'a' }, { key: 'b' }];
  let rng = 1; const r = () => (rng = (rng * 16807) % 2147483647) / 2147483647; // seeded
  let repeats = 0, last = 'a';
  for (let i = 0; i < 3000; i++) { const k = C.pickWeighted(items, () => null, last, r, 0.5).key; if (k === last) repeats++; last = k; }
  const share = repeats / 3000; // equal weights: 0.5 / 1.5 = one in three
  assert.ok(share > 0.28 && share < 0.39, 'repeat share ' + share);
});

test('recent answers drive the weight; unseen sits between mastered and missed', () => {
  const store = C.createStore(C.memoryStorage());
  const w = () => C.itemWeight(store.statsFor('m', 'x'));
  const unseen = w();
  store.record('m', 'x', true, 1500); const oneRight = w();
  store.record('m', 'x', true, 1500); store.record('m', 'x', true, 1500); const threeRight = w();
  assert.ok(oneRight < unseen && threeRight < oneRight, 'every right answer lowers the weight');
  store.record('m', 'y', false, 1500);
  assert.ok(C.itemWeight(store.statsFor('m', 'y')) > unseen, 'a miss ranks above unseen');
  // five misses, then twenty right: back below unseen (old mistakes fade)
  for (let i = 0; i < 5; i++) store.record('m', 'z', false, 1500);
  for (let i = 0; i < 20; i++) store.record('m', 'z', true, 1500);
  assert.ok(C.itemWeight(store.statsFor('m', 'z')) < unseen);
  // slow answers count, then fade once you are quick again
  for (let i = 0; i < 3; i++) store.record('m', 's', true, 8000);
  const slow = C.itemWeight(store.statsFor('m', 's'));
  for (let i = 0; i < 6; i++) store.record('m', 's', true, 1000);
  assert.ok(slow > C.itemWeight(store.statsFor('m', 's')) + 1);
});

test('stats saved before recent averages existed still rank sensibly', () => {
  const unseen = C.itemWeight(null);
  assert.ok(C.itemWeight({ c: 1, w: 0, ms: 1500 }) < unseen);
  assert.ok(C.itemWeight({ c: 0, w: 1, ms: 1500 }) > unseen);
  const store = C.createStore(C.memoryStorage());
  store.record('m', 'old', true, 1000); // an item with e/t gets them on its next answer
  assert.equal(typeof store.statsFor('m', 'old').e, 'number');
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

test('chord ranges match note ranges: every note of every chord fits', () => {
  const base = { qualities: Object.keys(M.QUALITIES), inversions: true, accidentals: true };
  for (const clef of ['treble', 'bass']) {
    for (const range of ['staff', 'ledger', 'wide']) {
      const items = C.chordReadingItems({ ...base, clef, range });
      const [lo, hi] = C.NOTE_RANGES[clef][range];
      assert.ok(items.length > 0, clef + ' ' + range);
      assert.equal(new Set(items.map((i) => i.key)).size, items.length);
      for (const i of items) {
        const steps = i.chord.notes.map(M.step);
        assert.ok(steps[0] >= lo && steps[steps.length - 1] <= hi, clef + ' ' + range + ' ' + i.key);
      }
    }
  }
  // wider ranges give more placements
  const n = (range) => C.chordReadingItems({ ...base, clef: 'treble', range }).length;
  assert.ok(n('staff') < n('ledger') && n('ledger') < n('wide'));
});

test('middle C position chords are built on the five notes under the hand', () => {
  const items = C.chordReadingItems({ clef: 'treble', range: 'beginner', qualities: ['maj', 'min'], inversions: false, accidentals: false });
  const roots = [...new Set(items.map((i) => M.name(i.chord.root, true)))].sort();
  assert.deepEqual(roots, ['C4', 'D4', 'E4', 'F4', 'G4']);
  const bass = C.chordReadingItems({ clef: 'bass', range: 'beginner', qualities: ['maj'], inversions: false, accidentals: false });
  assert.deepEqual([...new Set(bass.map((i) => M.name(i.chord.root, true)))].sort(), ['A3', 'B3', 'C4', 'F3', 'G3']);
});

test('hear-note items: white keys by default, 12 with black keys, labelled', () => {
  assert.equal(C.hearNoteItems({ accidentals: false }).length, 7);
  const all = C.hearNoteItems({ accidentals: true });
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

test('hearing chords: root lands in one of the chosen octaves', () => {
  for (const [range, octs] of Object.entries(C.HEAR_OCTAVES)) {
    for (let i = 0; i < 40; i++) {
      const chord = C.randomListeningChord({ quality: 'min7', inversion: 0 }, null, octs);
      assert.ok(octs.includes(chord.root.octave), range + ': ' + M.name(chord.root, true));
      assert.ok(M.maxAbsAccidental(chord) <= 1);
    }
  }
});

test('chord types: triads plus "Add 7ths"', () => {
  assert.deepEqual(M.chordTypes(['maj', 'min'], false), ['maj', 'min']);
  assert.deepEqual(M.chordTypes(['maj', 'min'], true), ['maj', 'min', 'maj7', 'dom7', 'min7']);
  assert.deepEqual(M.chordTypes(['dim', 'aug'], true), ['dim', 'aug', 'hdim7', 'dim7']);
  // each type's triad and seventh match its intervals
  const SEMIS = { min: 10, maj: 11, dim: 9 };
  for (const [q, d] of Object.entries(M.QUALITIES)) {
    assert.ok(M.TRIADS.includes(d.triad), q);
    assert.deepEqual(d.intervals.slice(0, 3), M.QUALITIES[d.triad].intervals, q + ' triad');
    assert.equal(d.intervals[3] && d.intervals[3][1], d.seventh === 'none' ? undefined : SEMIS[d.seventh], q + ' seventh');
  }
});
