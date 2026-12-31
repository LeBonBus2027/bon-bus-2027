<script lang="ts">
  import { tick } from "svelte";
  import { mouvementReduit } from "./animation";

  /**
   * Les deux vrais départs du jeu (« C'est parti » et « Faire partir les bus ») : le bus de l'illustration démarre (voir Rue.svelte)
   * et tire derrière lui un grand voile, qui couvre l'écran. On change d'écran dessous, puis le voile file à sa suite.
   */
  let voile: HTMLElement | undefined = $state();
  let mots = $state("");

  /** Couvre l'écran, attend `changer` (l'écran suivant est prêt), puis découvre. */
  export async function passer(texte: string, changer: () => Promise<unknown>) {
    if (mots) return;   // déjà parti : un double appui ne relance rien
    if (mouvementReduit()) { await changer(); return; }
    mots = texte;
    await tick();
    const glisser = (de: number, vers: number, delay: number) => voile!.animate(
      [de, vers].map(x => ({ transform: `translateX(${x}%) skewX(-12deg)` })),
      { duration: 400, delay, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "both" },   // la courbe --traverse
    ).finished.catch(() => undefined);
    await glisser(-102, 0, 150);   // le bus prend un peu d'avance
    await Promise.all([changer(), new Promise(f => setTimeout(f, 110))]);
    await glisser(0, 102, 0);
    mots = "";
  }
</script>

{#if mots}<div class="rideau" aria-hidden="true"><div class="voile" bind:this={voile}><strong>{mots}</strong></div></div>{/if}

<style>
  .rideau { position: fixed; inset: 0; z-index: 5; overflow: hidden; }
  /* Plus large que l'écran, pour que ses bords penchés n'en découvrent pas les coins ; des bandes de route au bord. */
  .voile {
    --plein: var(--jaune); --encre-voile: var(--marque);
    position: absolute; inset: 0 calc(-12svh - 90px); display: grid; place-items: center; transform: translateX(-102%) skewX(-12deg); will-change: transform;
    background: linear-gradient(90deg, var(--marque) 0 26px, #fff 26px 38px, var(--plein) 38px calc(100% - 38px), #fff calc(100% - 38px) calc(100% - 26px), var(--marque) calc(100% - 26px));
  }
  strong { transform: skewX(12deg); max-width: 86vw; color: var(--encre-voile); font: 900 clamp(80px, 26vw, 250px)/0.84 var(--titre); text-align: center; text-wrap: balance; }
  /* La nuit, pas d'éclair jaune : le voile reste bleu nuit. */
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme="light"])) .voile { --plein: var(--marque-clair); --encre-voile: var(--jaune); } }
  :global(:root[data-theme="dark"]) .voile { --plein: var(--marque-clair); --encre-voile: var(--jaune); }
</style>
