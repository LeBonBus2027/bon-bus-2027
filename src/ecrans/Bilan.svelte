<script lang="ts">
  import Bus from "../lib/Bus.svelte";
  import BusAnime from "../lib/BusAnime.svelte";
  import Icone from "../lib/Icone.svelte";
  import Photo from "../lib/Photo.svelte";
  import { R0, type Classe } from "../lib/calcul";
  import type { Candidat } from "../lib/donnees";
  import type { Niveau } from "../lib/niveaux";
  import { arrets, effet, favori, majuscule, rangement, type Revelation } from "../lib/revelation";

  /**
   * Sous la morale, les deux bus les plus parlants : ton favori qui te laisse plus loin (s'il y en a un),
   * puis le bus qui te rapproche le plus. Rien quand tous les bus sont au même arrêt : aucun ne se distingue.
   */
  let { revelation, bacs }: { revelation: Revelation; bacs: Record<string, Niveau> } = $props();

  interface Carte { c: Classe<Candidat>; titre: string; phrase: string }
  const OU = { loin: "Ce bus est parti dans l'autre sens, vers le terminus.", gare: "Ce bus est resté au niveau de la gare.", route: "Ce bus s'arrête plus loin que celui qui te rapproche le plus." };
  const cartes = $derived.by((): Carte[] => {
    const { meilleur, decu, intuition, inseparables, rapproche } = revelation;
    if (inseparables) return [];
    const bac = (c: Classe<Candidat>) => `${majuscule(rangement(bacs[c.candidat.id]))}.`;
    const lui: Carte = {
      c: meilleur,
      titre: !rapproche ? "Le moins loin" : intuition ? "Ton intuition" : decu ? "La surprise" : "Ton bus",
      phrase: `${bac(meilleur)} ${!rapproche ? "C'est ce bus qui te laisse le moins loin." : `C'est ${decu && !intuition ? "pourtant " : ""}ce bus qui te rapproche le plus.`}`,
    };
    if (!decu) return [lui];
    const n = decu.trajet.arrets;
    return [{ c: decu, titre: majuscule(favori(revelation, "ton")), phrase: `${bac(decu)} ${n > R0 ? OU.loin : n === R0 ? OU.gare : rapproche ? OU.route : ""}`.trim() }, lui];
  });
</script>

{#if cartes.length}
<ul class="bilan" class:seul={cartes.length === 1}>
  {#each cartes as { c, titre, phrase }, i (c.candidat.id)}
    {@const avant = bacs[c.candidat.id] ?? "inconnu"}
    {@const apres = revelation.peinture[c.candidat.id] ?? "bof"}
    <li class="ticket" style:--retard="{i * 0.2}s">
      <p class="titre">{titre}</p>
      <p class="qui"><Photo id={c.candidat.id} taille={44} /> <strong>{c.candidat.nom}</strong></p>
      <p class="bus" aria-hidden="true">
        <svg viewBox="-34 -8 240 112"><Bus niveau={avant} /></svg>
        <span class="fleche"><Icone nom="fleche" /></span>
        <span class="apres"><BusAnime niveau={apres} effet={effet(avant, apres)} retard={i * 0.2 + 0.3} /></span>
      </p>
      <p class="arrets">{arrets(c.trajet.arrets)}</p>
      <p class="phrase">{phrase}</p>
    </li>
  {/each}
</ul>
{/if}

<style>
  .bilan { list-style: none; padding: 0; margin: 16px 0 0; display: grid; gap: 12px; }
  /* Un vrai ticket : la souche, une perforation, le voyage. */
  .ticket { --trou: 9px; background: var(--creux); color: var(--encre); border-radius: 14px; padding: 0 16px 14px; animation: entree 0.4s var(--sortie) both; animation-delay: var(--retard);
    -webkit-mask: radial-gradient(circle var(--trou) at 0 48px, #0000 98%, #000) 0 0 / 51% 100% no-repeat, radial-gradient(circle var(--trou) at 100% 48px, #0000 98%, #000) 100% 0 / 51% 100% no-repeat;
    mask: radial-gradient(circle var(--trou) at 0 48px, #0000 98%, #000) 0 0 / 51% 100% no-repeat, radial-gradient(circle var(--trou) at 100% 48px, #0000 98%, #000) 100% 0 / 51% 100% no-repeat; }
  @keyframes entree { from { opacity: 0; transform: translateY(10px); } }
  .ticket p { margin: 0; }
  .titre { font-family: var(--titre); font-weight: 850; font-size: 26px; line-height: 48px; border-bottom: 2px dashed var(--trait); }
  .qui { display: flex; align-items: center; gap: 10px; padding-top: 14px; font-size: 19px; }
  .bus { display: grid; grid-template-columns: 1fr auto 1.4fr; align-items: center; gap: 8px; padding-top: 6px; }
  .bus > svg, .apres { width: 100%; max-width: 170px; height: auto; justify-self: center; }
  .fleche { color: var(--discret); }
  .arrets { font-family: var(--titre); font-size: 38px; font-weight: 850; line-height: 1; padding-top: 4px; }
  .phrase { font-size: 16.5px; line-height: 1.4; padding-top: 4px; }
  @media (prefers-reduced-motion: reduce) { .ticket { animation: none; } }
</style>
