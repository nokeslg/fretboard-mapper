import { useEffect, useMemo, useState } from 'react';
import { Neck, type ColorMode, type LabelMode } from './components/Neck';
import { TuningEditor } from './components/TuningEditor';
import { ChordPanel, ScalePanel } from './components/Panels';
import { parseNote, pretty, ROOTS, mod12 } from './theory/notes';
import { SCALES, SCALE_BY_ID, spellScale, searchScales } from './theory/scales';
import { PRESETS, nameTuning, addLowString, toggleDrop, transpose } from './theory/tunings';
import { buildGrid, type Cell } from './theory/fretboard';
import { diatonicChords } from './theory/chords';
import { playNotes } from './audio';

type Spelling = 'auto' | 'flats' | 'sharps';
type Saved = { name: string; strings: number[] };

const LS_KEY = 'fretboard-mapper:saved';

function readUrl() {
  let q: URLSearchParams;
  try {
    q = new URLSearchParams(window.location.search);
  } catch {
    q = new URLSearchParams();
  }
  const t = q.get('t')?.split('.').map(Number).filter((n) => Number.isFinite(n));
  return {
    strings: t && t.length >= 4 && t.length <= 9 ? t : PRESETS[7][3].strings, // default: 7-string Drop Ab
    root: q.get('r') && ROOTS.includes(q.get('r')!) ? q.get('r')! : 'F',
    scaleId: q.get('s') && SCALE_BY_ID[q.get('s')!] ? q.get('s')! : 'aeolian',
    labels: (q.get('l') as LabelMode) || 'notes',
    colors: (q.get('c') as ColorMode) || 'degrees',
    spelling: (q.get('sp') as Spelling) || 'auto',
    frets: Math.min(27, Math.max(12, Number(q.get('f')) || 24)),
    lefty: q.get('lh') === '1',
    outside: q.get('o') === '1',
    sevenths: q.get('7') === '1',
  };
}

