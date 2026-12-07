import { mod12, type SpelledNote, spellAt, pcOf } from './notes';

// Each scale is written as interval names from the root ("1 b3 4 5 b7").
// The number gives the letter step (so spelling is correct) and the accidentals give the semitones.

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];

export type Interval = { label: string; number: number; semis: number };

export function parseInterval(label: string): Interval {
  const m = label.match(/^(b+|#+)?(\d+)$/);
  if (!m) throw new Error(`Bad interval ${label}`);
  const number = Number(m[2]);
  const acc = m[1] ? (m[1][0] === '#' ? m[1].length : -m[1].length) : 0;
  const base = MAJOR_STEPS[(number - 1) % 7] + 12 * Math.floor((number - 1) / 7);
  return { label, number, semis: base + acc };
}

export type Scale = {
  id: string;
  name: string;
  family: string;
  degrees: string; // "1 2 b3 4 5 b6 b7"
  aliases?: string[];
};

export const SCALES: Scale[] = [
  // Major modes
  { id: 'ionian', name: 'Major (Ionian)', family: 'Major modes', degrees: '1 2 3 4 5 6 7', aliases: ['major'] },
  { id: 'dorian', name: 'Dorian', family: 'Major modes', degrees: '1 2 b3 4 5 6 b7' },
  { id: 'phrygian', name: 'Phrygian', family: 'Major modes', degrees: '1 b2 b3 4 5 b6 b7' },
  { id: 'lydian', name: 'Lydian', family: 'Major modes', degrees: '1 2 3 #4 5 6 7' },
  { id: 'mixolydian', name: 'Mixolydian', family: 'Major modes', degrees: '1 2 3 4 5 6 b7' },
  { id: 'aeolian', name: 'Natural minor (Aeolian)', family: 'Major modes', degrees: '1 2 b3 4 5 b6 b7', aliases: ['minor'] },
  { id: 'locrian', name: 'Locrian', family: 'Major modes', degrees: '1 b2 b3 4 b5 b6 b7' },
  // Harmonic minor modes
  { id: 'harmonic-minor', name: 'Harmonic minor', family: 'Harmonic minor modes', degrees: '1 2 b3 4 5 b6 7' },
  { id: 'locrian-nat6', name: 'Locrian ♮6', family: 'Harmonic minor modes', degrees: '1 b2 b3 4 b5 6 b7' },
  { id: 'ionian-sharp5', name: 'Ionian ♯5', family: 'Harmonic minor modes', degrees: '1 2 3 4 #5 6 7' },
  { id: 'dorian-sharp4', name: 'Dorian ♯4', family: 'Harmonic minor modes', degrees: '1 2 b3 #4 5 6 b7', aliases: ['ukrainian dorian', 'romanian minor'] },
  { id: 'phrygian-dominant', name: 'Phrygian dominant', family: 'Harmonic minor modes', degrees: '1 b2 3 4 5 b6 b7', aliases: ['spanish gypsy', 'freygish'] },
  { id: 'lydian-sharp2', name: 'Lydian ♯2', family: 'Harmonic minor modes', degrees: '1 #2 3 #4 5 6 7' },
  { id: 'ultralocrian', name: 'Ultralocrian', family: 'Harmonic minor modes', degrees: '1 b2 b3 b4 b5 b6 bb7', aliases: ['super locrian bb7'] },
  // Melodic minor modes
  { id: 'melodic-minor', name: 'Melodic minor', family: 'Melodic minor modes', degrees: '1 2 b3 4 5 6 7', aliases: ['jazz minor'] },
  { id: 'dorian-b2', name: 'Dorian ♭2', family: 'Melodic minor modes', degrees: '1 b2 b3 4 5 6 b7', aliases: ['phrygian nat6'] },
  { id: 'lydian-augmented', name: 'Lydian augmented', family: 'Melodic minor modes', degrees: '1 2 3 #4 #5 6 7' },
  { id: 'lydian-dominant', name: 'Lydian dominant', family: 'Melodic minor modes', degrees: '1 2 3 #4 5 6 b7', aliases: ['overtone', 'acoustic'] },
  { id: 'mixolydian-b6', name: 'Mixolydian ♭6', family: 'Melodic minor modes', degrees: '1 2 3 4 5 b6 b7', aliases: ['hindu', 'aeolian dominant'] },
  { id: 'locrian-nat2', name: 'Locrian ♮2', family: 'Melodic minor modes', degrees: '1 2 b3 4 b5 b6 b7', aliases: ['half diminished'] },
  { id: 'altered', name: 'Altered', family: 'Melodic minor modes', degrees: '1 b2 b3 b4 b5 b6 b7', aliases: ['super locrian'] },
  // Other heptatonic
  { id: 'harmonic-major', name: 'Harmonic major', family: 'Other 7-note', degrees: '1 2 3 4 5 b6 7' },
  { id: 'hungarian-minor', name: 'Hungarian minor', family: 'Other 7-note', degrees: '1 2 b3 #4 5 b6 7', aliases: ['gypsy minor'] },
  { id: 'hungarian-major', name: 'Hungarian major', family: 'Other 7-note', degrees: '1 #2 3 #4 5 6 b7' },
  { id: 'double-harmonic', name: 'Double harmonic major', family: 'Other 7-note', degrees: '1 b2 3 4 5 b6 7', aliases: ['byzantine', 'arabic'] },
  { id: 'neapolitan-minor', name: 'Neapolitan minor', family: 'Other 7-note', degrees: '1 b2 b3 4 5 b6 7' },
  { id: 'neapolitan-major', name: 'Neapolitan major', family: 'Other 7-note', degrees: '1 b2 b3 4 5 6 7' },
  { id: 'persian', name: 'Persian', family: 'Other 7-note', degrees: '1 b2 3 4 b5 b6 7' },
  { id: 'enigmatic', name: 'Enigmatic', family: 'Other 7-note', degrees: '1 b2 3 #4 #5 #6 7' },
  // Pentatonic and blues
  { id: 'major-pentatonic', name: 'Major pentatonic', family: 'Pentatonic & blues', degrees: '1 2 3 5 6' },
  { id: 'minor-pentatonic', name: 'Minor pentatonic', family: 'Pentatonic & blues', degrees: '1 b3 4 5 b7' },
  { id: 'blues', name: 'Blues (minor)', family: 'Pentatonic & blues', degrees: '1 b3 4 b5 5 b7' },
  { id: 'major-blues', name: 'Major blues', family: 'Pentatonic & blues', degrees: '1 2 b3 3 5 6' },
  { id: 'hirajoshi', name: 'Hirajoshi', family: 'Pentatonic & blues', degrees: '1 2 b3 5 b6' },
  { id: 'in-sen', name: 'In Sen', family: 'Pentatonic & blues', degrees: '1 b2 4 5 b7' },
  { id: 'iwato', name: 'Iwato', family: 'Pentatonic & blues', degrees: '1 b2 4 b5 b7' },
  // Symmetric and others
  { id: 'whole-tone', name: 'Whole tone', family: 'Symmetric', degrees: '1 2 3 #4 #5 b7' },
  { id: 'dim-wh', name: 'Diminished (whole-half)', family: 'Symmetric', degrees: '1 2 b3 4 b5 b6 6 7' },
  { id: 'dim-hw', name: 'Diminished (half-whole)', family: 'Symmetric', degrees: '1 b2 b3 3 #4 5 6 b7', aliases: ['dominant diminished', 'octatonic'] },
  { id: 'augmented', name: 'Augmented', family: 'Symmetric', degrees: '1 #2 3 5 #5 7' },
  { id: 'prometheus', name: 'Prometheus', family: 'Symmetric', degrees: '1 2 3 #4 6 b7' },
  { id: 'chromatic', name: 'Chromatic', family: 'Symmetric', degrees: '1 b2 2 b3 3 4 #4 5 b6 6 b7 7' },
];

export const SCALE_BY_ID = Object.fromEntries(SCALES.map((s) => [s.id, s]));

export function intervalsOf(scale: Scale): Interval[] {
  return scale.degrees.split(' ').map(parseInterval);
}

export function semitoneSet(scale: Scale): number[] {
  return intervalsOf(scale).map((i) => mod12(i.semis));
}

export type ScaleNote = { pc: number; spelled: SpelledNote; interval: Interval; degree: number };

/** The scale's notes with correct letter names for this root. */
export function spellScale(root: SpelledNote, scale: Scale): ScaleNote[] {
  const rootPc = pcOf(root);
  return intervalsOf(scale).map((iv, i) => {
    const pc = mod12(rootPc + iv.semis);
    return { pc, spelled: spellAt(root, iv.number - 1, pc), interval: iv, degree: i + 1 };
  });
}

/** Step pattern between neighbouring notes, like "W W H W W H W". */
export function stepPattern(scale: Scale): string {
  const s = semitoneSet(scale);
  const steps = s.map((v, i) => mod12((s[i + 1] ?? 12) - v) || 12);
  return steps.map((d) => (d === 1 ? 'H' : d === 2 ? 'W' : d === 3 ? 'm3' : d === 4 ? 'M3' : String(d))).join(' ');
}

const setKey = (pcs: number[]) => [...pcs].sort((a, b) => a - b).join(',');

/** Other library scales that use the same notes, starting on each scale note (its modes). */
export function modesOf(root: SpelledNote, scale: Scale): { note: ScaleNote; scale: Scale }[] {
  const notes = spellScale(root, scale);
  const target = setKey(notes.map((n) => n.pc));
  const out: { note: ScaleNote; scale: Scale }[] = [];
  for (const n of notes) {
    if (n.degree === 1) continue;
    for (const s of SCALES) {
      const pcs = semitoneSet(s).map((x) => mod12(x + n.pc));
      if (setKey(pcs) === target && s.id !== scale.id) {
        out.push({ note: n, scale: s });
        break;
      }
    }
  }
  return out;
}

export function searchScales(q: string): Scale[] {
  const t = q.trim().toLowerCase();
  if (!t) return SCALES;
  return SCALES.filter(
    (s) =>
      s.name.toLowerCase().includes(t) ||
      s.family.toLowerCase().includes(t) ||
      s.aliases?.some((a) => a.includes(t)),
  );
}
