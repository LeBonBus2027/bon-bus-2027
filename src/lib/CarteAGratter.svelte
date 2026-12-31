<script lang="ts">
  import type { Snippet } from "svelte";
  import { mouvementReduit } from "./animation";
  import Bus from "./Bus.svelte";
  import Icone from "./Icone.svelte";
  import { imageSvg } from "./image";
  import type { Niveau } from "./niveaux";

  /**
   * Une carte à gratter : le bus que tu imaginais est peint par-dessus celui qu'il est vraiment pour toi.
   * On frotte au doigt ou à la souris ; quand assez de peinture est partie, c'est gagné.
   * `gratterSeule()` (bouton, clavier) frotte à ta place, d'un geste.
   */
  let { avant, onFrotte, onGratte, children }: {
    avant: Niveau;
    /** À chaque coup : où (à l'écran), à quelle vitesse (px/s), et quelle part de la peinture à retirer est partie (0 à 1). */
    onFrotte?: (x: number, y: number, vx: number, vy: number, part: number) => void;
    /** Assez gratté : reçoit ce qui reste de peinture. */
    onGratte: (reste: HTMLCanvasElement) => void;
    children: Snippet;
  } = $props();

  const COLS = 16, RANGS = 8, SEUIL = 0.45;
  let toile: HTMLCanvasElement | undefined = $state();
  let dessin: SVGSVGElement | undefined = $state();
  let commence = $state(false);
  let parti = $state(false);
  const cases = new Set<number>();
  let dernier: { x: number; y: number; t: number } | null = null;

  /** Peint la carte dès qu'elle a une taille ; la repeint si l'écran tourne avant le premier coup de doigt. */
  $effect(() => {
    if (!toile || !dessin) return;
    const c = toile, modele = dessin, d = Math.min(2, window.devicePixelRatio || 1);
    let numero = 0;
    const obs = new ResizeObserver(() => {
      const l = Math.round(c.clientWidth * d);
      if (l && l !== c.width && !cases.size) { c.width = l; c.height = Math.round(c.clientHeight * d); peindre(c, modele, d, ++numero, () => numero); }
    });
    obs.observe(c);
    return () => { obs.disconnect(); numero = 0; };
  });

  function peindre(c: HTMLCanvasElement, modele: SVGSVGElement, d: number, n: number, dernierNumero: () => number) {
    const ctx = c.getContext("2d")!;
    // La peinture : un or brossé à fines hachures, comme un ticket à gratter, et le bus imaginé.
    const or = ctx.createLinearGradient(0, 0, c.width, c.height);
    [["0", "#ffd83d"], ["0.3", "#fff0a3"], ["0.5", "#ffcd00"], ["0.75", "#ffe474"], ["1", "#f0b400"]].forEach(([k, v]) => or.addColorStop(Number(k), v!));
    ctx.fillStyle = or; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "rgb(214 158 0 / 0.35)"; ctx.lineWidth = 3 * d;
    for (let x = -c.height; x < c.width; x += 14 * d) { ctx.beginPath(); ctx.moveTo(x, c.height); ctx.lineTo(x + c.height, 0); ctx.stroke(); }
    imageSvg(modele, c.width).then(img => {
      if (n !== dernierNumero() || cases.size) return;
      const h = (c.width * img.height) / img.width;
      ctx.drawImage(img, 0, (c.height - h) / 2, c.width, h);
    }).catch(() => undefined);
  }

  function trait(p: { x: number; y: number; t: number }) {
    if (!toile?.width || parti) return;
    commence = true;
    const r = toile.getBoundingClientRect(), ctx = toile.getContext("2d")!, k = toile.width / r.width, q = dernier ?? p, rayon = r.height * 0.17;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round"; ctx.lineWidth = rayon * 2 * k;
    ctx.beginPath(); ctx.moveTo(q.x * k, q.y * k); ctx.lineTo(p.x * k + 0.1, p.y * k); ctx.stroke();
    // Cases touchées, le long du trait : de quoi savoir quelle part de la peinture est partie.
    const pas = Math.max(1, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / 8));
    for (let n = 0; n <= pas; n++) {
      const x = q.x + ((p.x - q.x) * n) / pas, y = q.y + ((p.y - q.y) * n) / pas;
      for (let i = 0; i < COLS; i++) for (let j = 0; j < RANGS; j++) {
        if (Math.hypot(((i + 0.5) * r.width) / COLS - x, ((j + 0.5) * r.height) / RANGS - y) < rayon) cases.add(j * COLS + i);
      }
    }
    const part = Math.min(1, cases.size / (COLS * RANGS) / SEUIL), dt = Math.max(8, p.t - q.t) / 1000;
    dernier = p;
    onFrotte?.(r.left + p.x, r.top + p.y, (p.x - q.x) / dt, (p.y - q.y) / dt, part);
    if (part >= 1) { parti = true; onGratte(toile); }
  }

  function frotter(e: PointerEvent) {
    if (!toile || seule || (e.pointerType === "mouse" && !e.buttons)) { if (!seule) dernier = null; return; }
    // Tous les points relevés par l'écran depuis la dernière image : le trait suit la vraie courbe du doigt.
    const r = toile.getBoundingClientRect(), points = e.getCoalescedEvents?.() ?? [];
    for (const q of points.length ? points : [e]) trait({ x: q.clientX - r.left, y: q.clientY - r.top, t: q.timeStamp });
  }

  let seule = false;
  /** Zigzag automatique, en un peu moins d'une seconde ; d'un coup si les animations sont réduites. */
  export function gratterSeule() {
    if (!toile || parti || seule) return;
    seule = true;
    dernier = null;
    const { width: l, height: h } = toile.getBoundingClientRect(), t0 = performance.now(), DUREE = mouvementReduit() ? 0 : 850;
    let fait = 0;
    const image = (t: number) => {
      if (parti || !toile?.isConnected) return;
      // Tout le zigzag est parcouru, même si des images ont sauté (téléphone occupé, autre onglet) : sinon, il ne gratterait pas assez.
      const k = DUREE ? Math.min(1, Math.max(0, (t - t0) / DUREE)) : 1, pas = Math.max(1, Math.ceil((k - fait) / 0.02));
      for (let i = 1; i <= pas && !parti; i++) {
        const a = fait + ((k - fait) * i) / pas, n = a * 5, aller = n % 2 < 1 ? n % 1 : 1 - (n % 1);
        trait({ x: l * (0.04 + 0.92 * aller), y: h * (0.12 + 0.8 * a), t: t0 + a * DUREE });
      }
      fait = k;
      if (parti) return;
      if (k < 1) requestAnimationFrame(image); else seule = false;   // il en reste un peu : au doigt de finir
    };
    requestAnimationFrame(image);
  }
