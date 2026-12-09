// English strings (the fallback for every other language).
// To add a language: copy this file to locales/<code>.js, translate the values (keep the keys and
// the {placeholders}), change the code in the last lines, and add its <script> after this one in
// index.html. Plural keys end in .one / .other (and .few / .many … where the language needs them).
(function (root) {
  'use strict';
  const en = {
    // Page
    'app.title': 'Perfect Pitch',
    'app.description': 'Free piano trainer: read notes and chords, train your ear for notes and chords.',
    'app.tabs': 'Exercises',
    'lang.name': 'English', // shown in the language menu, in the language itself
    'lang.label': 'Language',

    // Tabs
    'tab.note': 'Read notes',
    'tab.chord': 'Read chords',
    'tab.hearnote': 'Hear notes',
    'tab.listen': 'Hear chords',

    // MIDI status (header) and its tooltip
    'midi.connected': '● Piano',
    'midi.denied': '○ MIDI blocked',
    'midi.unsupported': '○ MIDI not supported',
    'midi.none': '○ No piano',
    'midi.detail.connected': 'Piano connected: {names}',
    'midi.detail.denied': 'MIDI access was blocked',
    'midi.detail.unsupported': 'MIDI not supported in this browser (use Chrome or Edge)',
    'midi.detail.none': 'No piano connected (on-screen keys work)',

    // Settings
    'opt.clef': 'Clef',
    'opt.clef.treble': 'Treble',
    'opt.clef.bass': 'Bass',
    'opt.clef.both': 'Both',
    'opt.range': 'Range',
    'opt.range.beginner': 'Middle C position',
    'opt.range.staff': 'Staff',
    'opt.range.ledger': 'Staff + 2 ledger lines',
    'opt.range.wide': 'Staff + 4 ledger lines',
    'opt.octaves.one': '{count} octave ({from}–{to})',
    'opt.octaves.other': '{count} octaves ({from}–{to})',
    'opt.answerBy': 'Answer by',
    'opt.answerBy.noteName': 'Note name',
    'opt.answerBy.exactKey': 'Exact key',
    'opt.answerBy.chordName': 'Chord name',
    'opt.answerBy.exactKeys': 'Exact keys',
    'opt.answerBy.chordType': 'Chord type',
    'opt.answerBy.exactChord': 'Exact chord',
    'opt.accidentals': '♯ and ♭',
    'opt.chordTypes': 'Chord types',
    'opt.sevenths': 'Add 7ths',
    'opt.inversions': 'Inversions',
    'opt.playback': 'Play as',
    'opt.playback.block': 'Block',
    'opt.playback.arpeggio': 'Broken',
    'opt.playback.both': 'Broken, then block',

    // Music terms
    'quality.maj': 'Major',
    'quality.min': 'Minor',
    'quality.dim': 'Diminished',
    'quality.aug': 'Augmented',
    'quality.maj7': 'Major 7th',
    'quality.dom7': 'Dominant 7th',
    'quality.min7': 'Minor 7th',
    'quality.hdim7': 'Half-dim 7th',
    'quality.dim7': 'Diminished 7th',
    'inversion.0': 'Root position',
    'inversion.1': '1st inversion',
    'inversion.2': '2nd inversion',
    'inversion.3': '3rd inversion',
    'clef.treble': 'treble',
    'clef.bass': 'bass',

    // Shared pieces
    'ui.either': '{a} or {b}',
    'ui.chordRow': '{quality} (key {n})',
    'ui.checkChord': 'Check chord',
    'piano.key': 'Piano key {midi}',

    // Scoreboard ({value} is shown in bold)
    'score.correct': '{value} correct',
    'score.streak': '{value} streak',
    'score.best': 'best {value}',

    // Progress panel
    'stats.title': 'Your progress',
    'stats.answered': 'Answered',
    'stats.accuracy': 'Accuracy',
    'stats.avgTime': 'Avg time',
    'stats.today': 'Today',
    'stats.bestStreak': 'Best streak',
    'stats.seconds': '{value}s',
    'stats.needsWork': 'Needs work (shown more often)',
    'stats.rightWrong': '{right}✓ {wrong}✗',
    'stats.empty': 'Missed items will show up here.',
    'stats.reset': 'Reset progress',
    'stats.resetConfirm': 'Click again to erase progress for this exercise',

    // Answer feedback
    'feedback.right': '✓ {answer}',
    'feedback.wrong': '✗ It was {answer}',
    'feedback.wrongGiven': '✗ It was {answer} ({given})',
    'feedback.youSaid': 'you said {answer}',
    'feedback.youPressed': 'you pressed {answer}',

    // Read notes
    'note.prompt.key': 'Press this key',
    'note.hint.key': 'Press the exact key, in the right octave, on the keys below or on your piano. Middle C is labelled C4.',
    'note.hint.name': 'Answer with the buttons, your computer keys (C D E F G A B; Shift + letter = ♯), or any octave on the keys below / your piano.',
    'note.item': '{note} ({clef})',

    // Read chords
    'chord.prompt.key': 'Press these keys',
    'chord.hint.key': 'Press exactly the notes shown, in the right octave: click the keys below and press Check chord (or Enter), or play them on your piano.',
    'chord.hint.name': 'Click the chord name. Keyboard: the row number (1 = top row), then the letter (Shift + letter = ♯). The chord played on the keys below or your piano, any octave, also counts.',
    'chord.youSaid': 'you said {root} {quality}',
    'chord.item': '{chord}, {clef}',
    'chord.itemInv': '{chord} ({inversion}), {clef}',

    // Hear notes / Hear chords
    'hear.start': '▶ Start',
    'hear.again': '↻ Play again',
    'hear.reference': 'Reference C',
    'hear.referenceTitle': 'Hear middle C to get your bearings',
    'hear.correct': 'Hear correct',
    'hear.yours': 'Hear yours',
    'hear.yoursTitle': 'Hear {answer}',
    'hear.next': 'Next →',
    'hear.idle': 'Press Start, listen, then answer.',
    'hear.ask.notes': 'Which note is it?',
    'hear.ask.exact': 'Which chord is it?',
    'hear.ask.type': 'Which chord type is it?',
    'hear.hint.type': 'Space = play again · number keys = answer · Enter = next',
    'hear.hint.exact': 'Click the chord name (keyboard: row number, then letter). Or find the chord on the keys below and press Check chord, or play it on your piano. Space = play again.',
    'hear.hint.noteKey': 'Press the exact key you heard, in the right octave, on the keys below or your piano (middle C = C4). Space = play again.',
    'hear.hint.noteName': 'Name the note (C D E F G A B keys; Shift + letter = ♯) or press it in any octave on the keys below / your piano. Space = play again.',
    'hear.yourKeys': 'the keys you picked',
    'hear.yourPlaying': 'what you played',
    'hear.item': '{quality}',
    'hear.itemInv': '{quality} ({inversion})',
    'hear.itemExact': '{item}, exact',
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = en;
  else root.I18n.add('en', en);
})(typeof window !== 'undefined' ? window : this);
