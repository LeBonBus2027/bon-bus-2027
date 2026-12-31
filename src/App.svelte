<script lang="ts">
  import { onMount, tick } from "svelte";
  import { de } from "./lib/francais";
  import { melanger } from "./lib/aleatoire";
  import type { Reponse } from "./lib/calcul";
  import { dateCourte, candidats, enSilence, meta, redaction, retenusParDefaut, selection } from "./lib/candidats";
  import type { Niveau } from "./lib/niveaux";
  import Accueil from "./ecrans/Accueil.svelte";
  import Bus from "./lib/Bus.svelte";
  import Icone from "./lib/Icone.svelte";
  import Rideau from "./lib/Rideau.svelte";
  import Classement from "./ecrans/Classement.svelte";
  import Relais from "./ecrans/Relais.svelte";
  import type { Partie } from "./lib/duo";

  // Chargement à la demande : l'accueil et le classement s'affichent sans attendre le reste
  // (questions, positions, carte, ticket…), qu'on précharge discrètement juste après.
  const ECRANS = {
    questionnaire: () => import("./ecrans/Questionnaire.svelte"),
    trajet: () => import("./ecrans/Trajet.svelte"),
    duo: () => import("./ecrans/Duo.svelte"),
  };
  onMount(() => {
    // Un échec ici est sans gravité : l'écran sera redemandé au moment de l'afficher.
    const precharger = () => { for (const e of [ECRANS.questionnaire, ECRANS.trajet]) e().catch(() => undefined); };
    const id = setTimeout(precharger, 1200);
    return () => clearTimeout(id);
  });

  type Etape = "accueil" | "classement" | "questionnaire" | "relais" | "trajet";

  // Tout reste en mémoire dans l'onglet : rien n'est stocké ni envoyé.
  let etape = $state<Etape>("accueil");
  const retenus = () => melanger(candidats.filter(c => retenusParDefaut.includes(c.id)));
  let ordreCandidats = $state(retenus());
  let bacs = $state<Record<string, Niveau>>({});
  let reponses = $state<Record<string, Reponse>>({});
  let ordreQuestions = $state<string[]>([]);
  let format = $state<20 | 100 | null>(null);
  // Mode duo : deux personnes jouent tour à tour sur le même téléphone ; le premier tour est gardé de côté.
  let duo = $state<{ noms: [string, string]; joueur: 0 | 1; premier: Partie | null } | null>(null);

  function commencer(noms: [string, string] | null) {
    // Revenu à l'accueil puis changé de formule (seul ou à deux) : on repart de zéro. Sinon, on reprend où on en était.
    if (noms || duo) remettreAZero();
    if (noms) ECRANS.duo().catch(() => undefined);
    duo = noms ? { noms, joueur: 0, premier: null } : null;
    rideau!.passer("En route !", () => aller("classement"));
  }
  let rideau: ReturnType<typeof Rideau> | undefined = $state();

  function finQuestions() {
    if (duo && duo.joueur === 0) {
      duo.premier = $state.snapshot({ bacs, reponses, ordre: ordreQuestions });
      // Second tour : mêmes candidats et mêmes questions, dans un nouvel ordre.
      const memes = new Set(ordreCandidats.map(c => c.id));
      ordreCandidats = melanger(candidats.filter(c => memes.has(c.id)));
      ordreQuestions = melanger($state.snapshot(ordreQuestions));
      bacs = {};
      reponses = {};
      duo.joueur = 1;
      aller("relais");
    } else if (duo) aller("trajet");
    // Le voile ne se lève qu'une fois l'écran suivant chargé (s'il ne l'est pas, l'écran dira quoi faire).
    else rideau!.passer("Les bus partent !", () => Promise.all([aller("trajet"), ECRANS.trajet().catch(() => undefined)]));
  }

  // Pages annexes : simple ancre dans l'adresse ; le parcours en cours est conservé pendant la lecture.
  const PAGES = {
    methode: { titre: "Comment ça marche", charger: () => import("./pages/Methode.svelte") },
    confidentialite: { titre: "Confidentialité", charger: () => import("./pages/Confidentialite.svelte") },
    "mentions-legales": { titre: "Mentions légales", charger: () => import("./pages/MentionsLegales.svelte") },
    "a-propos": { titre: "À propos", charger: () => import("./pages/APropos.svelte") },
  } as const;
  const TITRE = document.title;

  /** Donne le focus au titre de l'écran dès qu'il est affiché (les écrans chargés à la demande arrivent un peu après). */
  function focaliser(selecteur: string, essais = 60) {
    const el = document.querySelector<HTMLElement>(selecteur);
    if (el) el.focus();
    else if (essais > 0) requestAnimationFrame(() => focaliser(selecteur, essais - 1));
  }
  type NomPage = keyof typeof PAGES;
  const lirePage = () => (location.hash.slice(1) in PAGES ? (location.hash.slice(1) as NomPage) : null);
  let page = $state<NomPage | null>(lirePage());
  $effect(() => { document.title = page ? `${PAGES[page].titre} · LeBonBus2027` : TITRE; });
  $effect(() => {
    const surChangement = async () => {
      page = lirePage();
      await tick();
      window.scrollTo(0, 0);
      focaliser(page ? "#page h1" : "#parcours h1");
    };
    window.addEventListener("hashchange", surChangement);
    return () => window.removeEventListener("hashchange", surChangement);
  });

  // Bouton « retour » du téléphone ou du navigateur : il revient à l'écran précédent, sans rien perdre, au lieu de quitter le site.
  // Seul le nom de l'écran est noté dans l'historique : ni réponse, ni classement.
  interface Entree { etape: Etape; partie: number; joueur: 0 | 1; rang: number }
  /** Numéro de la partie en cours : les écrans d'une partie effacée (ou d'avant un rechargement) ne se rouvrent pas. */
  let partie = performance.timeOrigin;
  /** Place de l'écran affiché dans l'historique : en revenant en arrière, l'écran arrive de l'autre côté. */
  let rang = 0;
  let recule = $state(false);
  const entree = (): Entree => ({ etape, partie, joueur: duo?.joueur ?? 0, rang });

  async function montrer() {
    await tick();
    window.scrollTo(0, 0);
    focaliser("#parcours h1");
  }
  async function aller(vers: Etape) {
    etape = vers;
    recule = false;
    rang += 1;
    history.pushState(entree(), "");
    await montrer();
  }
  onMount(() => {
    history.scrollRestoration = "manual";
    history.replaceState(entree(), "");
    const surRetour = (ev: PopStateEvent) => {
      const e = ev.state as Entree | null;
      if (!e?.etape || e.etape === etape) return;   // page annexe : c'est l'ancre qui décide
      if (e.etape !== "accueil") {
        if (e.partie !== partie) { history.back(); return; }
        // À deux : on ne revient pas dans le tour de l'autre personne.
        if (e.joueur !== (duo?.joueur ?? 0)) { history.forward(); return; }
      }
      recule = e.rang < rang;
      rang = e.rang;
      etape = e.etape;
      montrer();
    };
    window.addEventListener("popstate", surRetour);
    return () => window.removeEventListener("popstate", surRetour);
  });

  function affiner(ids: string[]) {
    ordreQuestions = [...ordreQuestions.filter(id => id in reponses), ...ids];
    aller("questionnaire");
  }

  function remettreAZero() {
    partie += 1;
    ordreCandidats = retenus();
    bacs = {};
    reponses = {};
    ordreQuestions = [];
    format = null;
    duo = null;
  }
  function recommencer() {
    remettreAZero();
    aller("accueil");
  }

  /** Le logo ramène à l'accueil ; si un parcours est en cours, on demande d'abord (il serait effacé). */
  function versAccueil(ev: MouseEvent) {
    const enCours = etape !== "accueil" && (Object.keys(bacs).length > 0 || duo !== null);
    if (enCours && !confirm("Revenir à l'accueil ? Ton parcours en cours sera effacé.")) { ev.preventDefault(); return; }
    if (etape !== "accueil") recommencer();
  }

  /** Une page d'information a planté : la personne voit un message au lieu d'une page vide, et les tests voient l'erreur. */
  const noter = (erreur: unknown) => console.error(erreur);
