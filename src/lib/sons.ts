/** Bruitages fabriqués par le navigateur (aucun fichier à télécharger). Coupés tant que la personne ne les a pas activés. */
let ctx: AudioContext | null = null;
let actif = false;

export function activerSon(oui: boolean) {
  actif = oui;
  // Fermé plutôt que suspendu : sinon, la fin d'un bruit coupé reviendrait en remettant le son.
  if (oui) { ctx ??= new AudioContext(); ctx.resume().catch(() => undefined); } else { ctx?.close().catch(() => undefined); ctx = null; }
}

function note(type: OscillatorType, de: number, a: number, debut: number, duree: number, volume: number) {
  if (!actif || !ctx) return;
  const t = ctx.currentTime + debut, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(a, t + duree);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + duree + 0.02);
}

function souffle(filtre: BiquadFilterType, de: number, a: number, duree: number, volume: number) {
  if (!actif || !ctx) return;
  const t = ctx.currentTime, n = Math.ceil(ctx.sampleRate * duree), tampon = ctx.createBuffer(1, n, ctx.sampleRate), d = tampon.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = tampon; f.type = filtre; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + duree);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(f).connect(g).connect(ctx.destination); s.start(t);
}

export const sons = {
  gratter: () => souffle("bandpass", 3600, 2400, 0.07, 0.18),
  eclater: () => souffle("highpass", 900, 4000, 0.25, 0.22),
  /** Encore beau : deux notes claires. */
  fier: () => { note("triangle", 784, 784, 0.1, 0.18, 0.12); note("triangle", 1047, 1047, 0.2, 0.3, 0.12); },
  /** Un battement de cœur, de plus en plus aigu (k de 0 à 1). */
  battre: (k: number) => { note("sine", 90 + 60 * k, 45 + 30 * k, 0, 0.16, 0.45); note("triangle", 260 + 420 * k, 260 + 420 * k, 0.01, 0.1, 0.07); },
  jackpot: () => { souffle("lowpass", 5000, 200, 0.5, 0.35); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => note("triangle", f, f, i * 0.07, 0.9 - i * 0.06, 0.16)); note("sine", 130, 65, 0, 0.6, 0.3); },
  boue: () => { souffle("lowpass", 700, 90, 0.9, 0.5); [392, 349, 311, 233].forEach((f, i) => note("sawtooth", f, f * (i === 3 ? 0.7 : 0.97), 0.25 + i * 0.22, i === 3 ? 0.8 : 0.22, 0.07)); },
  tousser: () => { souffle("lowpass", 500, 120, 0.35, 0.4); note("sawtooth", 260, 150, 0.1, 0.45, 0.07); },
};

/** Petite vibration, sur les téléphones qui le permettent. */
export const vibrer = (motif: number | number[]) => { try { navigator.vibrate?.(motif); } catch { /* sans importance */ } };
