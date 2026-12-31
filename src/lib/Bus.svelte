<svelte:options namespace="svg" />

<script lang="ts">
  import BusFlanc from "./BusFlanc.svelte";
  import type { Niveau } from "./niveaux";

  /** Bus vu de côté, repère 200 × 100, roues en bas (y ≈ 91). Six niveaux bien distincts ; à placer dans un <svg>. */
  let { niveau, roule = false }: { niveau: Niveau; roule?: boolean } = $props();
</script>

{#snippet fumee(n: number, sombre: boolean)}
  {#each Array.from({ length: n }, (_, i) => i) as i (i)}
    <circle class="bouffee" class:sombre cx="4" cy="70" r={sombre ? 7 : 5} style:animation-delay="{(i * 1.8) / n}s" />
  {/each}
{/snippet}

<ellipse cx="100" cy="91.5" rx="94" ry="4" fill="#0b1f3a" opacity=".16" />
<BusFlanc {niveau} {roule} />

{#if niveau === "adore"}
  <path class="etincelle" d="M26 2l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" fill="#ffcd00" />
{:else if niveau === "pas"}
  {@render fumee(2, false)}
{:else if niveau === "jamais"}
  {@render fumee(4, true)}
  <circle class="mouche" cx="164" cy="10" r="1.6" fill="#5d5148" />
  <circle class="mouche" style:animation-delay=".4s" cx="174" cy="16" r="1.6" fill="#5d5148" />
{/if}

<style>
  .bouffee { fill: #9aa3ad; opacity: 0; transform-box: fill-box; transform-origin: center; animation: bouffee 1.8s ease-out 3; }
  .bouffee.sombre { fill: #75695e; }
  @keyframes bouffee { 0% { transform: translate(0, 0) scale(0.4); opacity: 0.75; } 100% { transform: translate(-26px, -16px) scale(1.8); opacity: 0; } }
  .etincelle { transform-box: fill-box; transform-origin: center; animation: scintille 1.8s ease-in-out 3; }
  @keyframes scintille { 0%, 100% { transform: scale(0.85); } 50% { transform: scale(1.1); } }
  .mouche { animation: bourdonne 1.2s linear 4; }
  @keyframes bourdonne { 0%, 100% { transform: translate(0, 0); } 25% { transform: translate(6px, -4px); } 50% { transform: translate(0, -8px); } 75% { transform: translate(-6px, -4px); } }
  /* Décor animé 3 fois puis immobile : assez pour donner vie aux bus, sans mouvement permanent à l'écran. */
  @media (prefers-reduced-motion: reduce) {
    .bouffee, .etincelle, .mouche { animation: none; }
  }
</style>
