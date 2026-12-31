<script lang="ts">
  import { onMount, tick } from "svelte";
  import { animer, freine, mouvementReduit } from "../lib/animation";
  import Bus from "../lib/Bus.svelte";
  import BusAnime from "../lib/BusAnime.svelte";
  import type { Classe } from "../lib/calcul";
  import CarteAGratter from "../lib/CarteAGratter.svelte";
  import type { Candidat } from "../lib/donnees";
  import Icone from "../lib/Icone.svelte";
  import { BAC, type Niveau } from "../lib/niveaux";
  import { aspiration, battement, copeaux, eclaboussures, eclats, etincelles, fuite, jackpot, nuage, Particules, rideau } from "../lib/particules";
  import Photo from "../lib/Photo.svelte";
  import { effet, favori, majuscule, sarrete, type Revelation } from "../lib/revelation";
  import { activerSon, sons, vibrer } from "../lib/sons";

  interface Point { x: number; y: number }
  /**
   * Le grand moment, en plein écran : on gratte d'abord son favori s'il s'est arrêté plus loin (il se couvre de boue
   * ou cale dans la poussière, selon ce qu'il a perdu), puis le bus qui s'arrête le plus près (jackpot).
   * La fête ne ment pas : elle n'a lieu que si ce bus te rapproche vraiment. Mêmes règles et mêmes effets pour tous les candidats.
   *
   * Le plein écran s'ouvre et se referme en rond, comme au cinéma, autour d'un point de la carte : la suite se prépare dessous.
   */
  let { revelation, bacs, origine, onOuvert, onFin, onPasser, onFerme }: {
    revelation: Revelation; bacs: Record<string, Niveau>;
    /** D'où part l'ouverture, à l'écran. */
    origine: () => Point;
    /** Le plein écran couvre tout : dessous, la page peut changer sans que ça se voie. */
    onOuvert?: () => void;
    /** Tout est gratté : prépare la suite, et rend le point où se refermer. */
    onFin: () => Promise<Point>;
    /** Droit au récap : pareil. */
    onPasser: () => Promise<Point>;
    /** C'est refermé. */
    onFerme: () => void;
  } = $props();

  type Genre = "boue" | "poussiere" | "calme" | "jackpot";
  interface Manche { c: Classe<Candidat>; genre: Genre; question: string; indice: string; verdict: string; mystere: boolean }

  const avantDe = (c: Classe<Candidat>) => bacs[c.candidat.id] ?? "inconnu";
  const apresDe = (c: Classe<Candidat>) => revelation.peinture[c.candidat.id] ?? "bof";
  const manches: Manche[] = (() => {
    const { decu, meilleur, inseparables, rapproche, intuition } = revelation, l: Manche[] = [];
    if (decu) {
      const e = effet(avantDe(decu), apresDe(decu));
      l.push({ c: decu, genre: e === "panne" ? "boue" : e === "cale" ? "poussiere" : "calme", mystere: false, question: `${majuscule(favori(revelation, "ton"))}…`,
        indice: "Que cache la peinture de son bus ?", verdict: e === "panne" ? "Aïe, la déception !" : e === "cale" ? "Ce bus a calé en route" : "Pas le plus proche" });
    }
    const b = avantDe(meilleur);
    l.push(inseparables
      ? { c: meilleur, genre: "calme", mystere: true, question: "Alors, quel bus ?", indice: "Gratte pour le savoir.", verdict: "Égalité parfaite" }
      : { c: meilleur, genre: rapproche ? "jackpot" : "calme", mystere: true, question: `${decu ? "Et le" : "Le"} bus qui s'arrête le plus près de chez toi ?`,
          indice: b === "inconnu" ? "Indice : tu ne le connaissais pas." : `Indice : il était dans ton bac « ${BAC[b]} ».`,
          verdict: !rapproche ? "Le moins loin de chez toi" : intuition ? "Tu avais vu juste !" : ["pas", "jamais", "bof", "inconnu"].includes(b) ? "La surprise !" : "Le voilà !" });
    return l;
  })();

  let numero = $state(0);
  const m = $derived(manches[numero]!);
  const derniere = $derived(numero === manches.length - 1);
  /** couvert : à gratter ; tension : la peinture est partie, ça monte ; suspens : tout s'arrête ; revele : le verdict est là ; depart : au suivant. */
  let etat = $state<"couvert" | "tension" | "suspens" | "revele" | "depart">("couvert");
  /** Le bus d'arrivée est en place (sous la boue, dans la poussière ou dans l'éclair). */
  let change = $state(false);
  let part = $state(0);
  let penche = $state(0);
  let compte = $state(0);
  let son = $state(false);

  let boite: HTMLDialogElement | undefined = $state();
  let toile: HTMLCanvasElement | undefined = $state();
  let scene: HTMLElement | undefined = $state();
  let carte: ReturnType<typeof CarteAGratter> | undefined = $state();
  let titre: HTMLElement | undefined = $state();
  let p: Particules | undefined;
  /** On est parti, ou on s'en va : plus rien ne doit se déclencher. */
  let fini = false;
  const attendre = (ms: number) => new Promise<void>(f => setTimeout(f, mouvementReduit() ? 0 : ms));

  /** L'iris de cinéma. En se refermant, il marque un temps autour du bus avant de disparaître. */
  async function iris(o: Point, ouvrir: boolean) {
    if (mouvementReduit()) return;
    const rond = (r: number) => `circle(${r}px at ${o.x}px ${o.y}px)`, tout = Math.hypot(Math.max(o.x, innerWidth - o.x), Math.max(o.y, innerHeight - o.y));
    // Mêmes courbes que --traverse et --sortie.
    const [images, reglages]: [Keyframe[], KeyframeAnimationOptions] = ouvrir
      ? [[{ clipPath: rond(0) }, { clipPath: rond(tout) }], { duration: 560, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "backwards" }]
      : [[{ clipPath: rond(tout), easing: "cubic-bezier(0.23, 1, 0.32, 1)" }, { clipPath: rond(58), offset: 0.78, easing: "ease-in" }, { clipPath: rond(0) }], { duration: 700, fill: "forwards" }];
    await boite!.animate(images, reglages).finished.catch(() => undefined);
  }

  let parcours: HTMLElement | null = null, dejaOuvert = false;
  function montrer() {
    if (boite!.open || fini) return;
    // La barre de défilement disparaît : sans cette marge, la page se décalerait sous le rideau.
    document.body.style.paddingRight = `${innerWidth - document.documentElement.clientWidth}px`;
    const o = origine();
    boite!.showModal();
    titre?.focus();
    p?.ajuster();
    if (dejaOuvert) return;
    dejaOuvert = true;
    iris(o, true).then(() => { if (!fini) onOuvert?.(); });
  }
  function cacher() { document.body.style.paddingRight = ""; boite?.close(); }

  onMount(() => {
    if (!mouvementReduit()) p = new Particules(toile!);
    const taille = () => p?.ajuster();
    window.addEventListener("resize", taille);
    // Une page annexe (« Confidentialité »…) masque le parcours : ouverte sans être visible, cette fenêtre bloquerait tout le site.
    parcours = boite!.closest<HTMLElement>("#parcours");
    const suivre = () => (parcours?.hidden ? cacher() : montrer()), guet = new MutationObserver(suivre);
    if (parcours) guet.observe(parcours, { attributes: true, attributeFilter: ["hidden"] });
    suivre();
    // La lumière continue de filtrer par les trous, même quand le doigt s'arrête.
    const lueur = setInterval(() => { if (trous.length && etat === "couvert" && m.mystere) eclairer(trous[Math.floor(Math.random() * trous.length)]!); }, 110);
    return () => { fini = true; guet.disconnect(); clearInterval(lueur); p?.arreter(); activerSon(false); window.removeEventListener("resize", taille); document.body.style.paddingRight = ""; };
  });

  /** On s'en va : la suite s'installe dessous, puis l'iris se referme dessus. */
  let sort = false;
  async function sortir(suite: () => Promise<Point>) {
    if (sort || (parcours?.hidden && !boite?.open)) return;
    sort = fini = true;
    const o = await suite();
    if (boite?.open) await iris(o, false);
    onFerme();
  }

  let trous: Point[] = [], dernierBruit = 0;
  const eclairer = (t: Point) => p?.ajouter(fuite(t.x, t.y, scene!.getBoundingClientRect()));
  function frotte(x: number, y: number, vx: number, vy: number, k: number) {
    const borne = (v: number) => Math.max(-900, Math.min(900, v)), t = performance.now();
    part = k;
    penche = borne(vx) / 600;
    p?.ajouter(...copeaux(x, y, borne(vx), borne(vy)));
    if (t - dernierBruit < 65) return;
    dernierBruit = t;
    trous.push({ x, y });
    if (m.mystere) eclairer({ x, y });
    sons.gratter(); vibrer(8);
  }

  /** Avant le jackpot : des battements de cœur de plus en plus serrés (en secondes), puis un temps d'arrêt dans le noir. */
  const BATTEMENTS = [0.12, 0.44, 0.7, 0.9, 1.05, 1.16, 1.25], MONTEE = 1.32, SILENCE = 0.24;
  async function suspense(r: DOMRect, x: number, y: number) {
    if (mouvementReduit()) return;
    p?.ajouter(...aspiration(x, y, Math.max(r.width, 420) * 0.8, MONTEE));
    const bus = scene!.querySelector(".bus")!;
    BATTEMENTS.forEach((s, i) => setTimeout(() => {
      if (fini) return;
      const k = i / (BATTEMENTS.length - 1);
      p?.ajouter(battement(x, y, k));
      bus.animate([{ transform: "scale(1)" }, { transform: `scale(${1.05 + 0.1 * k})`, offset: 0.3 }, { transform: "scale(1)" }], { duration: 210, easing: "ease-out" });
      sons.battre(k); vibrer(12 + Math.round(28 * k));
    }, s * 1000));
    await attendre(MONTEE * 1000);
    if (fini) return;
    etat = "suspens";
    await attendre(SILENCE * 1000);
  }

  async function gratte(reste: HTMLCanvasElement) {
    const r = scene!.getBoundingClientRect(), { genre, c } = m, x = r.left + r.width / 2, y = r.top + r.height * 0.55, chute = genre === "boue" || genre === "poussiere";
    etat = "tension";
    trous = []; penche = 0;
    p?.ajouter(...eclats(reste, r));
    sons.eclater();
    if (genre === "jackpot") {
      await suspense(r, x, y);
      if (fini) return;
      p?.ajouter(...jackpot(x, y, innerWidth, innerHeight));
      sons.jackpot(); vibrer([200, 60, 80, 40, 80]);
      change = true;
    } else if (chute) {
      // Il se montre d'abord sous son meilleur jour…
      p?.ajouter(...etincelles(r)); sons.fier();
      await attendre(780);
      if (fini) return;
      if (genre === "boue") {
        sons.boue();
        if (p) await new Promise<void>(f => p!.poser(rideau(innerWidth, innerHeight, r.top + r.height * 0.3, () => { p?.ajouter(...eclaboussures(r)); vibrer([30, 40, 180]); }, f)));
        if (fini) return;
        change = true;
        await attendre(560);   // le temps que la boue s'écoule
      } else {
        p?.ajouter(...nuage(r)); sons.tousser(); vibrer([60, 60, 60]);
        await attendre(260);
        change = true;
      }
    } else { await attendre(250); change = true; }
    if (fini) return;
    etat = "revele";
    // Le compteur d'arrêts roule jusqu'au résultat : il descend vers chez toi, ou il s'en éloigne.
    const n = c.trajet.arrets, de = chute ? 0 : 20;
    compte = de;
    if (genre !== "calme") await attendre(320);
    await animer(genre === "calme" ? 0 : 800, t => { compte = Math.round(de + (n - de) * t); }, () => fini, freine);
  }

  async function avancer() {
    if (etat === "couvert") { carte?.gratterSeule(); return; }
    if (etat !== "revele") return;
    if (derniere) { sortir(onFin); return; }
    etat = "depart";
    await attendre(170);
    p?.arreter();
    numero++;
    etat = "couvert"; change = false; part = 0; compte = 0;
    await tick();
    titre?.focus();
  }

  const nom = $derived(revelation.inseparables ? "Tous tes bus" : m.c.candidat.nom);
  const phrase = $derived(revelation.inseparables ? `Tous tes bus : ${m.c.trajet.arrets} arrêts` : `${nom} ${sarrete(m.c.trajet.arrets)}`);
  const bouton = $derived(etat !== "revele" && etat !== "depart" ? "Gratter la peinture" : derniere ? "Voir toutes les arrivées" : "Au bus suivant");
