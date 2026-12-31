<script lang="ts">
  import Rue from "../lib/Rue.svelte";

  /** Entre les deux tours du mode duo : on passe le téléphone sans rien dévoiler du premier tour. */
  let { nom, onPret }: { nom: string; onPret: () => void } = $props();
</script>

<div class="relais">
  <div class="scene"><Rue progression={0} bus="inconnu" /></div>
  <h1 tabindex="-1">Passe le téléphone à {nom}</h1>
  <p>Le premier trajet est gardé de côté, sans être affiché. À toi de jouer, {nom} : range les candidats selon ton ressenti, puis réponds aux mêmes questions.</p>
  <p><button class="principal" onclick={onPret}>C'est moi, j'y vais</button></p>
</div>

<style>
  .relais { max-width: 720px; margin: 0 auto; }
  .scene { position: relative; height: clamp(220px, 40svh, 360px); border-radius: 22px; overflow: hidden; margin-bottom: 22px; }
</style>
