<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { innerWidth as largeurEcran } from "svelte/reactivity/window";
  import Carte, { type Pieton } from "../lib/Carte.svelte";
  import { tirageCrypto } from "../lib/aleatoire";
  import { animer, doux, freine, mouvementReduit } from "../lib/animation";
  import { classer, R0, trajet, type Reponse } from "../lib/calcul";
  import { ajuster, cadrer, entre, zoomer, type Vue } from "../lib/camera";
  import { candidats, grandTheme, positions, questions } from "../lib/donnees";
  import { etiquettesPour } from "../lib/etiquettesCarte";
  import type { Niveau } from "../lib/niveaux";
  import { distanceA } from "../lib/retroviseur";
  import { questionsPourAffiner } from "../lib/affiner";
  import { melanger } from "../lib/aleatoire";
  import { rejeu, reveler } from "../lib/revelation";
  import { aPied, GARE, lignes, MAISON, positionBus, px } from "../lib/ville";
  import Diaporama from "./Diaporama.svelte";
  import Grattage from "./Grattage.svelte";
  import Explication from "./Explication.svelte";
  import Priorites from "./Priorites.svelte";
  import Resultats from "./Resultats.svelte";
  import Retroviseur from "./Retroviseur.svelte";

  let { bacs, reponses, ordre, dejaVu = false, onVu, onRecommencer, onAffiner }: {
    bacs: Record<string, Niveau>;
    reponses: Record<string, Reponse>;
    ordre: string[];
    /** À deux : ce trajet a déjà été regardé, on arrive directement au récap. */
    dejaVu?: boolean;
    /** Prévient que le récap est atteint. */
    onVu?: () => void;
    onRecommencer: () => void;
    /** Reçoit les 10 questions choisies pour départager les bus les plus proches. */
    onAffiner?: (ids: string[]) => void;
  } = $props();

  // Sur mobile, cadre en portrait qui suit les bus ; sur grand écran, toute la ville d'un coup d'œil.
  const PORTRAIT = matchMedia("(max-width: 600px)").matches;
  let taille = $state({ l: 0, h: 0 });
  const ratio = $derived(taille.l && taille.h ? taille.l / taille.h : PORTRAIT ? 0.9 : 1.7);
  const MIN_ZOOM = PORTRAIT ? 380 : 620;
  const MIN_SUIVI = PORTRAIT ? 440 : 620;
  const TAILLE_BUS = PORTRAIT ? 0.5 : 0.46;
  /** Grossissement des pancartes « gare » et « chez toi ». */
  const REPERE = PORTRAIT ? 0.7 : 0.85;
  const LIGNES = lignes(candidats.map(c => c.id));   // toujours tous les candidats : chacun garde sa ligne
  const parId = new Map(questions.map(q => [q.id, q]));

  const r = untrack(() => rejeu(ordre, reponses, parId));
  const mesBus = untrack(() => candidats.filter(c => c.id in bacs));
  // Tirés une fois pour toutes : ni le départage des ex-aequo ni la métaphore ne changent quand on modifie ses priorités.
  const CLES = new Map(candidats.map(c => [c.id, tirageCrypto()]));
  const GRAINE_METAPHORE = tirageCrypto();

  // « Ce qui compte pour toi » : jusqu'à 3 grands thèmes dont les questions comptent double.
  const THEMES = [...new Set(r.ordre.map(q => grandTheme(parId.get(q)!)))];
  const MAX_PRIORITES = 3;
  let prioritaires = $state<string[]>([]);

  const calcul = $derived.by(() => {
    const poids = (q: string) => (prioritaires.includes(grandTheme(parId.get(q)!)) ? 2 : 1);
    let i = 0;
    const tous = classer(candidats, c => trajet(r.ordre, reponses, positions[c.id] ?? {}, poids), () => CLES.get(candidats[i++]!.id)!);
    const classement = tous.filter(c => c.candidat.id in bacs);
    const autre = tous.find(c => !(c.candidat.id in bacs));
    const horsSelection = autre && autre.trajet.arrets < classement[0]!.trajet.arrets ? autre : undefined;
    return { classement, revelation: reveler(classement, bacs, () => GRAINE_METAPHORE), horsSelection };
  });
  const classement = $derived(calcul.classement);
  const revelation = $derived(calcul.revelation);
  const horsSelection = $derived(calcul.horsSelection);
  const trajets = $derived(new Map(classement.map(c => [c.candidat.id, c.trajet])));
  const enAvant = $derived(new Set(revelation.focus.map(f => f.candidat.id)));
  const voies = new Map(mesBus.map((c, i) => [c.id, ((i % 5) - 2) * 3.4]));
  const ligneDe = (id: string) => LIGNES[id]!;
  const voie = (id: string) => voies.get(id)!;

  let distances = $state<Record<string, number>>(Object.fromEntries(mesBus.map(c => [c.id, R0])));
  let vue = $state<Vue>(cadrer([px(MAISON)[0] + 110, px(GARE)[0]], [px(MAISON)[1], px(GARE)[1]], 70, MIN_SUIVI, PORTRAIT ? 0.8 : 1.7));
  /** Le dernier cadrage automatique : ta maison et tes bus, avec leurs pastilles. */
  let visee: Vue | null = null;
  /** Où va la caméra, tant qu'elle voyage. */
  let but = $state<Vue | null>(null);
  /** Quelqu'un déplace ou zoome la carte à la main. */
  let geste = $state(false);
  const parPixel = (v: Vue) => v[2] / (taille.l || 1000);
  const vueReelle = $derived(ajuster(vue, taille.l, taille.h));
  /** Unités du plan par pixel d'écran : les pastilles gardent toujours la même taille à l'écran. */
  const unite = $derived(parPixel(vueReelle));
  // Le cadre où ranger les pastilles : ce qu'on voit, ou ce qu'on verra quand la caméra sera arrivée.
  // Pendant un geste, on n'y touche pas : elles suivent leur bus au lieu de sauter d'une place à l'autre.
  let range: Vue = [0, 0, 1, 1];
  const cadre = $derived(geste ? range : (range = but ?? vueReelle));
  // grattage : la révélation en plein écran ; diapo : le bilan pas à pas dans la fenêtre de la carte ; fin : carte libre et page récap.
  let phase = $state<"pret" | "route" | "grattage" | "diapo" | "fin">("pret");
  const arrive = $derived(phase === "diapo" || phase === "fin");
  let statut = $state("Tous les bus attendent à la gare.");
  let selectionne = $state<string | null>(null);
  // Après l'arrivée, la peinture est grattée : chaque bus prend l'apparence de ce qu'il vaut vraiment pour toi.
  let gratte = $state(false);
  let aGratter = $state(false);
  let passer = false;
  /** Écran quitté : plus rien ne doit bouger (ni faire défiler la page). */
  let demonte = false;
  // Rétroviseur : null = position finale ; k = rejouer l'état après la k-ième étape (0 = départ).
  let curseur = $state<number | null>(null);
  let enMouvement = $state(false);
  const NB_ETAPES = r.passages.length;
  const arreter = () => passer || demonte;

  const bus = $derived(mesBus.map(c => ({
    id: c.id, niveau: gratte ? revelation.peinture[c.id] ?? "bof" : bacs[c.id] ?? "inconnu", ligne: ligneDe(c.id), d: distances[c.id]!,
    voie: voie(c.id), attenue: arrive && !enAvant.has(c.id),
    effet: !gratte || phase === "route" ? undefined : c.id === revelation.meilleur.candidat.id ? "brille" as const : revelation.peinture[c.id] === "jamais" ? "panne" as const : undefined,
  })));

  // À l'arrivée : étiquettes et trajet à pied pour les bus mis en avant, plus celui que tu as touché.
  const montres = $derived(!arrive || enMouvement || (curseur !== null && curseur < NB_ETAPES) ? [] : classement.filter(c => enAvant.has(c.candidat.id) || c.candidat.id === selectionne));
  const pietons = $derived<Pieton[]>(montres.map(c => ({
    id: c.candidat.id, points: aPied(ligneDe(c.candidat.id), c.trajet.distance), accent: c === revelation.meilleur,
  })));
  const etiquettes = $derived(etiquettesPour(montres, ligneDe, voie, revelation.meilleur.candidat.id, parPixel(cadre), (largeurEcran.current ?? 0) <= 600, cadre, phase === "fin" ? { l: 66, h: 174 } : null));

  /** Déplace tous les bus vers des distances cibles, en douceur. */
  let dernierDeplacement = 0;
  async function deplacer(cible: (id: string) => number, ms: number, chaqueImage?: () => void) {
    const depart = { ...distances }, n = ++dernierDeplacement;
    await animer(ms, t => {
      if (n !== dernierDeplacement) return;   // un déplacement plus récent a pris le relais
      for (const c of mesBus) distances[c.id] = depart[c.id]! + (cible(c.id) - depart[c.id]!) * t;
      chaqueImage?.();
    }, arreter);
  }

  async function partir() {
    phase = "route";
    const duree = r.passages.length > 20 ? 1100 : 380;
    for (const p of r.passages) {
      if (arreter()) break;
      statut = p.libelle;
      await deplacer(id => trajets.get(id)!.etapes[p.index] ?? R0, duree, () => suivre());
    }
    if (demonte) return;
    for (const c of mesBus) distances[c.id] = trajets.get(c.id)!.distance;
    passer = false;
    statut = "";
    phase = "grattage";
    // Une respiration, le temps de voir où les bus se sont arrêtés, puis le plein écran s'ouvre.
    if (!mouvementReduit()) await new Promise(f => setTimeout(f, 900));
    if (!demonte) aGratter = true;
  }

  let plan: HTMLElement | undefined = $state();
  /** Où se trouve, à l'écran, un point du plan (ramené au bord de la fenêtre s'il en sort). */
  function aLEcran([x, y]: readonly [number, number]) {
    const r = plan!.getBoundingClientRect(), v = vueReelle, borne = (n: number, max: number) => Math.max(0, Math.min(max, n));
    return { x: borne(r.left + ((x - v[0]) / v[2]) * r.width, innerWidth), y: borne(r.top + ((y - v[1]) / v[3]) * r.height, innerHeight) };
  }
  /** Le grattage s'ouvre depuis ta maison ; quand on le revoit, depuis le bouton. */
  let origine = $state(() => aLEcran(px(MAISON)));

  /**
   * Tout est gratté (ou passé) : sous le plein écran encore fermé, la suite s'installe d'un coup. Chaque bus prend sa vraie peinture
   * sur la carte, qui se recadre. Rend l'endroit où se refermer : le bus qui s'arrête le plus près.
   */
  async function installer(suite: "diapo" | "fin") {
    if (suite === "fin") libererCarte(); else { gratte = true; phase = "diapo"; }
    await tick();
    document.querySelector(suite === "fin" ? "#titre-recap" : ".carte")?.scrollIntoView({ block: "start" });
    await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));   // la carte a pris sa nouvelle taille
    await recentrer(0);
    const { candidat, trajet: t } = revelation.meilleur, p = positionBus(ligneDe(candidat.id), t.distance, voie(candidat.id));
    return aLEcran([p.x, p.y]);
  }
  async function grattageFerme() {
    aGratter = false;
    await tick();
    document.getElementById(phase === "fin" ? "titre-recap" : "titre-diapo")?.focus({ preventScroll: true });
  }

  /** Depuis le récap : on repeint les bus et on rejoue toute la révélation. */
  function revoir(ev: MouseEvent) {
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect(), o = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    origine = () => o;
    aGratter = true;
  }
  /** Le plein écran couvre tout : la page peut repasser à « avant la révélation ». */
  function couvert() {
    selectionne = null;
    if (curseur !== null) { rejouer(NB_ETAPES); curseur = null; }
    gratte = false;
    phase = "grattage";
  }

  /** Fin du diaporama : la carte devient libre et la page récap s'affiche. */
  async function terminer() {
    libererCarte();
    await tick();
    const recap = document.getElementById("titre-recap");
    recap?.focus({ preventScroll: true });
    recap?.scrollIntoView({ behavior: mouvementReduit() ? "auto" : "smooth", block: "start" });
    await recentrer();
  }

  function libererCarte() {
    gratte = true;
    phase = "fin";
    onVu?.();
    statut = matchMedia("(pointer: coarse)").matches
      ? "Chaque bus montre ce qu'il vaut vraiment pour toi. Deux doigts pour déplacer la carte, touche un bus pour savoir pourquoi il s'arrête là."
      : "Chaque bus montre ce qu'il vaut vraiment pour toi. Fais glisser la carte et clique sur un bus pour savoir pourquoi il s'arrête là.";
  }

  /** Caméra : cadre la maison, la gare et tous les bus, en suivant doucement leur progression. */
  function suivre(lissage = 0.12) {
    const pts = [[px(MAISON)[0] + 110, px(MAISON)[1]] as [number, number], px(GARE), ...mesBus.map(c => {
      const p = positionBus(ligneDe(c.id), distances[c.id]!, 0);
      return [p.x, p.y] as [number, number];
    })];
    vue = entre(vue, cadrer(pts.map(p => p[0]), pts.map(p => p[1]), 70, MIN_SUIVI, ratio), lissage);
  }

  /** Emmène la caméra jusqu'à `vers`, en douceur. Un autre voyage ou un geste sur la carte prend le relais. */
  let voyages = 0;
  async function voyager(vers: Vue, ms: number, courbe = doux) {
    const de = vueReelle, n = ++voyages;
    geste = false;
    but = vers;
    await animer(ms, t => {
      if (n !== voyages) return;
      if (geste) { voyages++; but = null; } else vue = entre(de, vers, t);
    }, arreter, courbe);
    if (n === voyages) but = null;
  }

  /** Boutons + et − : plusieurs appuis rapides s'ajoutent. */
  const grossir = (f: number) => voyager(zoomer(but ?? vueReelle, f, ratio), 260, freine);

  /** Recadre sur ta maison et tes bus à l'arrivée (plus la gare et là où ils en sont, si on rejoue le trajet) ; les pastilles se rangent dans ce cadre. */
  async function recentrer(ms = aGratter ? 0 : 900) {
    const [mx, my] = px(MAISON);
    const pts = mesBus.flatMap(c => [trajets.get(c.id)!.distance, ...(curseur === null ? [] : [R0, distances[c.id]!])].map(d => positionBus(ligneDe(c.id), d, 0)));
    let vers = vue, droite = 120;
    // La pancarte « chez toi » garde sa taille à l'écran : plus le cadre est large, plus il lui faut de place à droite.
    for (let i = 0; i < 3; i++) {
      vers = ajuster(cadrer([mx - 40, mx + droite, ...pts.flatMap(p => [p.x - 60, p.x + 60])], [my - 110, my + 60, ...pts.flatMap(p => [p.y - 90, p.y + 90])], 20, MIN_ZOOM, ratio), taille.l, taille.h);
      const u = parPixel(vers);
      droite = Math.max(120, 44 + 45 * REPERE * Math.max(1, u) + 12 * u);
    }
    visee = vers;
    await voyager(vers, ms);
  }

  /** Après un changement de priorités : les bus glissent vers leurs nouvelles positions. */
  let carteMontree = false;
  async function glisser() {
    // Au premier changement, on remonte à la carte pour voir les bus bouger (une seule fois, pour ne pas gêner ensuite).
    if (!carteMontree) {
      carteMontree = true;
      document.querySelector(".carte")?.scrollIntoView({ behavior: mouvementReduit() ? "auto" : "smooth", block: "start" });
    }
    curseur = null;
    enMouvement = true;
    const n = dernierDeplacement + 1;
    recentrer(700);
    await deplacer(id => trajets.get(id)!.distance, 700);
    if (n === dernierDeplacement) enMouvement = false;
  }

  function rejouer(k: number) {
    const debut = curseur === null;
    curseur = Math.max(0, Math.min(NB_ETAPES, k));
    for (const c of mesBus) distances[c.id] = distanceA(trajets.get(c.id)!, r.passages, curseur);
    if (debut) recentrer();   // la gare n'est pas toujours dans le cadre de l'arrivée
  }

  // Questions pas encore posées (ni répondues ni passées).
  const restantes = untrack(() => questions.filter(q => !(q.id in reponses)).map(q => q.id));

  /** 10 questions là où les 3 bus les plus proches divergent le plus, ou toutes les restantes (mélangées). */
  function affiner(mode: "cible" | "tout") {
    onAffiner?.(mode === "tout"
      ? melanger(restantes)
      : questionsPourAffiner(Object.keys(reponses), classement.slice(0, 3).map(c => c.candidat.id), positions, questions));
  }

  /** Touché sur la carte ou « Pourquoi ? » dans le tableau. */
  async function choisir(id: string) {
    selectionne = id;
    await tick();
    document.getElementById("titre-explication")?.scrollIntoView({ behavior: mouvementReduit() ? "auto" : "smooth", block: "nearest" });
  }

  const choisi = $derived(selectionne ? classement.find(c => c.candidat.id === selectionne) : undefined);

  // Le diaporama change la taille de la carte d'une étape à l'autre : on recadre.
  $effect(() => {
    const { l, h } = taille;
    if (but) return;
    untrack(() => {
      if (!l || !visee || Math.abs(l / h - visee[2] / visee[3]) < 0.02) return;
      recentrer();
    });
  });

  onMount(() => {
    if (dejaVu) {
      for (const c of mesBus) distances[c.id] = trajets.get(c.id)!.distance;
      libererCarte();
      tick().then(() => recentrer());
    }
    const minuteur = dejaVu ? undefined : setTimeout(partir, 600);
    return () => { demonte = true; clearTimeout(minuteur); };
  });
