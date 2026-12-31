<script lang="ts">
  import Bus from "../lib/Bus.svelte";
  import BusAnime from "../lib/BusAnime.svelte";
  import Icone from "../lib/Icone.svelte";
  import Photo from "../lib/Photo.svelte";
  import type { Classe } from "../lib/calcul";
  import type { Candidat } from "../lib/donnees";
  import { NIVEAUX, type Niveau } from "../lib/niveaux";
  import { arrets, effet, EFFET, type Peinture } from "../lib/revelation";

  /**
   * « On a gratté la peinture » : pour chaque bus, celui que tu imaginais au départ puis ce qu'il vaut vraiment pour toi.
   * Les grands écarts (bus beau devenu cabossé ou épave) prennent toute la largeur, avec un bandeau de chantier ;
   * la réussite (« J'adore » et vraiment l'autocar de luxe) a un cadre doré et « = » au lieu de la flèche.
   */
  let { focus, bacs, peinture }: {
    focus: readonly Classe<Candidat>[];
    bacs: Record<string, Niveau>;
    /** Peinture grattée de chaque bus (d'après son rang). */
    peinture: Record<string, Peinture>;
  } = $props();

  const nomBus = (n: Niveau) => NIVEAUX.find(x => x.cle === n)?.bus ?? "";
</script>

<div class="avant-apres">
  <p class="legende" aria-hidden="true">À gauche, ce que tu voyais. À droite, ce qu'il vaut pour toi.</p>
  <ul>
    {#each focus as f, i (f.candidat.id)}
      {@const avant = bacs[f.candidat.id] ?? "inconnu"}
      {@const apres = peinture[f.candidat.id] ?? "bof"}
      {@const e = effet(avant, apres)}
      <li class="carte-bus" style:--retard="{i * 0.12}s" class:ecart={e === "panne"} class:reussite={e === "brille"}>
        <span class="qui"><Photo id={f.candidat.id} taille={32} /><strong>{f.candidat.nom}</strong></span>
        <span class="bus" aria-hidden="true">
          <svg viewBox="-34 -8 240 112"><Bus niveau={avant} /></svg>
          <span class="fleche"><Icone nom={e === "brille" ? "egal" : "fleche"} taille={20} /></span>
          <span class="apres">
            <BusAnime niveau={apres} effet={e} retard={i * 0.12 + 0.25} />
            <span class="etiquette-signal">{arrets(f.trajet.arrets)}</span>
          </span>
        </span>
        <span class="visually-hidden">Tu voyais : {nomBus(avant)}. Pour toi : {nomBus(apres)}, {arrets(f.trajet.arrets)}.{e ? ` ${EFFET[e]}.` : ""}</span>
      </li>
    {/each}
  </ul>
</div>

<style>
  .legende { margin: 0 0 10px; color: var(--discret); font-size: 16px; line-height: 1.35; }
  /* Deux cartes par ligne ; petit bus de départ, grand bus d'arrivée pour que l'effet se voie. */
  ul { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .carte-bus { display: grid; align-content: space-between; gap: 6px; background: var(--creux); color: var(--encre); border-radius: 14px; padding: 8px 10px; }
  .qui { display: flex; align-items: center; gap: 8px; font-size: 16px; line-height: 1.15; text-wrap: balance; }
  @media (max-width: 350px) { .qui { gap: 5px; font-size: 15px; } }
  .bus { display: grid; grid-template-columns: 38px auto 1fr; align-items: center; gap: 4px; }
  .bus > svg { width: 100%; height: auto; }
  .fleche { color: var(--discret); }
  .apres { display: grid; justify-items: center; gap: 2px; }
  .apres :global(.anime) { max-width: 96px; }
  .etiquette-signal { font-size: 14.5px; text-align: center; line-height: 1.2; }

  /* Grand écart : toute la largeur, bus en grand, bandeau de chantier, et la carte encaisse le choc. */
  .ecart { grid-column: 1 / -1; position: relative; overflow: hidden; padding-top: 22px; animation: choc 0.45s ease-in-out calc(var(--retard) + 1.4s); }
  .ecart::before { content: ""; position: absolute; inset: 0 0 auto; height: 10px; background: repeating-linear-gradient(-45deg, var(--jaune) 0 12px, var(--marque) 12px 24px); }
  .ecart .qui { font-size: 20px; }
  .ecart .bus { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.5fr); }
  .ecart .bus > svg { max-width: 110px; justify-self: center; }
  .ecart .apres :global(.anime) { max-width: 180px; }
  .ecart .etiquette-signal { font-size: 16px; }
  @keyframes choc { 0%, 100% { transform: none; } 20%, 60% { transform: translateX(-5px) rotate(-0.6deg); } 40%, 80% { transform: translateX(5px) rotate(0.6deg); } }

  /* Réussite : tu l'avais bien vu. */
  .reussite { box-shadow: inset 0 0 0 3px var(--jaune); }
  @media (prefers-reduced-motion: reduce) { .ecart { animation: none; } }
</style>
