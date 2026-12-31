<script lang="ts">
  import { tick } from "svelte";
  import { R0 } from "../lib/calcul";
  import { de } from "../lib/francais";
  import Photo from "../lib/Photo.svelte";
  import { candidats, positions } from "../lib/donnees";
  import { comparer, type Partie } from "../lib/duo";
  import { duoAPartager } from "../lib/partage";
  import { largeurTexte } from "../lib/texte";
  import Partage from "./Partage.svelte";
  import Trajet from "./Trajet.svelte";

  let { noms, parties, onRecommencer }: {
    noms: [string, string];
    parties: [Partie, Partie];
    onRecommencer: () => void;
  } = $props();

  // Les candidats vus par l'un ou l'autre.
  const ids = $derived(candidats.filter(c => c.id in parties[0].bacs || c.id in parties[1].bacs).map(c => c.id));
  const comp = $derived(comparer(parties[0], parties[1], ids, positions));
  const parId = new Map(candidats.map(c => [c.id, c]));
  const commun = $derived(parId.get(comp.commun.id)!);

  /** Sur téléphone, la colonne des prénoms prend la largeur du plus long mot : « Marie-Christine » tient en entier, sur deux lignes. */
  const colonne = $derived(Math.min(118, Math.max(70, ...noms.flatMap(n => n.split(/[\s-]/)).map(mot => Math.ceil(largeurTexte(`${mot}-`, "650 15.5px"))))));

  let onglet = $state<0 | 1 | 2>(2);
  /** Trajets déjà regardés jusqu'au bout : en y revenant, on retrouve leur récap sans tout rejouer. */
  const vus = $state([false, false]);
  // Onglets courts à l'écran (prénoms), complets pour les lecteurs d'écran (« Trajet de … »).
  const ONGLETS = $derived([[`Trajet ${de(noms[0]).slice(0, -noms[0].length)}`, noms[0]], [`Trajet ${de(noms[1]).slice(0, -noms[1].length)}`, noms[1]], ["", "Ensemble"]] as const);

  async function choisir(i: 0 | 1 | 2, auClavier = false) {
    onglet = i;
    await tick();
    // Aux flèches, on reste dans la barre d'onglets.
    if (auClavier) { document.getElementById(`onglet-${i}`)?.focus(); return; }
    document.getElementById(`panneau-${i}`)?.querySelector<HTMLElement>("h1, h2")?.focus();
  }

  function clavier(e: KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    choisir(((onglet + (e.key === "ArrowRight" ? 1 : 2)) % 3) as 0 | 1 | 2, true);
  }

  /** Ici, on parle de deux personnes : pas de « ta porte ». */
  const arrets = (n: number, zero: string) => (n === 0 ? zero : `${n}\u00a0arrêt${n > 1 ? "s" : ""}`);
  const pluriel = (n: number, un: string, des: string) => (n > 1 ? des : un);
  const proximite = (n: number) =>
    n <= 3 ? "Vos idées sont très proches." : n <= 7 ? "Vous êtes plutôt d'accord." : n <= 12 ? "Vos avis sont partagés." : "Vous partez dans des directions opposées.";
</script>