</script>

<h1 tabindex="-1">{phase === "pret" || phase === "route" ? "Le grand départ" : "Arrivée !"}</h1>
<div class="carte" class:diapo={phase === "diapo"} class:fin={phase === "fin"}>
  <div class="plan" bind:this={plan}>
    <Carte {bus} bind:vue bind:taille {pietons} {etiquettes} {unite} bind:geste couverte={aGratter} interactive={phase === "fin"} {selectionne} onChoisir={choisir} tailleBus={TAILLE_BUS} repere={REPERE} />
    {#if phase === "fin"}
      <div class="commandes">
        <button onclick={() => grossir(0.7)} aria-label="Zoomer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>
        <button onclick={() => grossir(1.4)} aria-label="Dézoomer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>
        <button onclick={() => recentrer()} aria-label="Recentrer sur chez toi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z" /></svg></button>
      </div>
    {/if}
    {#if phase === "pret" || phase === "route"}
      <div class="annonce">
        <span aria-live="polite">{statut}</span>
        {#if phase === "route"}<button onclick={() => (passer = true)}>Passer l'animation</button>{/if}
      </div>
    {/if}
  </div>
  {#if phase === "diapo"}
    <Diaporama {revelation} {bacs} onFin={terminer} />
  {/if}
</div>
{#if aGratter}<Grattage {revelation} {bacs} {origine} onOuvert={couvert} onFin={() => installer("diapo")} onPasser={() => installer("fin")} onFerme={grattageFerme} />{/if}
{#if phase === "fin"}<p class="statut discret" aria-live="polite">{statut}</p>{/if}
{#if phase === "fin"}
  <!-- Juste sous la carte : le rétroviseur rejoue le trajet sur la carte elle-même. -->
  <details class="outil">
    <summary>Revoir le trajet question par question</summary>
    <Retroviseur bind:curseur passages={r.passages} ordre={r.ordre} {reponses} {trajets} bus={mesBus} {parId} onRejouer={rejouer} />
  </details>
{/if}

{#if choisi}
  <Explication candidat={choisi.candidat} trajet={choisi.trajet} bac={bacs[choisi.candidat.id] ?? "inconnu"} apres={revelation.peinture[choisi.candidat.id] ?? "bof"}
    ordre={r.ordre} {reponses} positions={positions[choisi.candidat.id] ?? {}} onFermer={() => (selectionne = null)} />
{/if}

{#if phase === "fin"}
  <Resultats {revelation} {classement} {bacs} {horsSelection} onPourquoi={choisir} {onRecommencer} onRevoir={revoir}
    onAffiner={onAffiner ? affiner : undefined} restantes={restantes.length}>
    {#snippet outils()}
    <details class="outil">
      <summary>Certains sujets comptent plus pour toi ?</summary>
      <Priorites themes={THEMES} bind:prioritaires max={MAX_PRIORITES} onChange={glisser} />
    </details>
    {/snippet}
  </Resultats>
{/if}

<style>
  /* La ville prend toute la largeur ; à l'arrivée, le diaporama s'ouvre à côté (grand écran) ou dessous (téléphone). */
  h1 { font-size: clamp(32px, 6vw, 46px); margin: 0 0 10px; }
  .carte { position: relative; overflow: hidden; border-radius: 20px; background: var(--carte); box-shadow: var(--ombre); scroll-margin-top: 8px; }
  .plan { position: relative; height: min(68svh, 640px); min-height: 380px; }
  .commandes { position: absolute; right: 12px; top: 12px; display: grid; gap: 6px; }
  .commandes button { width: 48px; min-height: 48px; padding: 0; display: grid; place-items: center; background: #fff; border-color: #fff; color: var(--marque); box-shadow: 0 2px 8px rgb(11 31 58 / 0.25); }
  .commandes svg { width: 24px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  /* L'annonce de bord : la question qui fait bouger les bus. */
  .annonce { position: absolute; left: 12px; right: 12px; bottom: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 64px; padding: 8px 8px 8px 18px; border-radius: 14px; background: #071426; color: #fff; font-weight: 700; line-height: 1.3; }
  .annonce button { flex: none; background: transparent; color: var(--jaune); border-color: #3a4d6b; font-size: 16px; padding-inline: 14px; }
  @media (max-width: 380px) { .annonce { gap: 8px; padding-left: 14px; font-size: 17px; text-wrap: balance; } }
  .statut { margin: 10px 0 16px; }
  @media (max-width: 859px) {
    .carte { margin-inline: -16px; border-radius: 0; }
    .plan { height: 62svh; min-height: 340px; }
    .carte.diapo .plan { height: 40svh; min-height: 250px; }
  }
  @media (min-width: 860px) {
    .carte.diapo { display: grid; grid-template-columns: minmax(0, 1fr) 480px; }
    .carte.diapo .plan { height: auto; min-height: min(76svh, 660px); }
  }
  /* Outils repliés de la page récap : ils ne s'ouvrent que si on en a envie. */
  .outil { border-radius: var(--rayon); margin: 0 0 10px; background: var(--carte); }
  .outil summary { min-height: 56px; padding: 15px 18px; font-weight: 700; }
  .outil :global(.boite) { margin: 0; padding-top: 4px; }
</style>
