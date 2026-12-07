import { mod12, parseNote, pcOf, TUNING_NAMES } from './notes';

export type Tuning = { id: string; name: string; strings: number[] }; // MIDI, low -> high

const t = (id: string, name: string, strings: number[]): Tuning => ({ id, name, strings });

export const PRESETS: Record<6 | 7 | 8, Tuning[]> = {
  6: [
    t('e-std', 'E Standard', [40, 45, 50, 55, 59, 64]),
    t('drop-d', 'Drop D', [38, 45, 50, 55, 59, 64]),
    t('eb-std', 'Eb Standard', [39, 44, 49, 54, 58, 63]),
    t('drop-cs', 'Drop C#', [37, 44, 49, 54, 58, 63]),
    t('d-std', 'D Standard', [38, 43, 48, 53, 57, 62]),
    t('drop-c', 'Drop C', [36, 43, 48, 53, 57, 62]),
    t('c-std', 'C Standard', [36, 41, 46, 51, 55, 60]),
    t('drop-b', 'Drop B', [35, 42, 47, 52, 56, 61]),
    t('b-std-6', 'B Standard', [35, 40, 45, 50, 54, 59]),
    t('drop-a-6', 'Drop A', [33, 40, 45, 50, 54, 59]),
    t('dadgad', 'DADGAD', [38, 45, 50, 55, 57, 62]),
    t('open-d', 'Open D', [38, 45, 50, 54, 57, 62]),
    t('open-e', 'Open E', [40, 47, 52, 56, 59, 64]),
    t('open-g', 'Open G', [38, 43, 50, 55, 59, 62]),
    t('open-c', 'Open C', [36, 43, 48, 55, 60, 64]),
    t('open-bb-b3', 'Open Bb add b3', [34, 41, 46, 50, 53, 61]),
  ],
  7: [
    t('b-std-7', 'B Standard', [35, 40, 45, 50, 55, 59, 64]),
    t('drop-a-7', 'Drop A', [33, 40, 45, 50, 55, 59, 64]),
    t('bb-std-7', 'Bb Standard', [34, 39, 44, 49, 54, 58, 63]),
    t('drop-ab-7', 'Drop Ab', [32, 39, 44, 49, 54, 58, 63]),
    t('a-std-7', 'A Standard', [33, 38, 43, 48, 53, 57, 62]),
    t('drop-g-7', 'Drop G', [31, 38, 43, 48, 53, 57, 62]),
    t('ab-std-7', 'Ab Standard', [32, 37, 42, 47, 52, 56, 61]),
    t('drop-fs-7', 'Drop F#', [30, 37, 42, 47, 52, 56, 61]),
    t('g-std-7', 'G Standard', [31, 36, 41, 46, 51, 55, 60]),
  ],
  8: [
    t('fs-std-8', 'F# Standard', [30, 35, 40, 45, 50, 55, 59, 64]),
    t('drop-e-8', 'Drop E', [28, 35, 40, 45, 50, 55, 59, 64]),
    t('f-std-8', 'F Standard', [29, 34, 39, 44, 49, 54, 58, 63]),
    t('drop-eb-8', 'Drop Eb', [27, 34, 39, 44, 49, 54, 58, 63]),
    t('e-std-8', 'E Standard', [28, 33, 38, 43, 48, 53, 57, 62]),
    t('drop-d-8', 'Drop D', [26, 33, 38, 43, 48, 53, 57, 62]),
  ],
};

export const ALL_PRESETS = [...PRESETS[6], ...PRESETS[7], ...PRESETS[8]];

/** Semitones between neighbouring strings, low -> high. */
export const intervalsBetween = (s: number[]) => s.slice(1).map((v, i) => v - s[i]);

/** The standard shape for n strings: all 4ths except a major 3rd under the second-highest string. */
function standardPattern(n: number): number[] {
  const p = Array(n - 1).fill(5);
  p[n - 3] = 4;
  return p;
}

const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Work out a readable name for any list of string pitches. */
export function nameTuning(strings: number[]): string {
  const n = strings.length;
  const exact = ALL_PRESETS.find((p) => same(p.strings, strings));
  if (exact) return exact.name;
  const iv = intervalsBetween(strings);
  const low = TUNING_NAMES[mod12(strings[0])];
  if (n >= 4 && same(iv, standardPattern(n))) return `${low} Standard`;
  const drop = standardPattern(n);
  drop[0] = 7;
  if (n >= 4 && same(iv, drop)) return `Drop ${low}`;
  // Same shape as a preset, moved up or down
  for (const p of ALL_PRESETS) {
    if (p.strings.length === n && same(intervalsBetween(p.strings), iv)) {
      const d = strings[0] - p.strings[0];
      return `${p.name} ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
    }
  }
  return 'Custom';
}

export const transpose = (s: number[], n: number) => s.map((v) => v + n);

/** Lowest string down a whole step (or back up if it's already dropped). */
export function toggleDrop(s: number[]): number[] {
  const iv = s[1] - s[0];
  const out = [...s];
  out[0] = iv === 7 ? s[0] + 2 : s[0] - 2;
  return out;
}

export const isDropped = (s: number[]) => s.length > 1 && s[1] - s[0] === 7;

/** Add a string below: a 4th under the current low string, or a 5th if the guitar is in a drop tuning. */
export function addLowString(s: number[]): number[] {
  if (isDropped(s)) {
    // Undo the drop, add a 4th below, then drop the new low string.
    const undropped = toggleDrop(s);
    return toggleDrop([undropped[0] - 5, ...undropped]);
  }
  return [s[0] - 5, ...s];
}

/**
 * Parse typed tunings like "Ab Eb Ab Db Gb Bb Eb" or "B1 E2 A2 D3 G3 B3 E4" (low -> high).
 * Without octaves, the low string is placed where that string count usually sits and each next
 * string goes to the nearest higher pitch.
 */
export function parseTuning(text: string): number[] | null {
  const parts = text.replace(/[,|-]/g, ' ').split(/\s+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 10) return null;
  const parsed = parts.map(parseNote);
  if (parsed.some((p) => !p)) return null;
  const notes = parsed as NonNullable<(typeof parsed)[number]>[];
  const out: number[] = [];
  const anchor = { 6: 40, 7: 35, 8: 30 }[notes.length as 6 | 7 | 8] ?? 40;
  notes.forEach((p, i) => {
    const pc = pcOf(p.note);
    if (p.octave !== undefined) {
      out.push((p.octave + 1) * 12 + pc);
    } else if (i === 0) {
      // Closest to the usual low note, leaning lower (anchor-7 .. anchor+4)
      let m = anchor - 7;
      while (mod12(m) !== pc) m++;
      out.push(m);
    } else {
      let m = out[i - 1] + 1;
      while (mod12(m) !== pc) m++;
      out.push(m);
    }
  });
  return out;
}
