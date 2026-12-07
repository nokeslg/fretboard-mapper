import { describe, expect, it } from 'vitest';
import { parseNote, spelledName } from './notes';
import { SCALE_BY_ID, spellScale, modesOf } from './scales';
import { nameTuning, parseTuning, addLowString, toggleDrop, PRESETS } from './tunings';
import { diatonicChords } from './chords';

const root = (n: string) => parseNote(n)!.note;
const names = (r: string, id: string) => spellScale(root(r), SCALE_BY_ID[id]).map((n) => spelledName(n.spelled)).join(' ');

describe('spelling', () => {
  it('spells flat keys with flats', () => {
    expect(names('F', 'aeolian')).toBe('F G Ab Bb C Db Eb');
    expect(names('Ab', 'ionian')).toBe('Ab Bb C Db Eb F G');
  });
  it('spells exotic scales', () => {
    expect(names('E', 'phrygian-dominant')).toBe('E F G# A B C D');
    expect(names('C', 'hungarian-minor')).toBe('C D Eb F# G Ab B');
    expect(names('A', 'minor-pentatonic')).toBe('A C D E G');
  });
  it('finds modes', () => {
    const m = modesOf(root('F'), SCALE_BY_ID['aeolian']).map((x) => `${spelledName(x.note.spelled)} ${x.scale.id}`);
    expect(m).toContain('Ab ionian');
    expect(m).toContain('Bb dorian');
  });
});

describe('tunings', () => {
  it('names presets and generated tunings', () => {
    expect(nameTuning([32, 39, 44, 49, 54, 58, 63])).toBe('Drop Ab');
    expect(nameTuning([31, 36, 41, 46, 51, 55, 60])).toBe('G Standard');
    expect(nameTuning([29, 36, 41, 46, 51, 55, 60])).toBe('Drop F');
    expect(nameTuning([37, 44, 49, 54, 58, 63])).toBe('Drop C#');
  });
  it('parses typed tunings', () => {
    expect(parseTuning('Ab Eb Ab Db Gb Bb Eb')).toEqual([32, 39, 44, 49, 54, 58, 63]);
    expect(parseTuning('E A D G B E')).toEqual([40, 45, 50, 55, 59, 64]);
    expect(parseTuning('F# B E A D G B E')).toEqual([30, 35, 40, 45, 50, 55, 59, 64]);
  });
  it('adds a string the way a 7-string would have it', () => {
    expect(addLowString(PRESETS[6][0].strings)).toEqual(PRESETS[7][0].strings);
    expect(addLowString([37, 44, 49, 54, 58, 63])).toEqual([32, 39, 44, 49, 54, 58, 63]);
    expect(toggleDrop([35, 40, 45, 50, 55, 59, 64])).toEqual([33, 40, 45, 50, 55, 59, 64]);
  });
});

describe('chords', () => {
  it('harmonizes F minor', () => {
    const c = diatonicChords(spellScale(root('F'), SCALE_BY_ID['aeolian']), false);
    expect(c.map((x) => x.name)).toEqual(['Fm', 'Gdim', 'Ab', 'Bbm', 'Cm', 'Db', 'Eb']);
    expect(c.map((x) => x.roman)).toEqual(['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII']);
  });
  it('harmonizes sevenths', () => {
    const c = diatonicChords(spellScale(root('C'), SCALE_BY_ID['ionian']), true);
    expect(c.map((x) => x.name)).toEqual(['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5']);
  });
});
