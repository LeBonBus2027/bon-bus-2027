<script lang="ts">
  import Bus from "../lib/Bus.svelte";
  import BusAnime from "../lib/BusAnime.svelte";
  import Icone from "../lib/Icone.svelte";
  import Photo from "../lib/Photo.svelte";
  import { R0, type Classe } from "../lib/calcul";
  import type { Candidat } from "../lib/donnees";
  import { BAC, type Niveau } from "../lib/niveaux";
  import { arrets, effet, type Revelation } from "../lib/revelation";

  /**
   * Sous la morale, les deux bus les plus parlants : ton coup de cœur qui t'éloigne (s'il y en a un),
   * puis le bus qui te rapproche le plus (« Ton intuition » s'il était aussi dans ton plus beau bac).
   */
  let { revelation, bacs }: { revelation: Revelation; bacs: Record<string, Niveau> } = $props();

  interface Carte { c: Classe<Candidat>; titre: string; phrase: string }
  const rangement = (c: Classe<Candidat>) => {
    const n = bacs[c.candidat.id] ?? "inconnu";
    return n === "inconnu" ? "Tu ne le connaissais pas." : `Tu l'avais mis dans le bac « ${BAC[n]} ».`;
  };
  const cartes = $derived.by((): Carte[] => {
    const { meilleur, decu, intuition } = revelation;
    const lui: Carte = intuition
      ? { c: meilleur, titre: "Ton intuition", phrase: `${rangement(meilleur)} C'est lui qui te rapproche le plus.` }
      : { c: meilleur, titre: decu ? "La surprise" : "Ton bus", phrase: `${rangement(meilleur)} C'est ${decu ? "pourtant " : ""}lui qui te rapproche le plus.` };
    if (!decu) return [lui];
    return [{ c: decu, titre: "Ton coup de cœur", phrase: `${rangement(decu)} ${decu.trajet.arrets > R0 ? "Il est parti dans l'autre sens, vers le terminus." : "Il ne va pas vraiment vers chez toi."}` }, lui];
  });
</script>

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
