import { useMemo } from 'react';
import type { Cell } from '../theory/fretboard';
import { fretPositions } from '../theory/fretboard';
import { pcName, pretty, spelledName, octaveOf } from '../theory/notes';

export type LabelMode = 'notes' | 'intervals' | 'degrees' | 'none';
export type ColorMode = 'degrees' | 'root';

type Props = {
  grid: Cell[][];
  frets: number;
  labels: LabelMode;
  colors: ColorMode;
  flats: boolean;
  showOutside: boolean;
  leftHanded: boolean;
  focusPcs: number[] | null; // tones of the focused chord, root first
  selectedMidi: number | null;
  onNote: (cell: Cell) => void;
};

const W = 1500;
const NUT_X = 78;
const END_X = W - 18;
const TOP = 40;
const GAP = 36;
const R = 14;

export const DEGREE_COLORS = ['#d7ff3d', '#69d2ff', '#ff7ab8', '#a08cff', '#ffb347', '#4fe3ad', '#ff6a55', '#e6e6e6', '#bfa6ff', '#ffd86b', '#7fffd4', '#ff9ecf'];

const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21, 27];
const DOUBLE = [12, 24];

export function Neck(p: Props) {
  const n = p.grid.length;
  const height = TOP + GAP * (n - 1) + 54;
  const xs = useMemo(() => fretPositions(p.frets, 0.55).map((t) => NUT_X + t * (END_X - NUT_X)), [p.frets]);
  const X = (x: number) => (p.leftHanded ? W - x : x);
  const Y = (s: number) => TOP + GAP * (n - 1 - s); // low string at the bottom
  const noteX = (f: number) => (f === 0 ? NUT_X - 40 : (xs[f - 1] + xs[f]) / 2);
  const boardTop = TOP - GAP / 2 + 4;
  const boardBottom = Y(0) + GAP / 2 - 4;
  const midY = (boardTop + boardBottom) / 2;

  const focusSet = p.focusPcs ? new Set(p.focusPcs) : null;

  return (
    <svg className="neck" viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Fretboard">
      {/* board */}
      <rect x={Math.min(X(NUT_X), X(END_X))} y={boardTop} width={END_X - NUT_X} height={boardBottom - boardTop} className="board" />
      {/* inlays */}
      {INLAYS.filter((f) => f <= p.frets).map((f) => (
        <circle key={`i${f}`} cx={X(noteX(f))} cy={midY} r={6} className="inlay" />
      ))}
      {DOUBLE.filter((f) => f <= p.frets).map((f) => (
        <g key={`d${f}`}>
          <circle cx={X(noteX(f))} cy={boardTop + (boardBottom - boardTop) * 0.27} r={6} className="inlay" />
          <circle cx={X(noteX(f))} cy={boardTop + (boardBottom - boardTop) * 0.73} r={6} className="inlay" />
        </g>
      ))}
      {/* frets */}
      {xs.map((x, f) => (
        <line key={`f${f}`} x1={X(x)} x2={X(x)} y1={boardTop} y2={boardBottom} className={f === 0 ? 'nut' : 'fret'} />
      ))}
      {/* fret numbers */}
      {xs.map((_, f) => (
        <text key={`n${f}`} x={X(noteX(f))} y={height - 14} className={`fretnum ${INLAYS.includes(f) || DOUBLE.includes(f) ? 'marked' : ''}`}>
          {f}
        </text>
      ))}
      {/* strings: thicker as they go lower */}
      {p.grid.map((_, s) => (
        <line key={`s${s}`} x1={X(NUT_X)} x2={X(END_X)} y1={Y(s)} y2={Y(s)} className="string" strokeWidth={0.8 + (1 - s / Math.max(1, n - 1)) * 2.4} />
      ))}
      {/* notes */}
      {p.grid.map((row) =>
        row.map((c) => {
          const cx = X(noteX(c.fret));
          const cy = Y(c.string);
          const sn = c.scaleNote;
          const selected = p.selectedMidi === c.midi;
          const title = `${pretty(sn ? spelledName(sn.spelled) : pcName(c.pc, p.flats))}${octaveOf(c.midi)}${sn ? ` · ${pretty(sn.interval.label)}` : ''} · string ${n - c.string}, fret ${c.fret}`;
          if (!sn) {
            if (!p.showOutside && !selected) {
              return (
                <rect key={`${c.string}-${c.fret}`} x={cx - 16} y={cy - 14} width={32} height={28} className="hit" onClick={() => p.onNote(c)}>
                  <title>{title}</title>
                </rect>
              );
            }
            return (
              <g key={`${c.string}-${c.fret}`} className="note outside" onClick={() => p.onNote(c)}>
                <title>{title}</title>
                <circle cx={cx} cy={cy} r={R - 3} className={selected ? 'sel' : ''} />
                {p.labels === 'notes' && (
                  <text x={cx} y={cy}>
                    {pretty(pcName(c.pc, p.flats))}
                  </text>
                )}
              </g>
            );
          }
          const isRoot = sn.degree === 1;
          const inFocus = !focusSet || focusSet.has(c.pc);
          const isChordRoot = focusSet && p.focusPcs![0] === c.pc;
          let fill: string;
          if (p.colors === 'degrees') fill = DEGREE_COLORS[(sn.degree - 1) % DEGREE_COLORS.length];
          else fill = isRoot ? DEGREE_COLORS[0] : '#e9e6df';
          const label =
            p.labels === 'notes'
              ? pretty(spelledName(sn.spelled))
              : p.labels === 'intervals'
                ? pretty(sn.interval.label)
                : p.labels === 'degrees'
                  ? String(sn.degree)
                  : '';
          return (
            <g
              key={`${c.string}-${c.fret}`}
              className={`note in ${inFocus ? '' : 'dim'} ${isRoot ? 'root' : ''}`}
              onClick={() => p.onNote(c)}
            >
              <title>{title}</title>
              {isChordRoot && <circle cx={cx} cy={cy} r={R + 4} className="chordroot" />}
              <circle cx={cx} cy={cy} r={R} fill={fill} className={selected ? 'sel' : ''} />
              {label && (
                <text x={cx} y={cy} className="lbl">
                  {label}
                </text>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
