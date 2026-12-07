// Tiny plucked-string synth (Karplus-Strong), rendered into buffers and cached per pitch.
let ctx: AudioContext | null = null;
const cache = new Map<number, AudioBuffer>();

function getCtx() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function render(midi: number): AudioBuffer {
  const c = getCtx();
  const hit = cache.get(midi);
  if (hit) return hit;
  const sr = c.sampleRate;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  const len = Math.floor(sr * 2.2);
  const buf = c.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const period = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  // Low notes decay slower; keep them from ringing forever.
  const damp = 0.996 - Math.min(0.006, freq / 120000);
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % period;
    const v = damp * 0.5 * (ring[idx] + ring[next]);
    out[i] = ring[idx];
    ring[idx] = v;
    idx = next;
  }
  cache.set(midi, buf);
  return buf;
}

export function playNotes(midis: number[], strumMs = 0) {
  const c = getCtx();
  const t0 = c.currentTime + 0.01;
  midis.forEach((m, i) => {
    const src = c.createBufferSource();
    src.buffer = render(m);
    const g = c.createGain();
    g.gain.value = 0.35 / Math.sqrt(midis.length);
    src.connect(g).connect(c.destination);
    src.start(t0 + (i * strumMs) / 1000);
  });
}
