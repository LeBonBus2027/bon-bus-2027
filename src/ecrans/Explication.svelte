<script lang="ts">
  import { pas, R0, type Position, type Reponse, type Trajet } from "../lib/calcul";
  import { questions, type Candidat } from "../lib/donnees";
  import { BAC, type Niveau } from "../lib/niveaux";
  import { arrets, VU, type Peinture } from "../lib/revelation";
  import Bus from "../lib/Bus.svelte";
  import Icone from "../lib/Icone.svelte";
  import Photo from "../lib/Photo.svelte";

  /**
   * « Pourquoi X s'arrête à N arrêts » : la même lecture pour chaque candidat. En tête, où le bus s'arrête (jauge de ta
   * porte au terminus) et sa peinture avant → après ; puis le bilan avancé / reculé / immobile ; puis les questions qui
   * ont le plus compté, chacune avec ta réponse, la position du candidat et le pas (+2 à −2).
   */
  let { candidat, trajet, bac, apres, ordre, reponses, positions, onFermer }: {
    candidat: Candidat;
    trajet: Trajet;
    bac: Niveau;
    /** Peinture grattée (d'après son rang parmi tes bus). */
    apres: Peinture;
    /** Questions répondues, dans l'ordre de rejeu. */
    ordre: readonly string[];
    reponses: Readonly<Record<string, Reponse>>;
    positions: Readonly<Record<string, Position>>;
    onFermer: () => void;
  } = $props();

  const TOI: Record<number, string> = { 2: "Tout à fait d'accord", 1: "Plutôt d'accord", 0: "Neutre", [-1]: "Plutôt pas d'accord", [-2]: "Pas du tout d'accord" };
  const LUI: Record<number, string> = { 2: "Tout à fait pour", 1: "Plutôt pour", 0: "Neutre ou nuancé", [-1]: "Plutôt contre", [-2]: "Tout à fait contre" };
  const parId = new Map(questions.map(q => [q.id, q]));

  const lignes = $derived(ordre.map(id => {
    const u = reponses[id] ?? null, p = positions[id] ?? null;
    return { id, texte: parId.get(id)?.texte ?? id, u, p, pas: pas(u, p) };
  }));
  const pour = $derived(lignes.filter(l => l.pas > 0).sort((a, b) => b.pas - a.pas));
  const contre = $derived(lignes.filter(l => l.pas < 0).sort((a, b) => a.pas - b.pas));
  const neutres = $derived(lignes.length - pour.length - contre.length);
  const lieu = $derived(trajet.arrets > R0 ? "Son bus est parti dans l'autre sens, vers le terminus." : trajet.arrets === R0 ? "Son bus est au même niveau qu'au départ, à la gare." : "");

  let titre: HTMLHeadingElement | undefined = $state();
  $effect(() => { void candidat.id; titre?.focus(); });
</script>

