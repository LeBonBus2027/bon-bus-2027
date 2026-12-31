<script lang="ts">
  import { tick } from "svelte";
  import Icone from "../lib/Icone.svelte";
  import type { Niveau } from "../lib/niveaux";
  import { morale, type Revelation } from "../lib/revelation";
  import { trajetAPartager } from "../lib/partage";
  import Afficheur from "./Afficheur.svelte";
  import AvantApres from "./AvantApres.svelte";
  import Partage from "./Partage.svelte";

  /**
   * Après le grattage (Grattage.svelte), le bilan pas à pas dans le cadre de la carte, avant la page récap :
   * 1. où s'arrêtent les bus, 2. la peinture de chacun, avant et après, 3. la girouette et la morale, 4. le partage.
   * Les deux bus qu'on vient de gratter ne sont pas remontrés à part : on les a vus en grand.
   */
  let { revelation, bacs, onFin }: { revelation: Revelation; bacs: Record<string, Niveau>; onFin: () => void } = $props();

  const NB = 4;
  let etape = $state(0);
  /** D'où arrive l'étape : de la droite en avançant, de la gauche en reculant (rien au premier affichage). */
  let sens = $state<"" | "avance" | "recule">("");
  let titre = $state<HTMLElement>();

  async function aller(k: number) {
    sens = k > etape ? "avance" : "recule";
    etape = k;
    await tick();
    titre?.focus();
  }

  async function suivant() {
    if (etape === NB - 1) onFin();
    else await aller(etape + 1);
  }

  const TITRES = ["Tout le monde descend", "On a gratté la peinture", "Morale de l'histoire", "Partage ton ticket"];
</script>

<section class="diapo" aria-labelledby="titre-diapo">
  <div class="tete">
    <p class="compteur">{etape + 1}<span class="visually-hidden"> sur </span><span aria-hidden="true"> / </span>{NB}</p>
    <button class="discret passer" onclick={onFin}>Passer au récap</button>
  </div>
  <h2 id="titre-diapo" tabindex="-1" bind:this={titre}>{TITRES[etape]}</h2>

  {#key etape}
  <div class="contenu {sens}">
    {#if etape === 0}
      <Afficheur podium={revelation.podium} total={revelation.focus.length} />
      <p class="message">{revelation.message}</p>
    {:else if etape === 1}
      <AvantApres focus={revelation.focus} {bacs} peinture={revelation.peinture} />
    {:else if etape === 2}
      <blockquote class="girouette">{revelation.metaphore}</blockquote>
      <p class="morale"><span>{morale(revelation)}</span></p>
    {:else}
      {@const ticket = trajetAPartager(revelation, bacs)}
      <p>{ticket.invitation}</p>
      <Partage contenu={ticket} />
    {/if}
  </div>
  {/key}

  <p class="rangee nav">
    {#if etape > 0}<button class="discret" onclick={() => aller(etape - 1)}><Icone nom="retour" /> Précédent</button>{/if}
    <button class="principal" onclick={suivant}>{etape === NB - 1 ? "Voir mon récap" : "Suivant"}</button>
  </p>
</section>

<style>
  .diapo { padding: 16px 16px 20px; color: var(--encre); }
  .tete { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .compteur { margin: 0; color: var(--discret); font-weight: 750; }
  .passer { min-height: 44px; font-size: 16px; margin-right: -12px; }
  h2 { margin: 2px 0 14px; font-size: clamp(34px, 9vw, 42px); line-height: 0.95; }
  h2:focus { outline: none; }
  .message { font-size: 19px; font-weight: 600; line-height: 1.4; }
  .contenu.avance { animation: avance 0.35s var(--sortie); }
  .contenu.recule { animation: recule 0.35s var(--sortie); }
  .contenu > :last-child { margin-bottom: 0; }
  .nav { justify-content: flex-end; flex-wrap: nowrap; margin: 18px 0 0; }
  .nav button { display: inline-flex; align-items: center; gap: 8px; }
  .nav .principal { flex: 1; justify-content: center; padding-inline: 16px; }
  @media (min-width: 860px) { .diapo { padding: 24px 28px 28px; } }
  @media (prefers-reduced-motion: reduce) { .contenu.avance, .contenu.recule { animation: none; } }
</style>
