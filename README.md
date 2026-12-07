# Fretboard Mapper

A desktop-first fretboard visualizer built for extended-range guitars.

- 6 / 7 / 8-string toggle that keeps your tuning (removed low strings come back when you switch back)
- Tuning presets for each string count, plus an editor: per-string ± steps, type a tuning (`Ab Eb Ab Db Gb Bb Eb`), drop/undrop, whole-tuning half steps, add/remove low strings, saved tunings
- Auto-naming for any tuning (Drop Ab, G Standard, "DADGAD +2", Custom)
- 44 scales, from the major modes to Phrygian dominant, Hungarian minor, Hirajoshi and the diminished scales, with search
- Key-aware spelling, so F minor reads F G A♭ B♭ C D♭ E♭, not sharps
- Labels by note, interval, degree or blank; color by degree or root only
- Diatonic triads and 7ths with Roman numerals; click one to light up its notes on the neck
- Click any note to hear it (plucked-string synth) and see every place that exact pitch lives
- Fret count 12–27, left-handed view, other notes on/off
- The URL keeps the whole setup, so views can be bookmarked

## Develop

```
npm install
npm run dev
npx vitest run
```

Theory code lives in `src/theory` with no React in it. Pushing to `main` builds and deploys to GitHub Pages.
