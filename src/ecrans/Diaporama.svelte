<script lang="ts">
  import { tick } from "svelte";
  import CarteAGratter from "../lib/CarteAGratter.svelte";
  import Icone from "../lib/Icone.svelte";
  import type { Niveau } from "../lib/niveaux";
  import type { Revelation } from "../lib/revelation";
  import Afficheur from "./Afficheur.svelte";
  import AvantApres from "./AvantApres.svelte";
  import Bilan from "./Bilan.svelte";
  import Partage from "./Partage.svelte";

  /**
   * Révélation pas à pas, dans le cadre de la carte (juste sous la ville), avant la page récap :
   * 1. où s'arrêtent les bus, 2. la peinture grattée, 3. la girouette et la morale, 4. le partage.
   * L'ordre suit la priorité du message : le verdict, puis l'écart entre ressenti et réalité, puis la leçon.
   */
  let { revelation, bacs, gratte, onGratter, onFin }: {
    revelation: Revelation;
    bacs: Record<string, Niveau>;
    gratte: boolean;
    /** Gratte la peinture des bus sur la carte ; rend la main quand l'effet est passé. */
    onGratter: () => Promise<void>;
    onFin: () => void;
  } = $props();

  const NB = 4;
  let etape = $state(0);
  let occupe = $state(false);
  let titre = $state<HTMLElement>();

  async function aller(k: number) {
    etape = k;
    await tick();
    titre?.focus();
  }

  async function suivant() {
    if (occupe) return;
    if (etape === 0 && !gratte) {
      occupe = true;
      await onGratter();
      occupe = false;
    }
    if (etape === NB - 1) onFin();
    else await aller(etape + 1);
  }

  /** À gratter : ton coup de cœur qui t'éloigne (s'il y en a un), et le bus qui te rapproche le plus. */
  const aGratter = $derived(revelation.decu ? [revelation.decu, revelation.meilleur] : [revelation.meilleur]);

  const TITRES = ["Tout le monde descend", "On a gratté la peinture", "Morale de l'histoire", "Partage ton trajet"];
  const BOUTONS = $derived([gratte ? "Suivant" : "Gratter la peinture", "Suivant", "Suivant", "Voir mon récap"]);

</script>

<section class="diapo" class:occupe aria-labelledby="titre-diapo">
  <div class="tete">
    <p class="compteur">{etape + 1}<span class="visually-hidden"> sur </span><span aria-hidden="true"> / </span>{NB}</p>
    <button class="discret passer" onclick={onFin}>Passer au récap</button>
  </div>
  <h2 id="titre-diapo" tabindex="-1" bind:this={titre}>{TITRES[etape]}</h2>

  {#key etape}
  <div class="contenu">
    {#if etape === 0}
      <Afficheur podium={revelation.podium} total={revelation.focus.length} />
      <p class="message">{revelation.message}</p>
      <div class="grattage" class:seule={aGratter.length === 1}>
        {#each aGratter as c, i (c.candidat.id)}
          <figure>
            <CarteAGratter avant={bacs[c.candidat.id] ?? "inconnu"} apres={revelation.peinture[c.candidat.id] ?? "bof"} efface={gratte} aide={i === 0} onGratte={suivant} />
            <figcaption>{c.candidat.nom}</figcaption>
          </figure>
        {/each}
      </div>
      {#if !gratte}<p class="discret petit">Pour l'instant, tes bus ont encore la peinture que tu leur as donnée. Dessous, il y a ce qu'ils valent vraiment pour toi : frotte pour gratter.</p>{/if}
    {:else if etape === 1}
      <AvantApres focus={revelation.focus} {bacs} peinture={revelation.peinture} compact titre={false} />
    {:else if etape === 2}
      <blockquote class="girouette">{revelation.metaphore}</blockquote>
      <p class="morale"><span>Aucun bus ne te dépose pile devant chez toi. Prends celui qui te rapproche le plus.</span></p>
      <Bilan {revelation} {bacs} />
    {:else}
      <p class="petit">Ton ticket de bus, prêt à partager. Sans les noms, il ne dit rien de tes préférences : juste de quoi donner envie d'essayer.</p>
      <Partage {revelation} {bacs} titre={false} />
    {/if}
  </div>
  {/key}

  <p class="rangee nav">
    {#if etape > 0}<button class="discret" onclick={() => aller(etape - 1)}><Icone nom="retour" /> Précédent</button>{/if}
    <button class="principal" onclick={suivant} disabled={occupe}>{BOUTONS[etape]}</button>
  </p>
</section>

<style>
  .diapo { padding: 16px 16px 20px; color: var(--encre); }
  .contenu, .nav { transition: opacity 0.4s ease; }
  /* Pendant que la peinture part, le texte s'estompe pour laisser l'œil sur les bus qui changent. */
  .occupe .contenu > :global(:not(.grattage)), .occupe .nav { opacity: 0.25; }
  .tete { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .compteur { margin: 0; color: var(--discret); font-weight: 750; }
  .passer { min-height: 44px; font-size: 16px; margin-right: -12px; }
  h2 { margin: 2px 0 14px; font-size: clamp(34px, 9vw, 42px); line-height: 0.95; }
  h2:focus { outline: none; }
  .message { font-size: 19px; font-weight: 600; line-height: 1.4; }
  .contenu { animation: glisse 0.35s var(--sortie) both; }
  @keyframes glisse { from { opacity: 0; transform: translateX(18px); } }
  .contenu > :last-child { margin-bottom: 0; }
  .grattage { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 14px 0; }
  .grattage.seule { grid-template-columns: minmax(0, 320px); justify-content: center; }
  figure { margin: 0; }
  figcaption { margin-top: 6px; font-weight: 700; font-size: 16px; line-height: 1.2; text-align: center; }
  .nav { justify-content: flex-end; flex-wrap: nowrap; margin: 18px 0 0; }
  .nav button { display: inline-flex; align-items: center; gap: 8px; }
  .nav .principal { flex: 1; justify-content: center; }
  @media (min-width: 860px) { .diapo { padding: 24px 28px 28px; } }
  @media (prefers-reduced-motion: reduce) { .contenu, .nav { transition: none; animation: none; } }
</style>
