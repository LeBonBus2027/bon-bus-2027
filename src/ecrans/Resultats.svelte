<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Classe } from "../lib/calcul";
  import type { Candidat } from "../lib/donnees";
  import { BAC, NIVEAUX, type Niveau } from "../lib/niveaux";
  import { arrets, morale, rangAffiche, type Revelation } from "../lib/revelation";
  import { de } from "../lib/francais";
  import Bus from "../lib/Bus.svelte";
  import Icone from "../lib/Icone.svelte";
  import Photo from "../lib/Photo.svelte";
  import Afficheur from "./Afficheur.svelte";
  import Partage from "./Partage.svelte";

  /*
   * Page récap, qui ne répète pas le diaporama (on peut le revoir d'un bouton) :
   * 1. le verdict (afficheur, message, morale) ; 2. l'appel à voter ; 3. le partage, replié ;
   * 4. le détail bus par bus ; 5. pour aller plus loin ; 6. recommencer.
   */
  let { revelation, classement, bacs, horsSelection, onPourquoi, onRecommencer, onRevoir, onAffiner, restantes = 0, outils }: {
    revelation: Revelation;
    classement: readonly Classe<Candidat>[];
    bacs: Record<string, Niveau>;
    /** Candidat non ajouté qui t'aurait déposé plus près que tous tes bus. */
    horsSelection?: Classe<Candidat>;
    onPourquoi: (id: string) => void;
    /** Présent tant qu'il reste des questions (hors mode duo) : 10 questions ciblées, ou toutes les restantes. */
    onAffiner?: (mode: "cible" | "tout") => void;
    /** Nombre de questions pas encore posées. */
    restantes?: number;
    /** Outils interactifs (priorités, rétroviseur), dans « Pour aller plus loin ». */
    outils?: Snippet;
    onRecommencer: () => void;
    /** Relance le diaporama de fin (afficheur, peinture grattée, morale, partage). */
    onRevoir: () => void;
  } = $props();

</script>

<h2 id="titre-recap" class="recap" tabindex="-1">Ton récap</h2>
<div class="verdict">
  <div>
    <Afficheur podium={revelation.podium} total={classement.length} />
    <p class="message">{revelation.message}</p>
    <p class="morale"><span>{morale(revelation)}</span></p>
    <p><button class="revoir" onclick={onRevoir}>Revoir le diaporama</button></p>
  </div>

  <!-- Le partage, à côté du verdict : c'est le moment où l'on a envie de le montrer. -->
  <section class="partage-vedette" aria-labelledby="titre-partage">
    <h2 id="titre-partage">Partage ton ticket</h2>
    <p class="accroche">Tes proches devinent-ils quel bus te ramène chez toi ? Envoie-leur ton ticket.</p>
    <Partage {revelation} {bacs} titre={false} vedette />
  </section>
</div>

<div class="conduis">
  <h2>Maintenant, c'est toi qui conduis</h2>
  <p>Ton vote, c'est une voix de plus dans le bus qui te rapproche le plus. Avant tout, vérifie ton inscription sur les listes électorales : ça prend deux minutes.</p>
  <p><a class="bouton" href="https://www.service-public.fr/particuliers/vosdroits/R51788" target="_blank" rel="noopener noreferrer">Vérifier mon inscription</a></p>
</div>

