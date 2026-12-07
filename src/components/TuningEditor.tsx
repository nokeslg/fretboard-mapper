import { useState } from 'react';
import { octaveOf, pcName, pretty } from '../theory/notes';
import { parseTuning, isDropped } from '../theory/tunings';

const IV = ['P1', 'm2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'];

type Props = {
  strings: number[];
  name: string;
  flats: boolean;
  saved: { name: string; strings: number[] }[];
  onChange: (s: number[]) => void;
  onSave: (name: string) => void;
  onDeleteSaved: (i: number) => void;
  onLoadSaved: (s: number[]) => void;
  onAddString: () => void;
  onRemoveString: () => void;
  onDrop: () => void;
  onTranspose: (n: number) => void;
  onPlay: (midi: number[]) => void;
};

export function TuningEditor(p: Props) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const n = p.strings.length;
  const name = (m: number) => pretty(pcName(m, p.flats)) + octaveOf(m);

  const apply = () => {
    const parsed = parseTuning(text);
    if (!parsed) {
      setErr('Couldn’t read that. Use note names low → high, like Ab Eb Ab Db Gb Bb Eb.');
      return;
    }
    setErr('');
    p.onChange(parsed);
  };

  const set = (i: number, d: number) => {
    const next = [...p.strings];
    next[i] += d;
    p.onChange(next);
  };

  return (
    <section className="panel">
      <header className="panel-h">
        <h2>Tuning</h2>
        <span className="tag">{p.name}</span>
        <button className="ghost" onClick={() => p.onPlay(p.strings)} title="Strum the open strings">
          ▶ Strum
        </button>
      </header>
      <ol className="strings">
        {[...p.strings].map((_, k) => {
          const i = n - 1 - k; // show high string first, like the neck
          const below = i > 0 ? p.strings[i] - p.strings[i - 1] : null;
          return (
            <li key={i}>
              <span className="snum">{n - i}</span>
              <button className="step" onClick={() => set(i, -1)} aria-label="Tune down">−</button>
              <button className="sname" onClick={() => p.onPlay([p.strings[i]])}>{name(p.strings[i])}</button>
              <button className="step" onClick={() => set(i, 1)} aria-label="Tune up">+</button>
              <span className="iv">{below !== null ? (below >= 0 && below <= 12 ? `${IV[below]} above` : `${below} st`) : 'lowest'}</span>
            </li>
          );
        })}
      </ol>
      <div className="row wrap">
        <button onClick={p.onDrop}>{isDropped(p.strings) ? 'Undrop' : 'Drop low string'}</button>
        <button onClick={() => p.onTranspose(-1)}>All −½</button>
        <button onClick={() => p.onTranspose(1)}>All +½</button>
        <button onClick={p.onAddString} disabled={n >= 9}>+ low string</button>
        <button onClick={p.onRemoveString} disabled={n <= 4}>− low string</button>
      </div>
      <div className="row">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && apply()}
          placeholder="Type a tuning, low → high: Ab Eb Ab Db Gb Bb Eb"
        />
        <button onClick={apply}>Apply</button>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="row">
        <button
          onClick={() => {
            const nm = window.prompt('Name this tuning', p.name === 'Custom' ? '' : p.name);
            if (nm) p.onSave(nm);
          }}
        >
          Save tuning
        </button>
      </div>
      {p.saved.length > 0 && (
        <ul className="saved">
          {p.saved.map((s, i) => (
            <li key={i}>
              <button className="link" onClick={() => p.onLoadSaved(s.strings)}>
                {s.name} <small>{s.strings.length}-string · {s.strings.map((m) => pretty(pcName(m, p.flats))).join(' ')}</small>
              </button>
              <button className="x" onClick={() => p.onDeleteSaved(i)} aria-label="Delete">×</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
