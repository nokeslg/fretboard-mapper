import { pretty, spelledName, type SpelledNote } from '../theory/notes';
import { type Scale, type ScaleNote, stepPattern, modesOf } from '../theory/scales';
import type { DiatonicChord } from '../theory/chords';
import { DEGREE_COLORS } from './Neck';

export function ScalePanel(p: {
  root: SpelledNote;
  scale: Scale;
  notes: ScaleNote[];
  onPick: (root: string, scaleId: string) => void;
  onPlay: () => void;
}) {
  const modes = modesOf(p.root, p.scale);
  return (
    <section className="panel">
      <header className="panel-h">
        <h2>Scale</h2>
        <span className="tag">{p.scale.family}</span>
        <button className="ghost" onClick={p.onPlay}>▶ Play</button>
      </header>
      <div className="chips">
        {p.notes.map((n) => (
          <div key={n.degree} className="chip">
            <span className="dot" style={{ background: DEGREE_COLORS[(n.degree - 1) % DEGREE_COLORS.length] }} />
            <b>{pretty(spelledName(n.spelled))}</b>
            <small>{pretty(n.interval.label)}</small>
          </div>
        ))}
      </div>
      <p className="meta">
        Steps: <code>{stepPattern(p.scale)}</code>
      </p>
      {p.scale.aliases && <p className="meta">Also called: {p.scale.aliases.join(', ')}</p>}
      {modes.length > 0 && (
        <>
          <h3>Same notes, other roots</h3>
          <div className="row wrap">
            {modes.map((m) => (
              <button key={m.scale.id + m.note.degree} className="small" onClick={() => p.onPick(spelledName(m.note.spelled), m.scale.id)}>
                {pretty(spelledName(m.note.spelled))} {m.scale.name}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function ChordPanel(p: {
  chords: DiatonicChord[];
  sevenths: boolean;
  focus: number | null;
  onSevenths: (v: boolean) => void;
  onFocus: (degree: number | null) => void;
}) {
  return (
    <section className="panel">
      <header className="panel-h">
        <h2>Chords in this scale</h2>
        <div className="seg">
          <button className={!p.sevenths ? 'on' : ''} onClick={() => p.onSevenths(false)}>Triads</button>
          <button className={p.sevenths ? 'on' : ''} onClick={() => p.onSevenths(true)}>7ths</button>
        </div>
      </header>
      {p.chords.length === 0 ? (
        <p className="meta">Chord lists work for 7-note scales. Pick one to see its chords.</p>
      ) : (
        <>
          <div className="chords">
            {p.chords.map((c) => (
              <button
                key={c.degree}
                className={`chord ${p.focus === c.degree ? 'on' : ''}`}
                onClick={() => p.onFocus(p.focus === c.degree ? null : c.degree)}
              >
                <span className="roman">{c.roman}</span>
                <b>{pretty(c.name)}</b>
                <small>{c.tones.map((t) => pretty(spelledName(t.spelled))).join(' ')}</small>
              </button>
            ))}
          </div>
          <p className="meta">Click a chord to light up its notes on the neck and hear it. Click again to clear.</p>
        </>
      )}
    </section>
  );
}