export default function App() {
  const init = useMemo(readUrl, []);
  const [strings, setStringsRaw] = useState<number[]>(init.strings);
  const [stash, setStash] = useState<{ from: number[]; to: number[] }[]>([]); // 6/7/8 toggle steps, for exact undo
  const [rootName, setRootName] = useState(init.root);
  const [scaleId, setScaleId] = useState(init.scaleId);
  const [labels, setLabels] = useState<LabelMode>(init.labels);
  const [colors, setColors] = useState<ColorMode>(init.colors);
  const [spelling, setSpelling] = useState<Spelling>(init.spelling);
  const [frets, setFrets] = useState(init.frets);
  const [lefty, setLefty] = useState(init.lefty);
  const [outside, setOutside] = useState(init.outside);
  const [sevenths, setSevenths] = useState(init.sevenths);
  const [focus, setFocus] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<Saved[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  // Any direct tuning change forgets strings stashed by the 6/7/8 toggle.
  const setStrings = (s: number[]) => {
    setStringsRaw(s);
    setStash([]);
  };

  const root = parseNote(rootName)!.note;
  const scale = SCALE_BY_ID[scaleId];
  const notes = useMemo(() => spellScale(root, scale), [rootName, scaleId]); // eslint-disable-line react-hooks/exhaustive-deps
  const flats =
    spelling === 'flats' ||
    (spelling === 'auto' &&
      (rootName.includes('b') || (!rootName.includes('#') && !notes.some((n) => n.spelled.acc > 0))));
  const grid = useMemo(() => buildGrid(strings, frets, notes), [strings, frets, notes]);
  const chords = useMemo(() => diatonicChords(notes, sevenths), [notes, sevenths]);
  const focusChord = focus ? chords.find((c) => c.degree === focus) : undefined;
  const tuningName = nameTuning(strings);
  const count = strings.length;
  const presetId = PRESETS[count as 6 | 7 | 8]?.find((p) => p.strings.join() === strings.join())?.id ?? 'custom';

  useEffect(() => setFocus(null), [rootName, scaleId]);

  // Keep the URL in sync so any view can be bookmarked or shared.
  useEffect(() => {
    const q = new URLSearchParams({
      t: strings.join('.'),
      r: rootName,
      s: scaleId,
      l: labels,
      c: colors,
      sp: spelling,
      f: String(frets),
    });
    if (lefty) q.set('lh', '1');
    if (outside) q.set('o', '1');
    if (sevenths) q.set('7', '1');
    try {
      window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
    } catch {
      /* sandboxed frames may block this */
    }
  }, [strings, rootName, scaleId, labels, colors, spelling, frets, lefty, outside, sevenths]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(saved));
    } catch {
      /* storage unavailable */
    }
  }, [saved]);

  // Each 6/7/8 step is remembered, so stepping back undoes it exactly
  // (Drop Ab 7 → Drop Eb 8 → back to Drop Ab, not Bb Standard).
  const setCount = (target: number) => {
    let s = [...strings];
    let st = [...stash];
    const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);
    while (s.length !== target) {
      const want = s.length + (s.length < target ? 1 : -1);
      const top = st[st.length - 1];
      if (top && same(top.to, s) && top.from.length === want) {
        s = top.from;
        st = st.slice(0, -1);
      } else {
        const next = want > s.length ? addLowString(s) : s.slice(1);
        st = [...st, { from: s, to: next }];
        s = next;
      }
    }
    setStringsRaw(s);
    setStash(st);
  };

  const onNote = (c: Cell) => {
    setSelected((prev) => (prev === c.midi ? null : c.midi));
    playNotes([c.midi]);
  };

  const playScale = () => {
    const base = 48 + notes[0].pc;
    const midis = notes.map((n) => base + mod12(n.pc - notes[0].pc));
    playNotes([...midis, base + 12], 220);
  };

  const pickChord = (d: number | null) => {
    setFocus(d);
    const c = chords.find((x) => x.degree === d);
    if (c) {
      const base = 40 + mod12(c.tones[0].pc - 4);
      playNotes(c.tones.map((t) => base + mod12(t.pc - c.tones[0].pc)), 35);
    }
  };

  const list = searchScales(query);
  const families = [...new Set(list.map((s) => s.family))];
  const scaleIndex = SCALES.findIndex((s) => s.id === scaleId);

  return (
    <div className="app">
      <header className="top">
        <h1>
          Fretboard<span>/</span>Mapper
        </h1>
        <div className="group">
          <label>Strings</label>
          <div className="seg">
            {[6, 7, 8].map((n) => (
              <button key={n} className={count === n ? 'on' : ''} onClick={() => setCount(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="group">
          <label>Tuning</label>
          <select
            value={presetId}
            onChange={(e) => {
              const p = PRESETS[count as 6 | 7 | 8]?.find((x) => x.id === e.target.value);
              if (p) setStrings(p.strings);
            }}
          >
            {presetId === 'custom' && <option value="custom">{tuningName} (custom)</option>}
            {(PRESETS[count as 6 | 7 | 8] ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="group">
          <label>Key</label>
          <span className="keyname">
            {pretty(rootName)} {scale.name}
          </span>
        </div>
      </header>

      <div className="bar">
        <div className="group">
          <label>Root</label>
          <div className="seg roots">
            {ROOTS.map((r) => (
              <button key={r} className={rootName === r ? 'on' : ''} onClick={() => setRootName(r)}>
                {pretty(r)}
              </button>
            ))}
          </div>
        </div>
        <div className="group grow">
          <label>Scale</label>
          <div className="row">
            <button className="arrow" onClick={() => setScaleId(SCALES[(scaleIndex - 1 + SCALES.length) % SCALES.length].id)} aria-label="Previous scale">
              ‹
            </button>
            <select value={scaleId} onChange={(e) => setScaleId(e.target.value)}>
              {families.map((f) => (
                <optgroup key={f} label={f}>
                  {list
                    .filter((s) => s.family === f)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </optgroup>
              ))}
              {!list.find((s) => s.id === scaleId) && <option value={scaleId}>{scale.name}</option>}
            </select>
            <button className="arrow" onClick={() => setScaleId(SCALES[(scaleIndex + 1) % SCALES.length].id)} aria-label="Next scale">
              ›
            </button>
            <div className="search-wrap">
              <input
                className="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && list.length) {
                    setScaleId(list[0].id);
                    setQuery('');
                  } else if (e.key === 'Escape') setQuery('');
                }}
                placeholder="Search scales…"
              />
              {query.trim() && (
                <div className="search-results">
                  {list.length === 0 && <span className="none">No scale matches “{query}”</span>}
                  {list.slice(0, 10).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setScaleId(s.id);
                        setQuery('');
                      }}
                    >
                      {s.name}
                      <small>{s.family}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bar display">
        <div className="group">
          <label>Labels</label>
          <div className="seg">
            {(['notes', 'intervals', 'degrees', 'none'] as LabelMode[]).map((m) => (
              <button key={m} className={labels === m ? 'on' : ''} onClick={() => setLabels(m)}>
                {m === 'none' ? 'blank' : m}
              </button>
            ))}
          </div>
        </div>
        <div className="group">
          <label>Color</label>
          <div className="seg">
            <button className={colors === 'degrees' ? 'on' : ''} onClick={() => setColors('degrees')}>by degree</button>
            <button className={colors === 'root' ? 'on' : ''} onClick={() => setColors('root')}>root only</button>
          </div>
        </div>
        <div className="group">
          <label>Spelling</label>
          <div className="seg">
            {(['auto', 'flats', 'sharps'] as Spelling[]).map((m) => (
              <button key={m} className={spelling === m ? 'on' : ''} onClick={() => setSpelling(m)}>
                {m === 'flats' ? '♭' : m === 'sharps' ? '♯' : 'auto'}
              </button>
            ))}
          </div>
        </div>
        <div className="group">
          <label>Frets {frets}</label>
          <input type="range" min={12} max={27} value={frets} onChange={(e) => setFrets(Number(e.target.value))} />
        </div>
        <label className="check">
          <input type="checkbox" checked={outside} onChange={(e) => setOutside(e.target.checked)} /> Show other notes
        </label>
        <label className="check">
          <input type="checkbox" checked={lefty} onChange={(e) => setLefty(e.target.checked)} /> Left-handed
        </label>
      </div>

      <main className="neck-wrap" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
        <Neck
          grid={grid}
          frets={frets}
          labels={labels}
          colors={colors}
          flats={flats}
          showOutside={outside}
          leftHanded={lefty}
          focusPcs={focusChord ? focusChord.tones.map((t) => t.pc) : null}
          selectedMidi={selected}
          onNote={onNote}
        />
        {focusChord && (
          <div className="focusbar">
            Showing <b>{pretty(focusChord.name)}</b> ({focusChord.roman}) inside the scale.{' '}
            <button className="link" onClick={() => setFocus(null)}>Clear</button>
          </div>
        )}
      </main>

      <div className="panels">
        <TuningEditor
          strings={strings}
          name={tuningName}
          flats={flats}
          saved={saved}
          onChange={setStrings}
          onSave={(name) => setSaved([...saved, { name, strings }])}
          onDeleteSaved={(i) => setSaved(saved.filter((_, k) => k !== i))}
          onLoadSaved={setStrings}
          onAddString={() => setStrings(addLowString(strings))}
          onRemoveString={() => setStrings(strings.slice(1))}
          onDrop={() => setStrings(toggleDrop(strings))}
          onTranspose={(n) => setStrings(transpose(strings, n))}
          onPlay={(m) => playNotes(m, m.length > 1 ? 45 : 0)}
        />
        <ScalePanel
          root={root}
          scale={scale}
          notes={notes}
          onPlay={playScale}
          onPick={(r, s) => {
            if (parseNote(r)) setRootName(r);
            setScaleId(s);
          }}
        />
        <ChordPanel chords={chords} sevenths={sevenths} focus={focus} onSevenths={setSevenths} onFocus={pickChord} />
      </div>
      <footer className="foot">Click any note to hear it and see every place that exact pitch lives. The link updates as you go, so you can bookmark a setup.</footer>
    </div>
  );
}
