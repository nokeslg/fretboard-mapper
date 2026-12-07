// Pitch and spelling helpers. Pitch class (pc) 0 = C ... 11 = B. Strings are stored as MIDI numbers.

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letter = (typeof LETTERS)[number];
const LETTER_PC: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

export type SpelledNote = { letter: Letter; acc: number }; // acc: -2..2 (flats negative)

export function pcOf(n: SpelledNote): number {
  return mod12(LETTER_PC[n.letter] + n.acc);
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Name a pitch class with plain sharps or flats (ASCII: "Bb", "F#"). */
export function pcName(pc: number, flats: boolean): string {
  return (flats ? FLAT_NAMES : SHARP_NAMES)[mod12(pc)];
}

export function spelledName(n: SpelledNote): string {
  const acc = n.acc > 0 ? '#'.repeat(n.acc) : 'b'.repeat(-n.acc);
  return n.letter + acc;
}

/** Turn ASCII accidentals into music symbols for display. */
export function pretty(name: string): string {
  return name.replace(/bb/g, '𝄫').replace(/##/g, '𝄪').replace(/(?<=[A-G])b/g, '♭').replace(/#/g, '♯');
}

/** Parse "Ab", "F#", "C", "Bb2", "f#1" into a spelled note (+ optional octave). */
export function parseNote(raw: string): { note: SpelledNote; octave?: number } | null {
  const m = raw.trim().match(/^([A-Ga-g])(#{1,2}|b{1,2}|♯|♭)?(-?\d)?$/);
  if (!m) return null;
  const letter = m[1].toUpperCase() as Letter;
  const a = m[2] ?? '';
  const acc = a === '♯' ? 1 : a === '♭' ? -1 : a.startsWith('#') ? a.length : -a.length;
  return { note: { letter, acc }, octave: m[3] !== undefined ? Number(m[3]) : undefined };
}

/** MIDI number -> octave number (C4 = 60). */
export const octaveOf = (midi: number) => Math.floor(midi / 12) - 1;

/** Spell `pc` at the letter `steps` above `root` (used for scale degrees). */
export function spellAt(root: SpelledNote, steps: number, pc: number): SpelledNote {
  const li = (LETTERS.indexOf(root.letter) + steps) % 7;
  const letter = LETTERS[li];
  let acc = mod12(pc - LETTER_PC[letter]);
  if (acc > 6) acc -= 12;
  return { letter, acc };
}

/** Roots offered in the picker, both spellings of each black key. */
export const ROOTS = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];

/** Names used when naming tunings (the spellings guitarists usually say). */
export const TUNING_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
