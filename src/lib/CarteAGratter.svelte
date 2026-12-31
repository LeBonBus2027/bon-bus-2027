<script lang="ts">
  import Bus from "./Bus.svelte";
  import BusAnime from "./BusAnime.svelte";
  import Icone from "./Icone.svelte";
  import { imageSvg } from "./image";
  import type { Niveau } from "./niveaux";
  import { effet, type Peinture } from "./revelation";

  /**
   * Une carte à gratter : le bus que tu imaginais est peint par-dessus celui qu'il est vraiment pour toi.
   * On frotte au doigt ou à la souris ; quand assez de peinture est partie, le reste s'efface tout seul.
   * Un plus pour qui peut frotter : le bouton « Gratter la peinture » fait la même chose.
   */
  let { avant, apres, efface, aide = false, onGratte }: {
    avant: Niveau; apres: Peinture;
    /** La peinture est déjà partie (bouton, ou diaporama revu). */
    efface: boolean;
    /** Montre la main qui frotte. */
    aide?: boolean;
    onGratte: () => void;
  } = $props();

  const COLS = 16, RANGS = 8, SEUIL = 0.45;
  let toile: HTMLCanvasElement | undefined = $state();
  let dessin: SVGSVGElement | undefined = $state();
  let commence = $state(false);
  let parti = $state(false);
  const cases = new Set<number>();
  let dernier: { x: number; y: number } | null = null;

  $effect(() => {
    if (!toile || !dessin) return;
    const c = toile, ctx = c.getContext("2d")!, d = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(c.clientWidth * d); c.height = Math.round(c.clientHeight * d);
    // La peinture : un fond jaune à fines hachures, comme un ticket à gratter, et le bus imaginé.
    ctx.fillStyle = "#ffcd00"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#f3bd00"; ctx.lineWidth = 5 * d;
    for (let x = -c.height; x < c.width; x += 16 * d) { ctx.beginPath(); ctx.moveTo(x, c.height); ctx.lineTo(x + c.height, 0); ctx.stroke(); }
    let annule = false;
    imageSvg(dessin, c.width).then(img => {
      if (annule || cases.size) return;
      const h = (c.width * img.height) / img.width;
      ctx.drawImage(img, 0, (c.height - h) / 2, c.width, h);
    }).catch(() => undefined);
    return () => { annule = true; };
  });

  function frotter(e: PointerEvent) {
    if (!toile || efface || parti || (e.pointerType === "mouse" && !e.buttons)) { dernier = null; return; }
    commence = true;
    const r = toile.getBoundingClientRect(), ctx = toile.getContext("2d")!, k = toile.width / r.width;
    const p = { x: e.clientX - r.left, y: e.clientY - r.top }, q = dernier ?? p, rayon = r.height * 0.17;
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
    dernier = p;
    if (cases.size / (COLS * RANGS) > SEUIL) { parti = true; onGratte(); }
  }
</script>

<div class="a-gratter" aria-hidden="true">
  <div class="dessous"><BusAnime niveau={apres} effet={efface || parti ? effet(avant, apres) : null} retard={0.3} /></div>
  <canvas bind:this={toile} class:parti={efface || parti} onpointerdown={e => { dernier = null; frotter(e); }} onpointermove={frotter} onpointerup={() => (dernier = null)} onpointerleave={() => (dernier = null)}></canvas>
  {#if aide && !commence && !efface}<span class="main"><Icone nom="main" taille={34} /></span>{/if}
  <svg class="modele" bind:this={dessin} viewBox="-34 -8 240 112"><Bus niveau={avant} /></svg>
</div>

<style>
  .a-gratter { position: relative; aspect-ratio: 240 / 126; border-radius: 12px; overflow: hidden; background: var(--panneau); }
  .dessous { position: absolute; inset: 0; display: grid; place-items: center; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: grab; transition: opacity 0.5s var(--sortie); }
  canvas:active { cursor: grabbing; }
  canvas.parti { opacity: 0; pointer-events: none; }
  .modele { position: absolute; width: 240px; height: 112px; left: -9999px; }
  .main { position: absolute; right: 18%; bottom: 8%; display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; background: #fff; color: #0b1f3a; pointer-events: none; animation: frotte 1.5s var(--traverse) 0.8s 5 both; }
  @keyframes frotte { 0%, 100% { transform: translateX(0); } 25%, 75% { transform: translateX(-70px); } 50% { transform: translateX(10px); } }
  @media (prefers-reduced-motion: reduce) { .main { animation: none; } canvas { transition: none; } }
</style>