</script>

<dialog bind:this={boite} class="grattage {etat} {m.genre}" class:change class:premiere={numero === 0} aria-labelledby="titre-grattage"
  oncancel={e => { e.preventDefault(); sortir(onPasser); }} onclose={() => { if (!boite?.open) sortir(onPasser); }}>
  <div class="fond" aria-hidden="true"></div>
  <div class="barre">
    <button class="discret" onclick={() => { son = !son; activerSon(son); }}><Icone nom={son ? "son" : "muet"} /> {son ? "Couper le son" : "Mettre le son"}</button>
    <button class="discret" onclick={() => sortir(onPasser)}>Passer au récap</button>
  </div>

  {#key numero}
  <div class="corps">
    <h2 id="titre-grattage" tabindex="-1" bind:this={titre}>{etat === "revele" || etat === "depart" ? m.verdict : m.question}</h2>
    <p class="indice">{#if etat !== "revele" && etat !== "depart"}{m.mystere ? "" : `${nom}. `}{m.indice}{/if}</p>

    <div class="scene" bind:this={scene} style:rotate="{penche}deg">
      <span class="rayons" aria-hidden="true"></span>
      <span class="halo" style:opacity={0.35 + 0.65 * part} aria-hidden="true"></span>
      <CarteAGratter bind:this={carte} avant={avantDe(m.c)} onFrotte={frotte} onGratte={gratte}>
        <!-- Tant que le verdict n'est pas tombé : le bus encore beau (favori), ou une silhouette (mystère). -->
        <div class="bus" class:silhouette={m.mystere && !change}>
          {#if change}
            <BusAnime niveau={apresDe(m.c)} effet={m.genre === "boue" ? "panne" : m.genre === "poussiere" ? "cale" : null} retard={0.5} />
          {:else}
            <svg viewBox="-34 -8 240 112"><Bus niveau={m.mystere ? "adore" : avantDe(m.c)} /></svg>
          {/if}
        </div>
      </CarteAGratter>
    </div>

    <div class="resultat">
      {#if etat === "revele" || etat === "depart"}
        <p class="qui" aria-hidden="true">{#if !revelation.inseparables}<Photo id={m.c.candidat.id} taille={64} />{/if}<strong>{nom}</strong></p>
        <p class="arrets" class:porte={m.c.trajet.arrets === 0} aria-hidden="true">{compte === 0 && m.c.trajet.arrets === 0 ? "Devant ta porte" : `${compte}\u00a0arrêt${compte > 1 ? "s" : ""}`}</p>
      {/if}
      <p class="visually-hidden" aria-live="polite">{etat === "revele" ? `${/!$/.test(m.verdict) ? m.verdict : `${m.verdict}.`} ${phrase}.` : ""}</p>
    </div>
  </div>
  {/key}

  <button class="principal" aria-disabled={etat === "tension" || etat === "suspens"} onclick={avancer}>{bouton}</button>
  <canvas class="particules" bind:this={toile} aria-hidden="true"></canvas>
</dialog>

<style>
  /* La lueur du fond glisse d'une couleur à l'autre entre deux bus. */
  @property --lueur { syntax: "<color>"; inherits: false; initial-value: #1d4272; }
  :global(html:has(dialog.grattage[open])) { overflow: hidden; }
  .grattage {
    position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; border: 0; overflow: hidden;
    padding: max(10px, env(safe-area-inset-top)) 16px max(18px, env(safe-area-inset-bottom));
    background: #0b1f3a; color: #fff; display: grid; grid-template-rows: auto 1fr auto; justify-items: center; gap: 10px;
  }
  .grattage:not([open]) { display: none; }
  .grattage::backdrop { background: none; }
  .fond { position: absolute; inset: 0; background: radial-gradient(circle at 50% 48%, var(--lueur), transparent 65%); }
  .barre, .corps, .principal { position: relative; }
  .barre { display: flex; justify-content: space-between; width: 100%; max-width: 900px; z-index: 1; }
  .barre button { display: inline-flex; align-items: center; gap: 8px; color: inherit; }
  @media (max-width: 350px) { .barre button { padding-inline: 8px; font-size: 16px; } }
  .corps { align-self: center; display: grid; justify-items: center; width: 100%; text-align: center; }
  h2 { margin: 0; min-height: 2em; display: grid; align-items: end; max-width: 13em; font-size: clamp(40px, min(11vw, 8.5svh), 84px); line-height: 0.95; }
  h2:focus { outline: none; }
  .indice { margin: 8px 0 0; font-size: 19px; font-weight: 600; min-height: 1.5em; text-wrap: balance; }
  .scene { position: relative; width: min(100%, 620px, 58svh); margin: 12px 0; }
  .scene :global(.a-gratter) { background: #14305a; box-shadow: 0 0 0 4px #ffcd00; }
  .scene :global(.a-gratter.parti) { background: none; box-shadow: none; }
  /* La lueur de la carte monte avec la peinture qui part. */
  .halo { position: absolute; inset: 0; border-radius: 22px; box-shadow: 0 0 64px 6px #ffcd00; pointer-events: none; }
  .grattage:not(.couvert) .halo { visibility: hidden; }
  /* Les rayons passent derrière les textes. */
  h2, .indice, .resultat { position: relative; z-index: 1; }
  .bus { width: 100%; }
  .bus > svg { display: block; width: 100%; height: auto; }
  .silhouette { filter: brightness(0) drop-shadow(0 0 12px #ffcd00); }
  .resultat { min-height: 124px; }
  .qui { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 0 0 6px; font-size: clamp(24px, 6vw, 34px); line-height: 1.05; font-weight: 800; }
  .arrets { margin: 0; font-family: var(--points); font-weight: 900; font-size: clamp(40px, 11vw, 64px); line-height: 1; }
  .arrets.porte { font-size: clamp(26px, 8vw, 60px); white-space: nowrap; }
  .principal { width: min(100%, 420px); z-index: 1; }
  .principal[aria-disabled="true"] { opacity: 0; }
  .grattage button:focus-visible { outline-color: currentColor; }
  .grattage .principal:focus-visible { outline-color: #fff; }
  .particules { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  /* Des rayons qui se fondent dans la couleur du fond. */
  .rayons {
    --clair: rgb(255 205 0 / 0.3); --bord: #0b1f3a;
    position: absolute; left: 50%; top: 55%; width: 170vmax; height: 170vmax; margin: -85vmax 0 0 -85vmax; border-radius: 50%; opacity: 0; pointer-events: none;
    background: radial-gradient(closest-side, transparent 12%, var(--bord) 92%), repeating-conic-gradient(var(--clair) 0 9deg, transparent 9deg 18deg);
  }

  /* La déception : l'écran reste sale. */
  .boue.change { background: #2e1f12; }
  .boue.change .fond { --lueur: #94703f; }
  .poussiere.change { background: #2b3444; }
  .poussiere.change .fond { --lueur: #566274; }

  /* Le temps d'arrêt : plus de lumière. */
  .suspens { background: #050d1a; }
  .suspens .fond { opacity: 0; }

  /* Le jackpot : tout l'écran passe au jaune, les rayons tournent. */
  .jackpot.change { background: #ffcd00; color: #0b1f3a; }
  .jackpot.change .fond { --lueur: #fff3b8; }
  .jackpot.change .rayons { --clair: rgb(255 255 255 / 0.5); --bord: #ffcd00; opacity: 1; }
  .jackpot.change .principal { background: #0b1f3a; border-color: #0b1f3a; color: #fff; }
  .jackpot.change .principal:focus-visible { outline-color: #0b1f3a; }

  /* Entre deux bus, le fond revient au bleu nuit pendant que le suivant arrive. */
  .grattage.depart { background: #0b1f3a; color: #fff; }
  .grattage.depart .fond { --lueur: #1d4272; }
  .grattage.depart .rayons { opacity: 0; }

  @media (prefers-reduced-motion: no-preference) {
    .couvert, .depart { transition: background-color 0.4s ease; }
    .couvert .fond, .depart .fond { transition: --lueur 0.4s ease; }
    .depart .corps { animation: partir 0.17s var(--sortie) both; }
    .couvert:not(.premiere) .corps { animation: arriver 0.45s var(--sortie) backwards; }
    .scene { transition: rotate 0.18s var(--sortie); }
    .tension h2, .tension .indice, .suspens h2, .suspens .indice { opacity: 0; transition: opacity 0.2s; }
    /* Encore beau : un petit bond de fierté. */
    .tension:is(.boue, .poussiere):not(.change) .bus { animation: fierte 0.62s var(--sortie) both; transform-origin: 50% 88%; }
    .tension.jackpot .rayons { opacity: 1; transition: opacity 1.2s ease-in; animation: tourner-vite 1.6s linear both; }
    .suspens .bus { animation: imploser 0.24s var(--sortie) both; }
    .change.jackpot .bus { animation: frapper 0.62s var(--rebond) both; }
    .change.jackpot .corps { animation: secouer 0.42s linear; }
    .change.jackpot .rayons { animation: tourner 5s var(--sortie) both; }
    .change.jackpot::after { content: ""; position: absolute; inset: 0; background: #fff; pointer-events: none; animation: eclair 0.5s ease-out both; }
    .tension.change.boue .corps { animation: secouer 0.5s linear; }
    .revele h2 { animation: tamponner 0.42s var(--rebond) both; }
    .revele .qui { animation: tamponner 0.42s var(--rebond) 0.18s both; }
    .revele .arrets { animation: tamponner 0.36s var(--sortie) 0.32s both; }
    .revele .principal { animation: monter 0.4s var(--sortie) 1.05s both; }
  }
  @keyframes arriver { from { opacity: 0; transform: translateX(70px); } }
  @keyframes partir { to { opacity: 0; transform: translateX(-60px); } }
  @keyframes fierte { 0% { transform: none; } 18% { transform: scale(1.05, 0.9); } 48% { transform: translateY(-9%) scale(0.98, 1.04); } 78% { transform: scale(1.03, 0.95); } 100% { transform: none; } }
  @keyframes imploser { from { transform: none; } to { transform: scale(0.5); } }
  @keyframes frapper { from { transform: scale(0.5); } to { transform: none; } }
  @keyframes secouer { 0%, 100% { transform: none; } 15% { transform: translate(-9px, 6px); } 35% { transform: translate(8px, -6px); } 55% { transform: translate(-6px, -4px); } 75% { transform: translate(4px, 3px); } }
  @keyframes tourner { from { transform: rotate(-80deg) scale(0.3); } to { transform: none; } }
  @keyframes tourner-vite { from { transform: rotate(-60deg); } to { transform: rotate(60deg); } }
  @keyframes eclair { from { opacity: 1; } to { opacity: 0; } }
  @keyframes tamponner { from { opacity: 0; transform: scale(1.35); } }
  @keyframes monter { from { opacity: 0; transform: translateY(24px); } }

  /* Écran bas (téléphone couché, petite fenêtre) : on resserre, et on peut défiler au besoin. */
  @media (max-height: 620px) {
    .grattage { overflow: hidden auto; }
    h2 { min-height: 1em; max-width: none; font-size: clamp(28px, 9svh, 44px); }
    .scene { width: min(100%, 60svh); margin: 6px 0; }
    .resultat { min-height: 0; }
    .indice { margin-top: 2px; font-size: 17px; }
  }
  /* Téléphone couché : le bus à gauche, les mots à droite. */
  @media (max-height: 500px) and (min-width: 600px) {
    .corps { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr auto auto 1fr; column-gap: 24px; max-width: 900px; }
    .scene { grid-row: 1 / -1; grid-column: 1; width: min(100%, 78svh); }
    h2, .indice, .resultat { grid-column: 2; }
    h2 { grid-row: 2; }
    .indice { grid-row: 3; }
    .revele .indice, .depart .indice { display: none; }
    .resultat { grid-row: 3; }
  }
</style>
