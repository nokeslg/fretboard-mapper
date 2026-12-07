import { mod12, spelledName } from './notes';
import type { ScaleNote } from './scales';

export type DiatonicChord = {
  degree: number;
  roman: string;
  name: string; // "Fm", "Dbmaj7"
  tones: ScaleNote[]; // root, 3rd, 5th (, 7th)
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

type Quality = { suffix: string; minor: boolean; mark: string };

function triadQuality(third: number, fifth: number): Quality {
  const key = `${third},${fifth}`;
  const table: Record<string, Quality> = {
    '4,7': { suffix: '', minor: false, mark: '' },
    '3,7': { suffix: 'm', minor: true, mark: '' },
    '3,6': { suffix: 'dim', minor: true, mark: '°' },
    '4,8': { suffix: 'aug', minor: false, mark: '+' },
    '4,6': { suffix: '(♭5)', minor: false, mark: '♭5' },
    '3,8': { suffix: 'm(♯5)', minor: true, mark: '♯5' },
    '2,7': { suffix: 'sus2', minor: false, mark: 'sus2' },
    '5,7': { suffix: 'sus4', minor: false, mark: 'sus4' },
    '2,6': { suffix: 'sus2(♭5)', minor: true, mark: 'sus2♭5' },
    '5,8': { suffix: 'sus4(♯5)', minor: false, mark: 'sus4♯5' },
  };
  return table[key] ?? { suffix: `(${third},${fifth})`, minor: false, mark: '?' };
}

function seventhSuffix(triad: string, seventh: number): string {
  const table: Record<string, string> = {
    ',11': 'maj7',
    ',10': '7',
    'm,10': 'm7',
    'm,11': 'm(maj7)',
    'dim,10': 'm7♭5',
    'dim,9': 'dim7',
    'dim,11': 'dim(maj7)',
    'aug,11': 'maj7♯5',
    'aug,10': '7♯5',
    '(♭5),10': '7♭5',
    '(♭5),11': 'maj7♭5',
    'sus4,10': '7sus4',
    'sus2,10': '7sus2',
    'sus4,11': 'maj7sus4',
    'sus2,11': 'maj7sus2',
  };
  const name = table[`${triad},${seventh}`];
  if (name) return name;
  const sev = seventh === 9 ? '𝄫7' : seventh === 10 ? '7' : seventh === 11 ? 'maj7' : `(${seventh})`;
  return `${triad}${triad ? ' ' : ''}${sev}`;
}

/** Stack every other scale note on each degree. Only meaningful for 7-note scales. */
export function diatonicChords(notes: ScaleNote[], withSevenths: boolean): DiatonicChord[] {
  if (notes.length !== 7) return [];
  return notes.map((root, i) => {
    const pick = (k: number) => notes[(i + k) % 7];
    const tones = withSevenths ? [root, pick(2), pick(4), pick(6)] : [root, pick(2), pick(4)];
    const third = mod12(pick(2).pc - root.pc);
    const fifth = mod12(pick(4).pc - root.pc);
    const q = triadQuality(third, fifth);
    let suffix = q.suffix;
    if (withSevenths) suffix = seventhSuffix(q.suffix, mod12(pick(6).pc - root.pc));
    const acc = root.interval.label.replace(/\d+/, '').replace(/b/g, '♭').replace(/#/g, '♯');
    let numeral = ROMAN[root.interval.number - 1] ?? '?';
    if (q.minor) numeral = numeral.toLowerCase();
    let mark = q.mark;
    if (withSevenths) {
      if (suffix === 'm7♭5') mark = 'ø7';
      else if (suffix === 'dim7') mark = '°7';
      else if (suffix.includes('maj7')) mark = `${q.mark}maj7`;
      else mark = `${q.mark}7`;
    }
    return {
      degree: i + 1,
      roman: `${acc}${numeral}${mark}`,
      name: spelledName(root.spelled) + suffix,
      tones,
    };
  });
}
