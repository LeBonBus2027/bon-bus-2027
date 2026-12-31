<svelte:options namespace="svg" />

<script lang="ts">
  import type { Niveau } from "./niveaux";

  /**
   * Le flanc d'un bus, repère 200 × 100, roues en bas (y ≈ 91), avant à droite. Couleurs écrites en dur : ce dessin est
   * aussi transformé en image pour le ticket. Utilisé à plat (Bus.svelte) et plaqué en perspective sur la carte (BusIso.svelte).
   */
  let { niveau, roule = false }: { niveau: Niveau; roule?: boolean } = $props();
</script>

{#snippet roue(cx: number, plate = false, belle = false)}
  <path d="M{cx - 15} 79a15 15 0 0 1 30 0z" fill="#081425" opacity=".85" />
  {#if plate}
    <path d="M{cx - 14} 90c-1-9 5-15 14-15s15 6 14 15z" fill="#15202f" /><circle {cx} cy="82" r="5" fill="#75695c" /><circle {cx} cy="82" r="2" fill="#3b332b" />
  {:else}
    <g class:roule><circle {cx} cy="79.5" r="11.5" fill="#15202f" /><circle {cx} cy="79.5" r="6.2" fill={belle ? "#ffcd00" : "#c5cfda"} />
      <path d="M{cx} 74.5v10M{cx - 5} 79.5h10" stroke="#15202f" stroke-width="1.6" /><circle {cx} cy="79.5" r="2" fill="#15202f" /></g>
  {/if}
{/snippet}

{#snippet passagers(xs: number[], couleur: string)}
  {#each xs as x (x)}<path d="M{x} 53v-3a5 5 0 0 1 10 0v3z" fill={couleur} /><circle cx={x + 5} cy="41.5" r="3.4" fill={couleur} />{/each}
{/snippet}

{#if niveau === "adore"}
  <path d="M10 27a11 11 0 0 1 11-11h142c12 0 19 8 22 20l5 24v12a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#0b1f3a" />
  <path d="M12 24a10 10 0 0 1 9-8h142c8 0 14 3 18 9z" fill="#2b4a78" />
  <path d="M16 31h146l13 0q5 8 7 20H16z" fill="#12263f" />
  <path d="M18 33h28v17H18zM49 33h28v17H49zM80 33h28v17H80zM111 33h24v17h-24z" fill="#a9d6f0" />
  {@render passagers([24, 56, 89, 117], "#5487ab")}
  <path d="M24 33h9L22 50h-4v-7zM60 33h7L55 50h-6zM92 33h7L87 50h-6zM122 33h6l-11 17h-6z" fill="#fff" opacity=".6" />
  <path d="M160 33h12.5q4.5 7 6.5 17h-19z" fill="#cfeaf9" /><path d="M166 33h4l-6 17h-4v-1z" fill="#fff" opacity=".7" />
  <path d="M139 32h18v43h-18z" fill="#ffcd00" /><path d="M141 35h6v30h-6zM149 35h6v30h-6z" fill="#cfeaf9" />
  <path d="M10 60h50c30 0 40-6 76-6v5c-34 0-46 9-78 9H10zM160 54l27 1 1 5h-28z" fill="#ffcd00" />
  <path d="M10 71h180v3a4 4 0 0 1-4 4H16a6 6 0 0 1-6-6z" fill="#061327" />
  <path d="M183 60h7v6h-7a3 3 0 0 1 0-6z" fill="#fff6c9" /><rect x="10" y="58" width="4" height="8" rx="1.5" fill="#ff5a4e" />
  <path d="M181 34c7-2 10 1 10 8v6h-4v-6c0-3-2-4-5-3z" fill="#0b1f3a" />
  {@render roue(46, false, true)}{@render roue(166, false, true)}
{:else if niveau === "bien"}
  <rect x="42" y="13" width="40" height="8" rx="3" fill="#dce8f4" /><rect x="104" y="15" width="24" height="6" rx="2.5" fill="#c3d6e8" />
  <path d="M10 27a8 8 0 0 1 8-8h160a9 9 0 0 1 9 7l3 22v24a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#1565c0" />
  <path d="M10 27a8 8 0 0 1 8-8h160a9 9 0 0 1 8 5H11z" fill="#4c93e0" />
  <path d="M15 28h170l3 25H15z" fill="#0f4585" />
  <path d="M17 30h25v21H17zM45 30h25v21H45zM102 30h25v21h-25z" fill="#b6e0f5" />
  {@render passagers([24, 51, 108], "#6da3c6")}
  <path d="M24 30h7L20 51h-3v-6zM54 30h7L49 51h-4v-2zM111 30h7l-11 21h-5z" fill="#fff" opacity=".6" />
  <path d="M74 29h24v46H74z" fill="#0d3a70" /><path d="M76 31h9v42h-9zM87 31h9v42h-9z" fill="#cdeafa" />
  <path d="M135 29h20v46h-20z" fill="#0d3a70" /><path d="M137 31h7v42h-7zM146 31h7v42h-7z" fill="#cdeafa" />
  <path d="M160 30h23l2.5 21H160z" fill="#d8f0fc" /><path d="M170 30h6l-9 21h-6z" fill="#fff" opacity=".7" />
  <path d="M10 60h62v7H10zM100 60h33v7h-33zM157 60h33v7h-33z" fill="#fff" />
  <rect x="104" y="21" width="44" height="6" rx="1.5" fill="#071426" /><path d="M108 24h5m2 0h8m2 0h4m2 0h9" stroke="#ffcd00" stroke-width="2" />
  <path d="M184 56h6v5h-6a2.5 2.5 0 0 1 0-5z" fill="#fff6c9" /><rect x="10" y="53" width="4" height="7" rx="1.5" fill="#ff5a4e" />
  {@render roue(44)}{@render roue(170)}
{:else if niveau === "bof"}
  <path d="M10 26a5 5 0 0 1 5-5h167a6 6 0 0 1 6 5l2 20v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#7488a2" />
  <path d="M10 26a5 5 0 0 1 5-5h167a6 6 0 0 1 6 4H10z" fill="#9dadc1" />
  {#each [18, 45, 72, 99] as x (x)}<rect {x} y="31" width="23" height="19" rx="3" fill="#40546e" /><rect x={x + 1.5} y="32.5" width="20" height="16" rx="2" fill="#c3d5e2" /><path d="M{x + 1.5} 38h20" stroke="#40546e" stroke-width="1.2" />{/each}
  {@render passagers([51, 105], "#8ba1b3")}
  <path d="M128 30h20v46h-20z" fill="#40546e" /><path d="M130 32h7v42h-7zM139 32h7v42h-7z" fill="#c3d5e2" />
  <path d="M154 31h30l2 19h-32z" fill="#40546e" /><path d="M156 33h26l1.6 15H156z" fill="#d3e2ec" />
  <path d="M10 55h118v4H10zM148 55h42v4h-42z" fill="#dfe6ee" />
  <rect x="64" y="61" width="50" height="13" rx="1.5" fill="#eef2f6" />
  <text x="89" y="70.5" font-size="8" font-weight="800" fill="#40546e" text-anchor="middle" font-family="system-ui, sans-serif">LIGNE 27</text>
  <rect x="184" y="61" width="6" height="6" rx="1.5" fill="#fff0b8" /><rect x="10" y="62" width="4" height="7" rx="1" fill="#d9695f" />
  {@render roue(42)}{@render roue(168)}
{:else if niveau === "pas"}
  <path d="M10 27a5 5 0 0 1 5-5h51l5 3 7-3h104a6 6 0 0 1 6 5l2 19v11l-4 5 4 5v7a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#b8a47d" />
  <path d="M10 27a5 5 0 0 1 5-5h51l5 3 7-3h104a6 6 0 0 1 6 4l-100 1-13 2-10-2z" fill="#d3c4a2" />
  {#each [18, 45, 99] as x (x)}<rect {x} y="32" width="23" height="18" rx="2" fill="#635338" /><rect x={x + 1.5} y="33.5" width="20" height="15" rx="1" fill="#c8cfc4" />{/each}
  <rect x="72" y="32" width="23" height="18" fill="#a58c60" /><path d="M71 33l25 16M71 49l25-16" stroke="#836b43" stroke-width="3" />
  <path d="M49 34l7 6-3 4 8 5M53 44l-6 4" stroke="#fff" stroke-width="1.5" fill="none" />
  <path d="M128 31h20v45h-20z" fill="#8b6f45" /><path d="M130 33h7v40h-7zM139 33h7v40h-7z" fill="#c8cfc4" />
  <path d="M154 32h29l2 18h-31z" fill="#635338" /><path d="M156 34h25l1.6 14H156z" fill="#d6dcd0" /><path d="M171 34l-4 7 5 7" stroke="#fff" stroke-width="1.3" fill="none" />
  <path d="M10 56h118v3H10zM148 56h40v3h-40z" fill="#ece2c8" />
  <path d="M70 66q14 9 30 1-13 1-30-1z" fill="#8d7a54" /><path d="M156 62q9 5 18 0" stroke="#8d7a54" stroke-width="2" fill="none" />
  <path d="M20 74c-3-6 1-10 6-9s4 8 9 9zM108 78c1-5 7-7 10-4s5 1 6 4zM14 30c5-3 8 1 6 5s-6 3-6-1z" fill="#955a34" />
  <rect x="184" y="62" width="6" height="5" rx="1" fill="#efe3b0" />
  {@render roue(42)}{@render roue(168)}
{:else if niveau === "jamais"}
  <g transform="rotate(3.5 100 80)">
    <path d="M10 30a5 5 0 0 1 5-6l45 1 12 5 20-5h86a7 7 0 0 1 7 6l5 16v26a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#5d5148" />
    <path d="M10 30a5 5 0 0 1 5-6l45 1 12 5 20-5h86a7 7 0 0 1 6 5l-90 3-25 2-30-3z" fill="#7a6b5e" />
    {#each [18, 45, 72, 99] as x, i (x)}<path d="M{x} 35h23v17H{x}z" fill="#1c1714" />{#if i !== 2}<path d="M{x} 35l8 0-4 6 6-1-10 7zM{x + 23} 52l-9 0 5-5-3-3 7-3z" fill="#b9c4c2" opacity=".75" />{/if}{/each}
    <path d="M128 34h20v43h-20z" fill="#1c1714" /><path d="M129 36l8 2 3 40-9-1z" fill="#83715f" />
    <path d="M154 35h28l3 17h-31z" fill="#1c1714" /><path d="M154 35l12 0-5 8zM185 52l-14 0 7-9z" fill="#b9c4c2" opacity=".75" />
    <path d="M12 77c-1-9 6-14 13-11s5 9 14 11zM62 24c6 0 9 5 5 9s-8 0-5-9zM96 77c0-8 10-11 15-6s9 1 10 6zM150 62c8-5 16 0 13 7s-14 2-13-7z" fill="#8a4b28" />
    <path d="M30 60h42M34 65h30" stroke="#463b33" stroke-width="2" />
    <path d="M184 60l6 2-1 7-6-1z" fill="#2a2320" />
    <rect x="58" y="7" width="86" height="15" rx="2" fill="#c62828" transform="rotate(-4 100 14)" />
    <text x="101" y="18" font-size="10" font-weight="900" fill="#fff" text-anchor="middle" font-family="system-ui, sans-serif" transform="rotate(-4 100 14)">HORS SERVICE</text>
    {@render roue(42, true)}{@render roue(168, true)}
  </g>
{:else}
  <!-- Sous sa bâche : on ne sait pas encore ce que c'est. -->
  {@render roue(44)}{@render roue(168)}
  <path d="M8 34c1-9 7-14 16-14h146c11 0 17 6 18 15l5 39c-6 5-10-1-15 3s-10-2-16 1-11-3-17 0-12-3-18 1-12-3-19 0-11-3-18 1-13-4-19 0-12-3-18 0-12-4-18 0-12-2-20-3z" fill="#aab6c4" />
  <path d="M8 34c1-9 7-14 16-14h146c11 0 17 6 18 14-40-7-60 3-92-1S38 30 8 34z" fill="#c9d2dc" />
  <path d="M36 32c4 14-2 28 2 43M72 34c-4 14 3 26-1 41M140 32c5 14-3 27 2 42M170 33c0 14 7 24 6 41" stroke="#8b99aa" stroke-width="2.5" fill="none" stroke-linecap="round" />
  <path d="M7 60c40 6 60-4 96 0s60 3 88-2" stroke="#6f7f93" stroke-width="2" fill="none" />
  <text x="106" y="60" font-size="32" font-weight="900" fill="#fff" stroke="#6f7f93" stroke-width="5" paint-order="stroke" text-anchor="middle" font-family="system-ui, sans-serif">?</text>
{/if}

<style>
  .roule { transform-box: fill-box; transform-origin: center; animation: tourne 0.5s linear infinite; }
  @keyframes tourne { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .roule { animation: none; } }
</style>
