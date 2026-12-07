import { mod12 } from './notes';
import type { ScaleNote } from './scales';

export type Cell = {
  string: number; // 0 = lowest string
  fret: number;
  midi: number;
  pc: number;
  scaleNote?: ScaleNote;
};

export function buildGrid(strings: number[], frets: number, scale: ScaleNote[]): Cell[][] {
  const byPc = new Map(scale.map((n) => [n.pc, n]));
  return strings.map((open, s) =>
    Array.from({ length: frets + 1 }, (_, f) => {
      const midi = open + f;
      const pc = mod12(midi);
      return { string: s, fret: f, midi, pc, scaleNote: byPc.get(pc) };
    }),
  );
}

/** Fret x-positions from 0 (nut) to 1 (last fret): a blend of real guitar spacing and even spacing. */
export function fretPositions(frets: number, realism: number): number[] {
  const real = (f: number) => 1 - Math.pow(2, -f / 12);
  const maxReal = real(frets);
  return Array.from({ length: frets + 1 }, (_, f) => realism * (real(f) / maxReal) + (1 - realism) * (f / frets));
}
