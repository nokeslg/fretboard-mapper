import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { Neck } from './components/Neck';
import { ChordPanel, ScalePanel } from './components/Panels';
import { TuningEditor } from './components/TuningEditor';
import { buildGrid } from './theory/fretboard';
import { parseNote } from './theory/notes';
import { SCALE_BY_ID, spellScale } from './theory/scales';
import { diatonicChords } from './theory/chords';

describe('render', () => {
  const root = parseNote('F')!.note;
  const notes = spellScale(root, SCALE_BY_ID['aeolian']);
  const strings = [32, 39, 44, 49, 54, 58, 63];
  it('draws a 7-string neck with F minor spelled in flats', () => {
    const html = renderToString(
      <Neck grid={buildGrid(strings, 24, notes)} frets={24} labels="notes" colors="degrees" flats showOutside={false} leftHanded={false} focusPcs={null} selectedMidi={null} onNote={() => {}} />,
    );
    expect(html).toContain('A♭');
    expect(html).not.toContain('G♯');
    expect((html.match(/class="string"/g) || []).length).toBe(7);
  });
  it('draws the panels', () => {
    const html =
      renderToString(<ScalePanel root={root} scale={SCALE_BY_ID['aeolian']} notes={notes} onPick={() => {}} onPlay={() => {}} />) +
      renderToString(<ChordPanel chords={diatonicChords(notes, false)} sevenths={false} focus={null} onSevenths={() => {}} onFocus={() => {}} />) +
      renderToString(
        <TuningEditor strings={strings} name="Drop Ab" flats saved={[]} onChange={() => {}} onSave={() => {}} onDeleteSaved={() => {}} onLoadSaved={() => {}} onAddString={() => {}} onRemoveString={() => {}} onDrop={() => {}} onTranspose={() => {}} onPlay={() => {}} />,
      );
    expect(html).toContain('Ionian');
    expect(html).toContain('♭VI');
    expect(html).toContain('A♭1');
  });
});