</script>

{#snippet recharger(raison: string)}
  <div class="info" role="alert">
    <p>{raison}</p>
    <p><button class="principal" onclick={() => location.reload()}>Recharger la page</button></p>
  </div>
{/snippet}
<!-- Un onglet resté ouvert pendant une mise à jour du site demande d'anciens fichiers, qui n'existent plus : on le dit. -->
{#snippet nouvelleVersion()}{@render recharger("Une nouvelle version du site est en ligne. Recharge la page pour continuer.")}{/snippet}
{#snippet panne()}{@render recharger("Cette page n'a pas pu s'afficher. Recharge-la pour réessayer.")}{/snippet}

<header class="bandeau">
  <div class="interieur">
    <a class="logo" href="#retour" onclick={versAccueil}>
      <svg viewBox="-34 -8 240 112" aria-hidden="true"><Bus niveau="adore" /></svg>
      <span class="marque">LeBonBus<span>2027</span></span><span class="visually-hidden">, retour à l'accueil</span>
    </a>
  </div>
</header>

<main>
  {#if page}
    <div id="page">
      <p><a class="revenir" href="#retour"><Icone nom="retour" /> Revenir au site</a></p>
      {#await PAGES[page].charger() then { default: Page }}<svelte:boundary onerror={noter} failed={panne}><Page /></svelte:boundary>{:catch}{@render nouvelleVersion()}{/await}
    </div>
  {/if}
  <!-- Le parcours reste monté (masqué) pendant la lecture d'une page : rien n'est perdu ni rejoué. -->
  <div id="parcours" hidden={!!page}>
  {#key etape}<div class:arrivee-ecran={etape !== "accueil"} class:recule>
  {#if duo && (etape === "classement" || etape === "questionnaire")}
    <p class="tour" class:ciel={etape === "questionnaire"}>Au tour {de(duo.noms[duo.joueur])}</p>
  {/if}
  {#if etape === "accueil"}
    <Accueil onCommencer={commencer} />
  {:else if etape === "relais" && duo}
    <Relais nom={duo.noms[1]} onPret={() => aller("classement")} />
  {:else if etape === "classement"}
    <Classement bind:ordre={ordreCandidats} bind:bacs onFini={() => aller("questionnaire")} />
  {:else if etape === "questionnaire"}
    {#await ECRANS.questionnaire() then { default: Questionnaire }}
      <Questionnaire bind:reponses bind:ordre={ordreQuestions} bind:format formatImpose={duo?.joueur === 1} relais={duo?.joueur === 0 ? duo.noms[1] : null} duo={!!duo} onFini={finQuestions} />
    {:catch}
      {@render nouvelleVersion()}
    {/await}
  {:else if duo?.premier}
    {#await ECRANS.duo() then { default: Duo }}
      <Duo noms={duo.noms} parties={[duo.premier, { bacs, reponses, ordre: ordreQuestions }]} onRecommencer={recommencer} />
    {:catch}
      {@render nouvelleVersion()}
    {/await}
  {:else}
    {#await ECRANS.trajet() then { default: Trajet }}
      <Trajet {bacs} {reponses} ordre={ordreQuestions} onRecommencer={recommencer} onAffiner={affiner} />
    {:catch}
      {@render nouvelleVersion()}
    {/await}
  {/if}
  </div>{/key}
  </div>
</main>

<Rideau bind:this={rideau} />

<footer class="pied">
  <div class="interieur">
    <p class="signature"><span class="marque">LeBonBus<span>2027</span></span> <span class="devise">Outil citoyen, indicatif et indépendant de tout parti et de tout candidat. Aucune donnée collectée.</span></p>

    <details class="bloc-sources" open={etape === "accueil"}>
    <summary><h2 class="titre-sources">Sources</h2></summary>
    <ul class="sources">
      <li><span class="quoi">Questions et positions</span><a href="https://monvote2027.fr" target="_blank" rel="noopener noreferrer">MonVote2027</a><span class="detail">Données du {dateCourte(meta.date_import)}</span></li>
      <li><span class="quoi">Explications « De quoi parle-t-on ? »</span><a href="#methode">{redaction.auteur}</a><span class="detail">vérifiées le {dateCourte(redaction.date)}, sources sous chaque texte</span></li>
      {#if !enSilence}
      <li><span class="quoi">Candidats proposés d'office</span><a href={selection.url} target="_blank" rel="noopener noreferrer">{selection.nom}</a><span class="detail">moyenne des sondages au {dateCourte(selection.date)}</span></li>
      {/if}
      <li><span class="quoi">Portraits</span><a href="#a-propos">Wikimedia Commons</a><span class="detail">auteurs crédités dans « À propos »</span></li>
      <li><span class="quoi">Idée originale</span><a href="https://www.tiktok.com/@4deux_93/video/7688815863260024097" target="_blank" rel="noopener noreferrer">Vidéo de @4deux_93</a><span class="detail">la métaphore des bus</span></li>
    </ul>
    </details>

    <nav aria-label="Informations">
      {#each Object.entries(PAGES) as [ancre, { titre }]}<a href="#{ancre}">{titre}</a>{/each}
    </nav>
  </div>
</footer>

<style>
  .bandeau { background: var(--marque); color: #fff; position: relative; z-index: 3; }
  .bandeau .interieur { max-width: 1080px; margin: 0 auto; padding: 8px 16px; display: flex; align-items: center; min-height: 64px; }
  /* Logo : le car de luxe et le nom ; tout le bloc ramène à l'accueil. */
  .logo { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; color: #fff; text-decoration: none; border-radius: 10px; }
  .logo svg { width: 74px; height: auto; flex: none; margin-left: -8px; }
  .marque { font-family: var(--titre); font-size: 31px; font-weight: 850; line-height: 1; }
  .marque span { color: var(--jaune); }
  @media (hover: hover) and (pointer: fine) { .logo:hover svg { transform: translateX(5px); } }
  .logo svg { transition: transform 0.25s var(--sortie); }
  .logo:focus-visible { outline: 3px solid var(--jaune); outline-offset: 3px; }
  .revenir { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 700; }
  /* Pied de page : bleu nuit comme l'en-tête, ne change pas en mode sombre. */
  .pied { background: var(--marque); color: #dbe3ee; }
  .pied .interieur { max-width: 1080px; margin: 0 auto; padding: 32px 16px 36px; }
  .signature { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 18px; margin: 0 0 16px; }
  .signature .marque { color: #fff; }
  .devise { font-size: 16px; line-height: 1.45; }
  .bloc-sources summary { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: #fff; }
  .bloc-sources summary::after { content: ""; width: 9px; height: 9px; border: solid currentColor; border-width: 0 2.5px 2.5px 0; transform: translateY(-3px) rotate(45deg); transition: transform 0.2s var(--sortie); }
  .bloc-sources[open] summary::after { transform: translateY(2px) rotate(225deg); }
  .titre-sources { margin: 0; font-size: 26px; }
  .sources { list-style: none; padding: 0; margin: 8px 0 20px; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px 32px; }
  .sources li { display: grid; gap: 1px; align-content: start; }
  .quoi, .detail { font-size: 15px; color: #b9c6d8; line-height: 1.4; text-wrap: balance; }
  .sources a { color: #fff; font-weight: 750; text-decoration-color: var(--jaune); }
  .pied nav { display: flex; flex-wrap: wrap; gap: 4px 24px; padding-top: 14px; border-top: 1px solid #2a3f60; }
  .pied nav a { display: inline-flex; align-items: center; min-height: 44px; color: #fff; font-weight: 650; font-size: 16px; text-decoration-color: transparent; }
  @media (hover: hover) and (pointer: fine) { .pied nav a:hover { text-decoration-color: var(--jaune); } }
  .pied a:focus-visible, .pied summary:focus-visible { outline: 3px solid var(--jaune); outline-offset: 2px; }
  :global(main h1:focus) { outline: none; }
  .tour { display: inline-block; background: var(--jaune); color: var(--marque); font-weight: 800; padding: 4px 12px; border-radius: 8px; margin: 0 0 10px; }
  /* Téléphone : au-dessus des questions, la rue monte jusqu'à l'en-tête ; le nom se pose dans son ciel. */
  @media (max-width: 859px), (max-height: 500px) and (min-width: 600px) and (max-width: 1000px) { .tour.ciel { position: absolute; z-index: 1; margin-top: 12px; } }
</style>
