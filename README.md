# Perfect Pitch

A free, no-account piano trainer that runs in the browser: **https://minhtus.github.io/perfect-pitch/**

Four exercises:

| Tab | What you do | Answer with |
|-----|-------------|-------------|
| **Read notes** | A note appears on the staff; name it | Note buttons (one row: C, C♯/D♭, D …), computer keys `C D E F G A B` (Shift + letter = ♯), on-screen piano, or your digital piano |
| **Read chords** | A chord appears on the staff; name it | **Chord name:** click the root in the row for its type (or row number, then letter); or play it on the keys / your piano in any octave. **Exact keys:** press exactly the notes shown |
| **Hear notes** | A note plays; name it | Note buttons / keys, on-screen piano, or your piano. **Reference C** plays middle C to get your bearings |
| **Hear chords** | A chord plays; identify it | **Chord type** (Major, Minor…), or **Exact chord**: one click on its name in the same chord-name grid as Read chords, or play it back on the keys / your piano |

In both hearing tabs `Space` replays, and after a miss you can compare both sounds. While the question plays as a broken chord (Play as: Broken), replay and answering wait until it ends; any other sound cuts off the previous one, so sounds never collide.

Each tab has the same kind of settings (Clef, Range, Answer by, ♯ and ♭, Chord types, Inversions,
Play as). By ear, F♯ and G♭ count as the same answer.
Items you miss or answer slowly come up more often. Progress is saved in your browser
(nothing leaves your computer); open **Your progress** to see accuracy and weak spots.

**Defaults:** treble clef, notes around middle C, major + minor chords only. Turn on more in the settings.

## Run it

Use the site above in **Chrome or Edge**. Or run it offline with no install and no build:
clone or download this repo and double-click `src/index.html`.

## Connecting your digital piano (MIDI)

1. Most digital pianos have a square **USB "to Host"** port. Connect it to the PC with a
   USB-A to USB-B cable (the printer-cable kind). Windows normally needs no driver.
2. Open the app in Chrome or Edge. The first time, the browser asks to allow MIDI devices: click **Allow**.
3. The header changes from **○ No piano** to **● Piano**. Now just play the answers.

If it says **MIDI blocked**: click the icon left of the address bar, set MIDI devices to Allow, reload.
If it says **MIDI not supported**: use Chrome or Edge (Firefox/Safari don't support it well).
If it stays **No piano**: close other apps that use the piano (its companion app, a DAW,
Synthesia, etc.), because on Windows only one app can hold the MIDI port at a time. Then
unplug/replug and reload the page.

## Development

```
pnpm install
pnpm test       # unit tests (node --test)
pnpm build      # src/ → dist/: scripts joined + minified, CSS minified, hashed file names
```

Every push to `main` runs `.github/workflows/pages.yml`: install, test, build, then publish
`dist/` to GitHub Pages. The workflow only knows `pnpm test` and `pnpm build`, so a move to
another language (TypeScript, a compiled language to WebAssembly…) only changes `scripts/build.mjs`.

Plain HTML/CSS/JS with no framework, build step or dependencies. Classic `<script>` tags
(not ES modules) so it works when opened straight from `file://`. Browser APIs used:
Web Audio (sound), Web MIDI (digital piano), SVG (staff), localStorage (progress). Layout:

Source lives in `src/`:

- `js/i18n.js`, `js/locales/en.js`: every user-visible string (see Translations below)
- `js/music.js`: note/chord spelling, MIDI numbers, staff positions
- `js/core.js`: exercise item lists, adaptive picking, saved stats/settings
- `js/staff.js`: SVG staff rendering
- `js/audio.js`: Web Audio piano-like synth
- `js/input.js`: on-screen piano + Web MIDI
- `js/options.js`: shared settings fields (Clef, Range, Answer by, ♯ and ♭, Chord types…) used by every tab
- `js/modes/*.js`: the four exercises
- `fonts/NotoMusic-music.woff2`: music symbols from [Noto Music](https://fonts.google.com/noto/specimen/Noto+Music) (SIL Open Font License 1.1, see `fonts/OFL.txt`)

## Translations

All text goes through `I18n.t('key', { placeholders })`; the English strings live in
`src/js/locales/en.js`, Vietnamese in `vi.js`. A language menu in the header appears when there
is more than one language. To add a language, copy that file to `locales/<code>.js` (for example
`vi.js`), translate the values (keep the keys and `{placeholders}`), register it under its code
in the last lines and add its `<script>` after `en.js` in `src/index.html`. Missing keys fall back
to English. The language comes from `?lang=<code>`, then the saved choice, then the browser.
Note names (C, C♯/D♭) and chord symbols (Cm, C°7) are notation and are not translated.
`pnpm test` fails if the code uses a key that `en.js` lacks, or `en.js` has unused keys.

## Later

- Chord learning (guided lessons on how each chord is built)
