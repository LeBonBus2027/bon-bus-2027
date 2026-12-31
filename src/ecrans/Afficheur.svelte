<script lang="ts">
  import Photo from "../lib/Photo.svelte";
  import type { Classe } from "../lib/calcul";
  import type { Candidat } from "../lib/donnees";
  import { arretsCourts, rangAffiche } from "../lib/revelation";

  /**
   * « Tout le monde descend » : l'afficheur de l'arrêt de bus, jaune sur bleu nuit, avec les 3 bus qui s'arrêtent
   * le plus près de chez toi. Les lignes tombent comme des palettes d'afficheur ; la première est plus grande.
   * La peinture n'est pas encore grattée : on n'y montre que les noms et les arrêts.
   */
  let { podium, total }: { podium: readonly Classe<Candidat>[]; total: number } = $props();
</script>

<div class="afficheur">
  <p class="tete" aria-hidden="true">Arrivées chez toi</p>
  <ol aria-label="Les {podium.length} bus qui s'arrêtent le plus près de chez toi, sur {total}">
    {#each podium as c, i (c.candidat.id)}
      <li class:premier={i === 0} style:--retard="{0.15 + i * 0.25}s">
        <span class="rang" aria-hidden="true">{rangAffiche(podium, c)}</span>
        <Photo id={c.candidat.id} taille={i === 0 ? 48 : 36} />
        <span class="nom">{c.candidat.nom}</span>
        <span class="arrets">{arretsCourts(c.trajet.arrets)}</span>
      </li>
    {/each}
  </ol>
</div>

<style>
  /* Afficheur d'arrêt à points lumineux : jaune sur presque noir (contraste 13:1), ne change pas en mode sombre. */
  .afficheur { margin: 4px 0 14px; padding: 12px 14px 8px; border-radius: 16px; background: #071426; color: var(--jaune); }
  .tete { margin: 0 0 4px; font-family: var(--points); font-size: 19px; font-weight: 900; color: #fff; }
  ol { list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid #24364f; animation: allume 0.5s steps(5) var(--retard) both; }
  @keyframes allume { from { opacity: 0; } }
  .rang { display: none; }
  .nom { color: #fff; font-weight: 750; font-size: 17px; line-height: 1.15; min-width: 0; text-wrap: balance; }
  .premier .nom { font-size: 21px; }
  .arrets { font-family: var(--points); font-weight: 900; font-size: 23px; white-space: nowrap; text-align: right; }
  .premier .arrets { font-size: 30px; }
  @media (max-width: 400px) { li { gap: 10px; } .arrets { font-size: 19px; } .premier .arrets { font-size: 22px; } .premier .nom { font-size: 18.5px; } }
  @media (max-width: 350px) { li { gap: 8px; } .arrets { font-size: 17px; } .nom { font-size: 16px; } .premier .arrets { font-size: 19.5px; } .premier .nom { font-size: 16.5px; } }
  @media (prefers-reduced-motion: reduce) { li { animation: none; } }
</style>