<h2>Tes bus</h2>
<p class="discret petit">Tous les bus partent de la gare, au milieu. Plus un bus va vers la droite, plus il te rapproche de chez toi ; vers la gauche, il t'en éloigne, jusqu'au terminus.</p>
<p class="echelle" aria-hidden="true"><span class="graduations"><span>terminus</span><span>gare</span><span>chez toi</span></span></p>
<ol class="tes-bus">
  {#each classement as c, i (c.candidat.id)}
    {@const avant = bacs[c.candidat.id] ?? "inconnu"}
    {@const apres = revelation.peinture[c.candidat.id] ?? "bof"}
    <li class:premier={i === 0}>
      <span class="rang" aria-hidden="true">{rangAffiche(classement, c)}</span>
      <Photo id={c.candidat.id} taille={44} />
      <span class="identite">
        <a class="nom" href={c.candidat.url_source} target="_blank" rel="noopener noreferrer">{c.candidat.nom}</a>
        <span class="parti">{c.candidat.parti}</span>
      </span>
      <span class="distance">{arrets(c.trajet.arrets)}{#if c.trajet.incomplet}<span class="incomplet"> (position incomplète)</span>{/if}</span>
      <span class="jauge" aria-hidden="true"><span class="repere" style:left="{100 - Math.min(100, (c.trajet.distance / 20) * 100)}%"></span></span>
      <span class="peintures">
        <svg viewBox="-34 -8 240 112" aria-hidden="true"><Bus niveau={avant} /></svg><Icone nom="fleche" taille={16} /><svg viewBox="-34 -8 240 112" aria-hidden="true"><Bus niveau={apres} /></svg>
        <span class="bacs">{BAC[avant]}<span aria-hidden="true">,</span> en vrai : <span class="bus-apres">{NIVEAUX.find(n => n.cle === apres)?.bus}</span></span>
      </span>
      <button class="pourquoi" onclick={() => onPourquoi(c.candidat.id)}>Pourquoi ?<span class="visually-hidden"> {c.candidat.nom}</span></button>
    </li>
  {/each}
</ol>
<p class="discret petit sous-liste">Le nom de chaque candidat mène à ses positions sourcées sur MonVote2027.</p>
{#if horsSelection}
  <p class="info petit">Le bus {de(horsSelection.candidat.nom)}, que tu n'avais pas ajouté à ta gare, se serait arrêté plus près de chez toi ({arrets(horsSelection.trajet.arrets)}).</p>
{/if}

<h2>Pour aller plus loin</h2>
{#if onAffiner && restantes > 0}
  {@const minutes = Math.max(1, Math.round((restantes * 6) / 60))}
  <div class="boite affiner">
    <h3>Affine ton résultat</h3>
    <p>{restantes > 1 ? `Il te reste ${restantes} questions à découvrir` : "Il te reste une question à découvrir"} : ton résultat peut encore bouger.</p>
    {#if restantes > 10}
      <p class="rangee">
        <button class="principal" onclick={() => onAffiner("cible")}>10 questions ciblées</button>
        <button onclick={() => onAffiner("tout")}>Les {restantes} restantes</button>
      </p>
      <p class="discret petit">Les 10 questions ciblées sont celles où tes 3 bus les plus proches sont le moins d'accord entre eux (environ 1 minute). Les {restantes} restantes donnent le résultat le plus précis (environ {minutes} minute{minutes > 1 ? "s" : ""}).</p>
    {:else}
      <p><button class="principal" onclick={() => onAffiner("tout")}>{restantes > 1 ? `Les ${restantes} dernières questions` : "La dernière question"}</button></p>
    {/if}
  </div>
{/if}
{@render outils?.()}

<p class="recommencer"><button class="discret" onclick={onRecommencer}>Recommencer</button></p>

<style>
  .recap { margin: 28px 0 14px; font-size: clamp(38px, 9vw, 56px); }
  .recap:focus { outline: none; }
  .message { font-size: 20px; font-weight: 600; line-height: 1.4; }
  .verdict { display: grid; gap: 20px; }
  /* « Tes bus » : une ligne par bus. Rang, photo, nom ; distance en grand ; jauge terminus → gare → porte ; peintures. */
  .tes-bus { list-style: none; padding: 0; margin: 0; background: var(--carte); border-radius: 18px; box-shadow: var(--ombre); overflow: hidden; }
  .tes-bus li { display: grid; grid-template-columns: 1.4em 52px minmax(0, 1fr) auto; column-gap: 14px; row-gap: 8px; align-items: center; padding: 16px 18px; }
  .tes-bus li + li { border-top: 1px solid var(--trait); }
  .rang { font-family: var(--titre); font-size: 30px; font-weight: 850; line-height: 1; text-align: center; }
  .premier .rang { background: var(--jaune); color: var(--marque); border-radius: 8px; padding: 4px 0; }
  .identite { display: grid; min-width: 0; }
  .nom { font-weight: 800; font-size: 18.5px; line-height: 1.2; color: var(--encre); text-decoration-color: var(--trait); }
  .parti { font-size: 15.5px; color: var(--discret); line-height: 1.3; }
  .distance { font-family: var(--titre); font-weight: 850; font-size: 30px; line-height: 1; white-space: nowrap; text-align: right; }
  .incomplet { display: block; font-family: var(--texte); font-size: 14px; font-weight: 600; color: var(--discret); white-space: normal; }
  /* Jauge : du terminus (à gauche) à ta porte (à droite), la gare au milieu : plus le bus va à droite, mieux c'est. */
  .jauge { grid-column: 3 / -1; position: relative; height: 8px; border-radius: 999px; background: linear-gradient(90deg, var(--trait), var(--trait) 50%, var(--jaune)); }
  .jauge::after { content: ""; position: absolute; left: 50%; top: -3px; width: 2px; height: 14px; background: var(--discret); }
  .repere { position: absolute; top: 50%; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; background: var(--encre); border: 4px solid var(--carte); box-shadow: 0 0 0 2px var(--encre); z-index: 1; }
  .peintures { grid-column: 3; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 15.5px; color: var(--discret); }
  .peintures > :global(svg[viewBox^="-34"]) { width: 60px; height: auto; }
  .bacs { line-height: 1.3; }
  /* Graduations au-dessus de la liste, sur la même grille que les lignes pour tomber pile sur les jauges. */
  .echelle { display: grid; grid-template-columns: 1.4em 52px minmax(0, 1fr); column-gap: 14px; margin: 0 0 6px; padding: 0 18px; color: var(--discret); }
  .graduations { grid-column: 3; position: relative; height: 1.4em; font-size: 15px; font-weight: 650; }
  .graduations span { position: absolute; top: 0; white-space: nowrap; }
  .graduations span:nth-child(1) { left: 0; }
  .graduations span:nth-child(2) { left: 50%; transform: translateX(-50%); }
  .graduations span:nth-child(3) { right: 0; }
  .pourquoi { justify-self: end; min-height: 44px; padding: 6px 16px; font-size: 16px; }
  @media (max-width: 480px) {
    .tes-bus { margin-inline: -16px; border-radius: 0; }
    .tes-bus li, .echelle { grid-template-columns: 1.2em 44px minmax(0, 1fr) auto; column-gap: 10px; }
    .tes-bus li { padding: 14px 16px; }
    .echelle { padding: 0; }
    .graduations { grid-column: 3 / -1; }
    .tes-bus :global(.photo) { max-width: 44px; max-height: 44px; }
    .distance { font-size: 25px; }
    .bacs { flex-basis: 100%; }
    .pourquoi { padding-inline: 12px; align-self: start; }
  }
  .conduis { margin: 28px 0 44px; padding: 26px 22px; border-radius: 20px; background: var(--jaune); color: var(--marque); }
  .conduis h2 { margin: 0 0 8px; }
  .conduis p { max-width: 44em; }
  .conduis p:last-child { margin: 16px 0 0; }
  .affiner { margin: 0 0 10px; padding: 20px; }
  .affiner h3 { margin: 0 0 6px; font-size: 22px; line-height: 1.2; }
  .affiner p:last-child { margin-bottom: 0; }
  .recommencer { margin-top: 24px; }
  /* Partage mis en avant, sur bleu nuit comme l'afficheur des bus. */
  .partage-vedette { padding: 24px 20px; border-radius: 20px; background: var(--marque); color: #fff; }
  .partage-vedette h2 { margin: 0 0 6px; }
  .accroche { margin: 0 0 16px; line-height: 1.4; }
  .bouton { display: inline-flex; align-items: center; min-height: 54px; padding: 10px 24px; border-radius: 12px; background: var(--marque); color: #fff; text-decoration: none; font-weight: 800; font-size: 19px; }
  @media (min-width: 860px) {
    .verdict { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 36px; align-items: start; }
    .conduis { padding: 36px 40px; }
  }
  .sous-liste { margin-top: 12px; }
</style>