{#snippet ligne(l: (typeof lignes)[number])}
  <li class="question">
    <span class="pas" class:plus={l.pas > 0} class:moins={l.pas < 0}>
      {l.pas > 0 ? `+${l.pas}` : l.pas < 0 ? `−${-l.pas}` : "0"}<span class="visually-hidden">{l.pas > 0 ? ` : son bus avance de ${l.pas}` : l.pas < 0 ? ` : son bus recule de ${-l.pas}` : " : son bus ne bouge pas"}</span>
    </span>
    <span class="corps">
      <span class="q">{l.texte}</span>
      <span class="avis">
        <span class="avis-toi"><span class="qui">Toi</span> {TOI[l.u ?? 0]}</span>
        <span class="avis-lui"><span class="qui">Sa position</span> {l.p === null ? "inconnue" : LUI[l.p]}</span>
      </span>
    </span>
  </li>
{/snippet}

<section class="explication" aria-labelledby="titre-explication">
  <div class="tete">
    <Photo id={candidat.id} taille={56} />
    <h2 id="titre-explication" tabindex="-1" bind:this={titre}>Pourquoi <span class="insecable">{candidat.nom}</span> s'arrête {trajet.arrets === 0 ? "" : "à "}{arrets(trajet.arrets)}</h2>
    <button class="discret fermer" onclick={onFermer} aria-label="Fermer l'explication"><Icone nom="croix" /></button>
  </div>

  <div class="carte-trajet">
    <p class="echelle" aria-hidden="true"><span>terminus</span><span>gare</span><span>chez toi</span></p>
    <span class="jauge" aria-hidden="true"><span class="repere" style:left="{100 - Math.min(100, (trajet.distance / 20) * 100)}%"></span></span>
    <p class="peinture">
      <span class="bus" aria-hidden="true"><svg viewBox="-34 -8 240 112"><Bus niveau={bac} /></svg><Icone nom="fleche" taille={18} /><svg viewBox="-34 -8 240 112"><Bus niveau={apres} /></svg></span>
      <span>Au départ, tu voyais <strong>{VU[bac]}</strong> (bac « {BAC[bac]} »). Peinture grattée, c'est {apres === bac ? "bien" : "en réalité"} <strong>{VU[apres]}</strong> pour toi. {lieu}{trajet.incomplet ? " Sa position est inconnue sur beaucoup de tes questions : ce résultat est à prendre avec prudence." : ""}</span>
    </p>
  </div>

  <p class="bilan-texte">Sur tes {lignes.length} réponses, son bus a avancé {pour.length} fois, reculé {contre.length} fois et n'a pas bougé {neutres} fois.</p>
  <ul class="tuiles" aria-hidden="true">
    <li class="tuile plus"><strong>{pour.length}</strong> fois en avant</li>
    <li class="tuile moins"><strong>{contre.length}</strong> fois en arrière</li>
    <li class="tuile"><strong>{neutres}</strong> sans bouger</li>
  </ul>

  {#if pour.length}
    <h3>Ce qui a rapproché son bus de chez toi</h3>
    <ul class="questions">{#each pour.slice(0, 3) as l (l.id)}{@render ligne(l)}{/each}</ul>
  {/if}
  {#if contre.length}
    <h3>Ce qui a éloigné son bus</h3>
    <ul class="questions">{#each contre.slice(0, 3) as l (l.id)}{@render ligne(l)}{/each}</ul>
  {/if}

  <details class="toutes">
    <summary>Voir les {lignes.length} questions</summary>
    <ul class="questions">{#each lignes as l (l.id)}{@render ligne(l)}{/each}</ul>
  </details>
  <p class="petit"><a href={candidat.url_source} target="_blank" rel="noopener noreferrer">Ses positions sourcées sur MonVote2027</a></p>
</section>

<style>
  .explication { margin: 16px 0; padding: 20px 18px; background: var(--carte); border-radius: 20px; box-shadow: var(--ombre); }
  .tete { display: flex; align-items: center; gap: 14px; }
  .tete h2 { flex: 1; }
  h2 { margin: 0; font-size: clamp(26px, 6vw, 36px); }
  h2:focus { outline: none; }
  h3 { font-size: 19px; margin: 24px 0 8px; line-height: 1.25; }
  .fermer { min-width: 48px; padding: 0; flex: none; align-self: start; }

  /* Où il s'arrête : la même jauge que « Tes bus ». */
  .carte-trajet { margin: 18px 0; }
  .echelle { position: relative; height: 1.5em; margin: 0 0 4px; font-size: 15px; font-weight: 650; color: var(--discret); }
  .echelle span { position: absolute; top: 0; white-space: nowrap; }
  .echelle span:nth-child(1) { left: 0; }
  .echelle span:nth-child(2) { left: 50%; transform: translateX(-50%); }
  .echelle span:nth-child(3) { right: 0; }
  .jauge { display: block; position: relative; height: 8px; border-radius: 999px; background: linear-gradient(90deg, var(--trait), var(--trait) 50%, var(--jaune)); }
  .jauge::after { content: ""; position: absolute; left: 50%; top: -3px; width: 2px; height: 14px; background: var(--discret); }
  .repere { position: absolute; top: 50%; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; background: var(--encre); border: 4px solid var(--carte); box-shadow: 0 0 0 2px var(--encre); z-index: 1; }
  .peinture { display: flex; align-items: center; gap: 16px; margin: 20px 0 0; line-height: 1.4; }
  .bus { display: inline-flex; align-items: center; gap: 6px; flex: none; }
  .bus > :global(svg[viewBox^="-34"]) { width: 84px; height: auto; }

  .bilan-texte { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .tuiles { list-style: none; padding: 14px 0; margin: 0; display: flex; flex-wrap: wrap; gap: 6px 32px; border-block: 1px solid var(--trait); }
  .tuile { display: flex; align-items: baseline; gap: 8px; line-height: 1.2; }
  .tuile strong { font-family: var(--titre); font-size: 34px; font-weight: 850; line-height: 1; }

  /* Une question : le pas en grand, ta réponse et la position du candidat. */
  .questions { list-style: none; padding: 0; margin: 0; }
  .question { display: grid; grid-template-columns: 2.6em 1fr; gap: 14px; align-items: start; padding: 12px 0; }
  .question + .question { border-top: 1px solid var(--trait); }
  .pas { display: grid; place-items: center; height: 2em; border-radius: 8px; font-weight: 850; background: var(--creux); }
  .pas.plus { background: var(--jaune); color: var(--marque); }
  .pas.moins { background: var(--encre); color: var(--fond); }
  .corps { display: grid; gap: 6px; }
  .q { font-weight: 700; line-height: 1.3; }
  .avis { display: flex; flex-wrap: wrap; gap: 2px 20px; font-size: 16px; line-height: 1.35; }
  .qui { color: var(--discret); }
  .qui::after { content: " :"; }

  .toutes { margin-top: 14px; }
  .toutes summary { font-weight: 700; min-height: 48px; padding: 10px 0; }
  .petit { margin: 0; }
  .petit a { display: inline-block; min-height: 32px; padding: 4px 0; }
  @media (max-width: 600px) { .peinture { flex-direction: column; align-items: flex-start; gap: 8px; } .explication { margin-inline: -16px; border-radius: 0; padding-inline: 16px; } }
  @media (min-width: 860px) { .explication { padding: 32px 36px; } }
  .insecable { white-space: nowrap; }
</style>