{#snippet jauge(nom: string, d: number)}
  <p class="jauge-personne">
    <span class="nom-personne">{nom}</span>
    <span class="jauge" aria-hidden="true"><span class="repere" style:left="{100 - Math.min(100, (Math.round(d) / 20) * 100)}%"></span></span>
    <span class="arrets">{arrets(Math.round(d), "à la porte")}</span>
  </p>
{/snippet}

<div class="onglets" role="tablist" aria-label="Résultats du duo" tabindex="-1" onkeydown={clavier}>
  {#each ONGLETS as titre, i (i)}
    <button role="tab" id="onglet-{i}" aria-selected={onglet === i} aria-controls="panneau-{i}" tabindex={onglet === i ? 0 : -1} class:actif={onglet === i} onclick={() => choisir(i as 0 | 1 | 2)}><span class="visually-hidden">{titre[0]}</span>{titre[1]}</button>
  {/each}
</div>

{#if onglet === 2}
  <div id="panneau-2" role="tabpanel" aria-labelledby="onglet-2" style:--prenom="{colonne}px">
    <h1 tabindex="-1">{noms[0]} et {noms[1]}</h1>
    <div class="bilan" class:avec={comp.communes > 0}>
      <div class="tableau-arrivee">
        <p class="tete-afficheur" aria-hidden="true">Entre vos deux maisons</p>
        <p class="chiffre">{comp.communes ? arrets(comp.maisons, "porte à porte") : "?"}</p>
        <p class="phrase">{comp.communes ? proximite(comp.maisons) : "Vous n'avez répondu à aucune question en commun."}</p>
        <p class="visually-hidden">Questions en commun : {comp.communes}. Du même côté : {comp.accord}. De côtés opposés : {comp.desaccord}.</p>
        <ul class="tuiles" aria-hidden="true">
          <li><strong>{comp.communes}</strong> {pluriel(comp.communes, "question", "questions")} en commun</li>
          <li class="accord"><strong>{comp.accord}</strong> du même côté</li>
          <li class="desaccord"><strong>{comp.desaccord}</strong> de côtés opposés</li>
        </ul>
      </div>
      <div class="compromis">
        <h2>{comp.commun.a < R0 && comp.commun.b < R0 ? "Le bus qui vous rapproche ensemble" : "Le meilleur compromis"}</h2>
        <div class="ticket">
          <p class="qui-commun"><Photo id={commun.id} taille={56} /> <strong>{commun.nom}</strong></p>
          {#each [[noms[0], comp.commun.a], [noms[1], comp.commun.b]] as [nom, d], i (i)}
            {@render jauge(nom as string, d as number)}
          {/each}
        </div>
        <p class="discret petit">C'est le compromis : parmi vos bus, celui qui laisse la personne la moins bien servie de vous deux le plus près possible de chez elle.{comp.aussiBien ? ` ${comp.aussiBien > 1 ? `${comp.aussiBien} autres bus font` : "Un autre bus fait"} aussi bien, à l'arrêt près.` : ""}</p>
      </div>
      {#if comp.communes}<div class="partage"><Partage contenu={duoAPartager(comp, noms)} vedette /></div>{/if}
      <div class="chacun">
        <h2>Chaque trajet a sa révélation</h2>
        <p>Regardez vos bus rouler, puis grattez leur peinture, l'un après l'autre.</p>
        <p class="rangee">{#each noms as nom, i (i)}<button onclick={() => choisir(i as 0 | 1)}>Voir le trajet {de(nom)}</button>{/each}</p>
      </div>
    </div>

    <h2>Tous les bus, pour vous deux</h2>
    <p class="echelle discret petit" aria-hidden="true"><span class="graduations"><span><span class="long">terminus</span><span class="court">loin</span></span><span>gare</span><span><span class="long">chez vous</span><span class="court">près</span></span></span></p>
    <ol class="duo-bus">
      {#each comp.lignes as l (l.id)}
        <li class:premier={l.id === comp.commun.id}>
          <p class="qui-bus"><span class="rang" aria-hidden="true">{l.rang}</span><Photo id={l.id} taille={40} /> <strong>{parId.get(l.id)?.nom}</strong></p>
          {@render jauge(noms[0], l.a)}
          {@render jauge(noms[1], l.b)}
        </li>
      {/each}
    </ol>
    <p class="fin"><button class="discret" onclick={onRecommencer}>Recommencer</button></p>
  </div>
{:else}
  {#key onglet}
    {@const p = parties[onglet]}
    <div id="panneau-{onglet}" role="tabpanel" aria-labelledby="onglet-{onglet}">
      <Trajet bacs={p.bacs} reponses={p.reponses} ordre={p.ordre} dejaVu={vus[onglet]} onVu={() => { if (onglet !== 2) vus[onglet] = true; }} {onRecommencer} />
    </div>
  {/key}
{/if}

<style>
  .onglets { display: flex; gap: 4px; margin-bottom: 20px; padding: 4px; border-radius: 14px; background: var(--creux); }
  .onglets button { flex: 1 1 0; min-width: 0; border: 0; border-radius: 10px; background: transparent; padding: 8px 4px; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }
  .onglets button.actif { background: var(--jaune); color: var(--marque); font-weight: 850; }
  /* « Ensemble » : mêmes codes que le reste (afficheur à points, jauges du terminus, à gauche, jusqu'à chez vous, à droite). */
  .bilan { display: grid; gap: 20px; }
  .compromis h2 { margin-top: 12px; }
  .compromis > :last-child { margin-bottom: 0; }
  .chacun { padding: 26px 22px; border-radius: 20px; background: var(--jaune); color: var(--marque); }
  .chacun h2 { margin: 0 0 8px; }
  .chacun p:last-child { margin: 16px 0 0; }
  .chacun button { border-color: transparent; background: var(--marque); color: #fff; }
  @media (min-width: 860px) {
    .avec { grid-template: "distance partage" auto "compromis partage" auto "chacun partage" 1fr / minmax(0, 1fr) minmax(0, 1fr); gap: 20px 36px; }
    .avec > .tableau-arrivee { grid-area: distance; }
    .avec > .compromis { grid-area: compromis; }
    .avec > .chacun { grid-area: chacun; display: grid; align-content: center; padding: 28px 32px; }
    .partage { grid-area: partage; }
  }
  .tableau-arrivee { padding: 20px 20px 18px; border-radius: 18px; background: #071426; color: var(--jaune); }
  .tableau-arrivee p { margin: 0; }
  .tete-afficheur { color: #fff; font-weight: 700; }
  .tableau-arrivee .chiffre { font-family: var(--points); font-size: clamp(46px, 13vw, 76px); font-weight: 900; line-height: 1.05; margin: 4px 0; }
  .phrase { color: #fff; font-weight: 700; font-size: 20px; }
  .tuiles { list-style: none; padding: 14px 0 0; margin: 16px 0 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; border-top: 1px solid #24364f; color: #fff; line-height: 1.2; }
  .tuiles li { display: grid; gap: 4px; align-content: start; }
  .tuiles strong { font-family: var(--titre); font-size: 34px; line-height: 1; color: var(--jaune); }
  .ticket { background: var(--carte); border-radius: 18px; box-shadow: var(--ombre); padding: 18px; margin-bottom: 12px; }
  .qui-commun { display: flex; align-items: center; gap: 14px; margin: 0 0 12px; font-size: 24px; line-height: 1.15; }
  .jauge-personne { display: grid; grid-template-columns: 7em minmax(0, 1fr) 6.5em; align-items: center; gap: 14px; margin: 8px 0; font-size: 16.5px; }
  .nom-personne { font-weight: 650; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }
  .arrets { font-weight: 800; text-align: right; white-space: nowrap; }
  .jauge { position: relative; height: 8px; border-radius: 999px; background: linear-gradient(90deg, var(--trait), var(--trait) 50%, var(--jaune)); }
  .jauge::after { content: ""; position: absolute; left: 50%; top: -3px; width: 2px; height: 14px; background: var(--discret); }
  .repere { position: absolute; top: 50%; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; background: var(--encre); border: 4px solid var(--carte); box-shadow: 0 0 0 2px var(--encre); z-index: 1; }
  .echelle { display: grid; grid-template-columns: 7em minmax(0, 1fr) 6.5em; gap: 14px; margin: 0 0 4px; padding: 0 18px; font-size: 16.5px; }
  .graduations { grid-column: 2; position: relative; height: 1.4em; font-size: 15px; font-weight: 650; }
  .graduations > span { position: absolute; top: 0; white-space: nowrap; }
  .graduations > span:nth-child(1) { left: 0; }
  .graduations > span:nth-child(2) { left: 50%; transform: translateX(-50%); }
  .graduations > span:nth-child(3) { right: 0; }
  .court { display: none; }
  .duo-bus { list-style: none; padding: 0; margin: 0; background: var(--carte); border-radius: 18px; box-shadow: var(--ombre); }
  .duo-bus li { padding: 14px 18px; }
  .duo-bus li + li { border-top: 1px solid var(--trait); }
  .qui-bus { display: flex; align-items: center; gap: 12px; margin: 0 0 4px; font-size: 18px; }
  .rang { min-width: 1.4em; font-family: var(--titre); font-size: 28px; font-weight: 850; line-height: 1.2; text-align: center; }
  .premier .rang { background: var(--jaune); color: var(--marque); border-radius: 8px; }
  @media (max-width: 480px) {
    .onglets button { font-size: 16px; }
    .jauge-personne, .echelle { grid-template-columns: var(--prenom) minmax(0, 1fr) 5.4em; gap: 10px; font-size: 15.5px; }
    /* Jauge étroite : seulement les deux extrémités, en un mot ; la gare reste marquée par le trait au milieu. */
    .graduations > span:nth-child(2), .long { display: none; }
    .court { display: inline; }
  }
  @media (max-width: 350px) { .onglets button { font-size: 15px; } }
  .fin { margin-top: 20px; }
</style>
