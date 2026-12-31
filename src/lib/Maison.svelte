<svelte:options namespace="svg" />

<script lang="ts">
  /**
   * La maison qui se construit au fil des réponses, repère 240 × 180, sol à y = 170 ; à placer dans un <svg>.
   * Les murs montent rang de briques après rang de briques, puis viennent la porte, les fenêtres, le toit, le jardin,
   * et à la fin la lumière s'allume. `anime` : chaque nouvel élément se pose avec un petit rebond.
   */
  let { progression, anime = false }: { progression: number; anime?: boolean } = $props();
  const RANGS = 10, H = 78;
  const p = $derived(Math.min(1, Math.max(0, progression)));
  /** Rangs de briques posés : de 5 % à 55 % du questionnaire. */
  const rangs = $derived(Math.max(0, Math.min(RANGS, Math.floor(((p - 0.04) / 0.5) * RANGS))));
  const fini = $derived(p >= 1);
</script>

<!-- Le terrain, toujours là. -->
<path d="M8 170c10-6 24-7 40-7h150c16 0 28 2 36 7z" fill="var(--herbe)" />
{#if p < 0.55}
  <path d="M42 164v-14M198 164v-14M42 154h156" stroke="var(--tronc)" stroke-width="2" stroke-dasharray="5 3" fill="none" />
{/if}
{#if p > 0}<rect class:pose={anime} x="44" y="160" width="152" height="8" rx="2" fill="var(--bordure)" />{/if}

{#each Array.from({ length: rangs }, (_, i) => i) as i (i)}
  {@const y = 160 - ((i + 1) * H) / RANGS}
  <g class:pose={anime}>
    <rect x="50" {y} width="140" height={H / RANGS + 0.4} fill="var(--mur-1)" />
    <path d="M50 {y}h140{i % 2 ? `M64 ${y}v7.8m28-7.8v7.8m28-7.8v7.8m28-7.8v7.8m28-7.8v7.8` : `M78 ${y}v7.8m28-7.8v7.8m28-7.8v7.8m28-7.8v7.8`}" stroke="var(--bordure)" stroke-width="1" opacity=".7" />
  </g>
{/each}
{#if rangs === RANGS}<path d="M50 82h140v5H50z" fill="var(--bordure)" opacity=".5" />{/if}

{#if p >= 0.6}
  <g class:pose={anime}><path d="M108 160v-38a12 12 0 0 1 24 0v38z" fill="var(--volet)" /><path d="M112 134v-11a8 8 0 0 1 16 0v11z" fill="var(--fenetre-vive)" /><circle cx="127" cy="142" r="2" fill="#ffcd00" /><path d="M103 160h34v5h-34z" fill="var(--trottoir)" /></g>
{/if}
{#each [62, 148] as x, i (x)}
  {#if p >= 0.65 + i * 0.05}
    <g class:pose={anime}>
      <rect {x} y="106" width="30" height="30" rx="2" fill="var(--boiserie)" />
      <path d="M{x + 3} 109h10.5v24h-10.5zM{x + 16.5} 109h10.5v24h-10.5z" fill={fini ? "#ffdd7a" : "var(--fenetre)"} />
      <path d="M{x - 3} 136h36v4h-36z" fill="var(--bordure)" />
      {#if p >= 0.9}<path d="M{x - 9} 106h8v30h-8zM{x + 31} 106h8v30h-8z" fill="var(--volet)" /><path d="M{x} 140h30l-2 6h-26z" fill="var(--tronc)" /><path d="M{x} 140c2-7 7-6 8-1 2-7 8-6 9-1 2-6 9-5 10 2z" fill="#e8705a" />{/if}
    </g>
  {/if}
{/each}
{#if p >= 0.85}<g class:pose={anime}><path d="M156 26h18v36h-18z" fill="var(--mur-3)" /><path d="M153 22h24v7h-24z" fill="var(--toit-2)" /></g>{/if}
{#if p >= 0.75}
  <path class:pose={anime} d="M36 88L120 18l84 70z" fill={p >= 0.8 ? "#ffcd00" : "none"} stroke="var(--tronc)" stroke-width={p >= 0.8 ? 0 : 5} stroke-linejoin="round" />
  {#if p < 0.8}<path d="M78 53v33M120 18v68M162 53v33" stroke="var(--tronc)" stroke-width="4" />{/if}
{/if}
{#if p >= 0.8}
  <path d="M99 36h42M81 51h78M63 66h114M48 78h144" stroke="#d9a800" stroke-width="2.5" />
  <path d="M30 90L120 14l90 76-7 5-83-69-83 69z" fill="var(--toit-3)" />
  <circle cx="120" cy="63" r="10" fill="var(--boiserie)" /><circle cx="120" cy="63" r="7" fill={fini ? "#ffdd7a" : "var(--fenetre)"} />
{/if}
{#if p >= 0.95}
  <g class:pose={anime}><path d="M22 168v-34" stroke="var(--tronc)" stroke-width="6" /><circle cx="22" cy="116" r="20" fill="var(--feuille-1)" /><circle cx="13" cy="126" r="13" fill="var(--feuille-2)" /></g>
{/if}
{#if fini}
  <g class:pose={anime}><path d="M218 168v-22" stroke="var(--toit-3)" stroke-width="4" /><path d="M208 136a6 6 0 0 1 6-6h12v16h-18z" fill="#ffcd00" /><path d="M212 139h9" stroke="var(--marque)" stroke-width="2" /></g>
  <path class="fumee" d="M165 18c-8-6 6-9-1-16" stroke="var(--nuage)" stroke-width="5" stroke-linecap="round" fill="none" />
{/if}

<style>
  .pose { transform-box: fill-box; transform-origin: 50% 100%; animation: pose 0.45s cubic-bezier(0.34, 1.4, 0.5, 1) both; }
  @keyframes pose { from { transform: translateY(-14px) scale(0.96); opacity: 0; } }
  .fumee { opacity: 0.8; }
  @media (prefers-reduced-motion: reduce) { .pose { animation: none; } }
</style>
