<script lang="ts">
  import type { Snippet } from "svelte";
  import Rue from "../lib/Rue.svelte";
  import type { Niveau } from "../lib/niveaux";

  /** En-tête des pages annexes : le titre, une phrase, et la rue du jeu (sans bus nommé : purement décorative). */
  let { titre, bus, children }: { titre: string; bus?: Niveau; children: Snippet } = $props();
</script>

<div class="entete" class:sobre={!bus}>
  <div class="mots">
    <h1 tabindex="-1">{titre}</h1>
    <div class="chapo">{@render children()}</div>
  </div>
  {#if bus}<div class="scene" aria-hidden="true"><Rue {bus} cadre="droite" /></div>{/if}
</div>

<style>
  .entete { display: grid; gap: 18px; margin: 4px 0 36px; }
  .scene { position: relative; height: 200px; border-radius: 18px; overflow: hidden; }
  .chapo { font-size: 20px; line-height: 1.45; max-width: 34em; }
  .chapo :global(p:last-child) { margin-bottom: 0; }
  h1 { font-size: clamp(46px, 11vw, 76px); line-height: 0.92; }
  @media (min-width: 800px) {
    .entete:not(.sobre) { grid-template-columns: 5fr 6fr; gap: 40px; align-items: center; margin-bottom: 56px; }
    .scene { height: 320px; }
    .sobre { margin-bottom: 44px; }
  }
</style>