</script>

<div class="a-gratter" class:parti aria-hidden="true">
  <div class="dessous">{@render children()}</div>
  <canvas bind:this={toile} onpointerdown={e => { dernier = null; frotter(e); }} onpointermove={frotter} onpointerup={() => { if (!seule) dernier = null; }} onpointerleave={() => { if (!seule) dernier = null; }}></canvas>
  {#if !commence}<span class="reflet"></span><span class="main"><Icone nom="main" taille={38} /></span>{/if}
  <svg class="modele" bind:this={dessin} viewBox="-34 -8 240 112"><Bus niveau={avant} /></svg>
</div>

<style>
  .a-gratter { position: relative; aspect-ratio: 240 / 140; border-radius: 22px; overflow: hidden; }
  .a-gratter.parti { overflow: visible; }
  .dessous { position: absolute; inset: 0; display: grid; place-items: center; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: grab; }
  canvas:active { cursor: grabbing; }
  .parti canvas { visibility: hidden; }
  .modele { position: absolute; width: 240px; height: 112px; left: -9999px; }
  /* Un reflet passe sur l'or, pour donner envie. */
  .reflet { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(105deg, transparent 42%, rgb(255 255 255 / 0.75) 50%, transparent 58%); transform: translateX(-100%); animation: reflet 1.6s ease-in-out 0.5s 3; }
  @keyframes reflet { 60%, 100% { transform: translateX(100%); } }
  .main { position: absolute; right: 18%; bottom: 8%; display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: #fff; color: #0b1f3a; pointer-events: none; animation: frotte 1.5s var(--traverse) 0.8s 3 both; }
  @keyframes frotte { 0%, 100% { transform: translateX(0); } 25%, 75% { transform: translateX(-110px); } 50% { transform: translateX(10px); } }
  @media (prefers-reduced-motion: reduce) { .main, .reflet { animation: none; } }
</style>
