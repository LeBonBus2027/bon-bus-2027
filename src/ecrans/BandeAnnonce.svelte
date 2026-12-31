<script lang="ts">
  import Bus from "../lib/Bus.svelte";
  import Carte, { type BusSurCarte } from "../lib/Carte.svelte";
  import Icone from "../lib/Icone.svelte";
  import Rue from "../lib/Rue.svelte";
  import { mouvementReduit } from "../lib/animation";
  import { mesurer } from "../lib/cadre";
  import { BAC, NIVEAUX, type Niveau } from "../lib/niveaux";
  import { GARE, lignes, MAISON, positionBus, px } from "../lib/ville";

  /**
   * Bande-annonce de l'accueil : 45 secondes, sans son, pour comprendre le jeu avant de commencer.
   * Bus anonymes (aucun candidat, aucune couleur de parti). Le décor est caché aux lecteurs d'écran,
   * qui lisent à la place la liste des étapes. Pause possible à tout moment (WCAG 2.2.2), jouée une seule fois.
   * Si l'utilisateur a demandé moins d'animations : les étapes en vignettes fixes, rien ne bouge.
   */
  let { onPasser }: { onPasser: () => void } = $props();

  interface Scene { duree: number; legende: string; lecture: string }
  const SCENES: Scene[] = [
    { duree: 5000, legende: "Quel bus te ramène chez toi ?", lecture: "LeBonBus2027 : quel bus te ramène chez toi ?" },
    { duree: 8000, legende: "Range-les selon ton ressenti",
      lecture: "Cinq bus anonymes attendent à la gare. Range les candidats selon ton ressenti : chaque bac habille son bus, de l'autocar de luxe à l'épave." },
    { duree: 8000, legende: "Réponds aux questions : ta maison se construit", lecture: "Réponds aux questions : à chaque réponse, ta maison se construit." },
    { duree: 9000, legende: "Chaque réponse fait avancer ou reculer les bus",
      lecture: "Les bus partent de la gare. Chaque réponse les fait avancer vers chez toi ou reculer, selon qu'ils sont d'accord avec toi ou non." },
    { duree: 9000, legende: "On gratte la peinture : le plus proche devient le plus beau",
      lecture: "On gratte la peinture : chaque bus prend l'apparence de ce qu'il vaut vraiment. L'autocar de luxe, arrivé loin de chez toi, tombe en panne et fume. Un bus « bof », arrivé tout près, devient un autocar de luxe et brille." },
    { duree: 6000, legende: "À toi de jouer !", lecture: "Aucun bus ne te dépose pile devant chez toi. Prends celui qui te rapproche le plus." },
  ];
  const DEBUTS = SCENES.map((_, i) => SCENES.slice(0, i).reduce((s, sc) => s + sc.duree, 0));
  const DUREE = DEBUTS.at(-1)! + SCENES.at(-1)!.duree;
  /** Temps local d'une scène figée sur sa fin (vignettes, ou après « Passer »). */
  const FIN = Infinity;

  // Cinq bus anonymes : leur bac, ce qu'ils valent vraiment une fois arrivés, et leurs pas (− = vers chez toi) à chaque réponse.
  interface BusDemo { id: string; bac: Niveau; vrai: Niveau; pas: number[] }
  const BUS: BusDemo[] = [
    { id: "b1", bac: "adore", vrai: "jamais", pas: [1, -1, 2, 1, 0] },
    { id: "b2", bac: "bien", vrai: "bien", pas: [-1, -1, 1, -2, -2] },
    { id: "b3", bac: "bof", vrai: "adore", pas: [-2, -1, -2, -1, -2] },
    { id: "b4", bac: "pas", vrai: "bof", pas: [1, -2, -1, 1, -2] },
    { id: "b5", bac: "jamais", vrai: "pas", pas: [-1, 1, 1, -1, -1] },
  ];
  const NOM_BUS = Object.fromEntries(NIVEAUX.map(n => [n.cle, n.bus])) as Record<Niveau, string>;
  const LIGNES = lignes(BUS.map(b => b.id));
  const GARE_D = 10;   // la gare est à 10 arrêts de la maison
  // Bus plus gros que sur le vrai plan (lisibles sur téléphone) : on les décale un peu pour qu'ils ne s'empilent pas à la gare.
  const depart = (i: number) => GARE_D + (i - 2) * 0.3;
  const VOIE = (i: number) => (i - 2) * 7;
  const ECHELLE = 0.6;
  const RATIO = 3 / 2;

  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
  const doux = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
  const arrivee = (b: BusDemo) => depart(BUS.indexOf(b)) + b.pas.reduce((s, p) => s + p, 0);
  /** Une réponse toutes les 1,5 s ; chaque bus fait son pas en 0,8 s. */
  const distance = (b: BusDemo, t: number) =>
    b.pas.reduce((d, p, k) => d + p * doux(clamp01((t - 600 - k * 1500) / 800)), depart(BUS.indexOf(b)));

  // Cadre de la carte : la maison, la gare et tous les bus, au format de l'écran.
  const VUE = ((): [number, number, number, number] => {
    const pts: [number, number][] = [px(MAISON), px(GARE), [px(MAISON)[0] + 110, px(MAISON)[1] - 90], [px(GARE)[0], px(GARE)[1] - 100]];
    BUS.forEach((b, i) => {
      for (const d of [arrivee(b), depart(i) + 1]) { const p = positionBus(LIGNES[b.id]!, d, VOIE(i)); pts.push([p.x, p.y]); }
    });
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    let x = Math.min(...xs) - 50, y = Math.min(...ys) - 50, w = Math.max(...xs) + 50 - x, h = Math.max(...ys) + 50 - y;
    if (w / h < RATIO) { x -= (h * RATIO - w) / 2; w = h * RATIO; } else { y -= (w / RATIO - h) / 2; h = w / RATIO; }
    return [x, y, w, h];
  })();

  function busCarte(t: number, gratte: boolean, effets = false): BusSurCarte[] {
    return BUS.map((b, i) => ({
      id: b.id, niveau: gratte ? b.vrai : b.bac, ligne: LIGNES[b.id]!, voie: VOIE(i),
      d: Number.isFinite(t) ? distance(b, t) : arrivee(b), attenue: false,
      effet: !effets ? undefined : b === LUXE ? "panne" as const : b === SURPRISE ? "brille" as const : undefined,
    }));
  }
  /** Où mettre la bulle d'un bus, en % du cadre. */
  function bulle(b: BusDemo) {
    const p = positionBus(LIGNES[b.id]!, arrivee(b), VOIE(BUS.indexOf(b)));
    const x = ((p.x - VUE[0]) / VUE[2]) * 100, y = ((p.y - VUE[1]) / VUE[3]) * 100;
    return { x: Math.max(22, Math.min(78, x)), y: Math.min(90, y + 13) };
  }
  const LUXE = BUS[0]!, SURPRISE = BUS[2]!;

  // --- Lecture.
  let reduit = $state(mouvementReduit());
  $effect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const suivre = () => { reduit = m.matches; };
    m.addEventListener("change", suivre);
    return () => m.removeEventListener("change", suivre);
  });

  let temps = $state(0);
  let lecture = $state(true);
  let visible = $state(true);
  let tour = $state(0);
  let ecran: HTMLDivElement | undefined = $state();
  const fini = $derived(temps >= DUREE);
  const scene = $derived(Math.max(0, DEBUTS.findLastIndex(d => temps >= d)));
  const t = $derived(fini ? FIN : temps - DEBUTS[scene]!);
  // En pause (ou hors de l'écran), tout se fige, y compris les animations CSS des bus.
  const arret = $derived(!fini && (!lecture || !visible));

  $effect(() => {
    if (reduit || !lecture || !visible || fini) return;
    let avant = performance.now();
    let id = requestAnimationFrame(function image(now) {
      temps = Math.min(DUREE, temps + Math.max(0, Math.min(100, now - avant)));
      avant = now;
      if (temps < DUREE) id = requestAnimationFrame(image);
    });
    return () => cancelAnimationFrame(id);
  });

  // On n'avance que si la bande-annonce est à l'écran : personne ne rate le début en faisant défiler.
  $effect(() => {
    if (!ecran) return;
    const obs = new IntersectionObserver(([e]) => { visible = e!.isIntersecting; }, { threshold: 0.3 });
    obs.observe(ecran);
    return () => obs.disconnect();
  });

  function basculer() {
    if (fini) { temps = 0; tour += 1; lecture = true; }
    else lecture = !lecture;
  }
  function passer() {
    temps = DUREE;
    lecture = false;
    onPasser();
  }
</script>

{#snippet logo()}
  <Rue bus="inconnu" voyage astre={false} />
  <p class="logo">LeBonBus<span>2027</span></p>
{/snippet}

{#snippet ranger(t: number)}
  {@const courant = Number.isFinite(t) ? Math.min(BUS.length - 1, Math.floor((t - 800) / 1300)) : -1}
  <div class="s-ranger">
    <p class="bac">
      {#if courant >= 0}
        {#key courant}<span class="pastille">{BAC[BUS[courant]!.bac]}</span><span class="nom-bus">{NOM_BUS[BUS[courant]!.bac]}</span>{/key}
      {:else}<span class="nom-bus">Gare routière</span>{/if}
    </p>
    <ul class="garage">
      {#each BUS as b, i (b.id)}
        <li class:actif={i === courant}>
          <svg viewBox="-34 -8 240 112">
            {#if !Number.isFinite(t) || t >= 800 + i * 1300}<g class="mue"><Bus niveau={b.bac} /></g>{:else}<Bus niveau="inconnu" />{/if}
          </svg>
        </li>
      {/each}
    </ul>
  </div>
{/snippet}

{#snippet maison(t: number)}
  {@const p = Number.isFinite(t) ? clamp01((t - 400) / 6800) : 1}
  {@const appui = Number.isFinite(t) && p < 1 && t % 700 < 350 ? Math.floor(t / 700) % 3 : -1}
  <Rue progression={p} anime cadre="droite" />
  <div class="fiche">
    <span class="num">Question {1 + Math.min(19, Math.floor(p * 20))} sur 20</span>
    <span class="ligne"></span><span class="ligne courte"></span>
    <span class="rep" class:appuye={appui === 0 || appui === 2}>D'accord</span>
    <span class="rep" class:appuye={appui === 1}>Pas d'accord</span>
  </div>
{/snippet}

{#snippet avancer(t: number)}
  {@const reponse = Number.isFinite(t) ? Math.min(5, Math.max(0, Math.floor((t - 600) / 1500) + 1)) : 5}
  <Carte bus={busCarte(t, false)} vue={VUE} tailleBus={ECHELLE} repere={1.3} />
  {#if reponse > 0}{#key reponse}<span class="compteur">Réponse {reponse}</span>{/key}{/if}
{/snippet}

{#snippet gratter(t: number)}
  {@const gratte = !Number.isFinite(t) || t > 700}
  {@const effets = !Number.isFinite(t) || t > 1500}
  <Carte bus={busCarte(FIN, gratte, effets)} vue={VUE} tailleBus={ECHELLE} repere={1.3} />
  {#if Number.isFinite(t)}<span class="grattoir"></span>{/if}
  {#if effets}
    {#each [{ b: LUXE, effet: "panne", texte: "J'adore, en panne" }, { b: SURPRISE, effet: "brille", texte: "Bof, il brille" }] as e (e.effet)}
      {@const ou = bulle(e.b)}
      <span class="bulle {e.effet}" style:left="{ou.x}%" style:top="{ou.y}%">{e.texte}</span>
    {/each}
  {/if}
{/snippet}

{#snippet morale()}
  <Rue bus="adore" cadre="droite" astre={false} />
  <p class="message"><span>Aucun bus ne te dépose pile devant chez toi.</span> <span class="fort">Prends celui qui te rapproche le plus.</span></p>
{/snippet}

<section class="bande" aria-labelledby="bande-titre">
  <h2 id="bande-titre">Comment ça marche{reduit ? "" : " · 45 secondes"}</h2>

  {#if reduit}
    <ol class="vignettes fixe">
      <li><div class="scene" aria-hidden="true" {@attach mesurer}>{@render ranger(FIN)}</div><p>{SCENES[1]!.legende}</p></li>
      <li><div class="scene" aria-hidden="true" {@attach mesurer}>{@render maison(FIN)}</div><p>{SCENES[2]!.legende}</p></li>
      <li><div class="scene" aria-hidden="true" {@attach mesurer}>{@render avancer(FIN)}</div><p>{SCENES[3]!.legende}</p></li>
      <li><div class="scene" aria-hidden="true" {@attach mesurer}>{@render gratter(FIN)}</div><p>{SCENES[4]!.legende}</p></li>
      <li><div class="scene" {@attach mesurer}>{@render morale()}</div><p>{SCENES[5]!.legende}</p></li>
    </ol>
  {:else}
    <div class="ecran" class:arret bind:this={ecran} data-scene={scene} data-temps={Math.floor(temps / 100)}>
      <div class="scene" aria-hidden="true" {@attach mesurer}>
        {#key tour}
          {#if scene === 0}{@render logo()}
          {:else if scene === 1}{@render ranger(t)}
          {:else if scene === 2}{@render maison(t)}
          {:else if scene === 3}{@render avancer(t)}
          {:else if scene === 4}{@render gratter(t)}
          {:else}{@render morale()}
          {/if}
        {/key}
      </div>
      <p class="legende" aria-hidden="true">{#key scene}<span>{SCENES[scene]!.legende}</span>{/key}</p>
    </div>
    <ol class="visually-hidden">
      {#each SCENES as s (s.legende)}<li>{s.lecture}</li>{/each}
    </ol>
    <div class="commandes">
      <button onclick={basculer}>
        <Icone nom={fini ? "rejouer" : lecture ? "pause" : "lecture"} /> {fini ? "Rejouer" : lecture ? "Pause" : "Reprendre"}
      </button>
      <span class="frise" aria-hidden="true">
        {#each SCENES as s, i (s.legende)}<span><i style:transform="scaleX({clamp01((temps - DEBUTS[i]!) / s.duree)})"></i></span>{/each}
      </span>
      {#if !fini}<button class="discret" onclick={passer}>Passer</button>{/if}
    </div>
  {/if}
</section>

<style>
  .bande { max-width: 760px; margin: 56px auto 44px; }
  h2 { margin: 0 0 14px; }

  /* L'écran : une scène au format 3:2 et sa légende, comme une girouette de bus. */
  .ecran { border-radius: 20px; overflow: hidden; background: #071426; box-shadow: var(--ombre); }
  .scene { position: relative; aspect-ratio: 3 / 2; overflow: hidden; background: var(--creux); color: var(--encre); container-type: inline-size; --pl: 1cqw; }
  .legende { margin: 0; min-height: 84px; display: flex; align-items: center; padding: 12px 20px; color: #fff; font-family: var(--titre); font-size: 28px; font-weight: 800; line-height: 1.05; }
  .legende span { animation: entre 0.45s var(--sortie) both; }
  @keyframes entre { from { opacity: 0; transform: translateY(8px); } }
  .arret :global(*), .arret :global(*::before), .arret :global(*::after) { animation-play-state: paused !important; }

  .commandes { display: flex; align-items: center; gap: 12px; margin-top: 12px; }
  .commandes button { display: inline-flex; align-items: center; gap: 8px; min-height: 46px; padding: 6px 16px; }
  .frise { flex: 1; display: flex; gap: 4px; }
  .frise span { flex: 1; height: 6px; border-radius: 3px; background: var(--trait); overflow: hidden; }
  .frise i { display: block; height: 100%; background: var(--encre); transform-origin: left; }

  /* 1. Le logo dans le ciel, et un bus anonyme qui arrive. */
  .logo { position: absolute; top: calc(5 * var(--pl)); left: 0; right: 0; margin: 0; text-align: center; font-family: var(--titre); font-size: calc(15 * var(--pl)); font-weight: 900; line-height: 1; animation: entre 0.7s var(--sortie) both; }
  .logo span { background: var(--jaune); color: var(--marque); padding: 0 0.12em; margin-left: 0.08em; border-radius: 0.1em; }

  /* 2. La gare : les bus anonymes prennent leur peinture, bac après bac. */
  .s-ranger { position: absolute; inset: 0; display: grid; grid-template-rows: auto 1fr; justify-items: center; padding: calc(4 * var(--pl)) calc(3 * var(--pl)) calc(3 * var(--pl)); background: var(--trottoir); }
  .bac { margin: 0; min-height: calc(17 * var(--pl)); display: flex; flex-direction: column; align-items: center; color: var(--encre); }
  .pastille { font-family: var(--titre); font-size: calc(9.5 * var(--pl)); font-weight: 850; line-height: 1.15; background: var(--jaune); color: var(--marque); padding: 0 0.35em; border-radius: 0.18em; animation: tombe 0.4s var(--sortie) both; }
  @keyframes tombe { from { opacity: 0; transform: translateY(-30%) scale(0.92); } }
  .nom-bus { font-size: calc(4.4 * var(--pl)); font-weight: 750; animation: entre 0.4s var(--sortie) 0.1s both; }
  .garage { list-style: none; margin: 0; padding: 0; width: 100%; display: flex; flex-wrap: wrap; justify-content: center; align-content: end; gap: calc(2 * var(--pl)) 0; }
  /* Des places de parking peintes au sol ; celle du bus en cours passe au jaune. */
  .garage li { width: 32%; padding: 0 calc(1 * var(--pl)); border: solid var(--boiserie); border-width: 0 calc(0.6 * var(--pl)) calc(0.6 * var(--pl)); margin-inline: calc(-0.3 * var(--pl)); }
  .garage li.actif { border-color: var(--jaune); position: relative; }
  .garage svg { display: block; width: 100%; height: auto; }
  .mue { transform-box: fill-box; transform-origin: center; animation: mue 0.6s var(--rebond); }
  @keyframes mue { 0% { transform: scale(0.7); opacity: 0; } }

  /* 3. Les questions, et la maison qui se construit. */
  .fiche { position: absolute; left: calc(5 * var(--pl)); top: calc(7 * var(--pl)); width: calc(45 * var(--pl)); display: grid; gap: calc(2.2 * var(--pl)); padding: calc(4 * var(--pl)); border-radius: calc(2.5 * var(--pl)); background: #fff; color: #0b1f3a; box-shadow: 0 calc(2 * var(--pl)) calc(5 * var(--pl)) calc(-2 * var(--pl)) rgb(11 31 58 / 0.4); }
  .num { font-size: calc(4 * var(--pl)); font-weight: 750; }
  .ligne { height: calc(2.2 * var(--pl)); border-radius: calc(1 * var(--pl)); background: #cfdae5; }
  .ligne.courte { width: 70%; }
  .rep { font-size: calc(4.2 * var(--pl)); font-weight: 750; padding: 0.4em 0.7em; border-radius: calc(1.5 * var(--pl)); background: #edf2f7; }
  .rep.appuye { background: var(--marque); color: #ffffff; }

  /* 4 et 5. Le plan : les bus avancent ou reculent, puis on gratte la peinture. */
  .compteur { position: absolute; top: calc(3 * var(--pl)); left: calc(3 * var(--pl)); font-size: calc(4.4 * var(--pl)); font-weight: 800; background: #071426; color: #fff; padding: 0.25em 0.7em; border-radius: calc(1.5 * var(--pl)); animation: tombe 0.35s var(--sortie) both; }
  .grattoir {
    position: absolute; inset: 0; pointer-events: none; transform: translateX(110%);
    background: linear-gradient(100deg, transparent 30%, rgb(255 205 0 / 0.6) 44%, rgb(255 255 255 / 0.9) 50%, rgb(255 205 0 / 0.6) 56%, transparent 70%);
    animation: gratte 1s ease-in-out 0.1s both;
  }
  @keyframes gratte { from { transform: translateX(-110%); } }
  .bulle { position: absolute; transform: translate(-50%, -50%); font-size: calc(4.2 * var(--pl)); font-weight: 800; white-space: nowrap; padding: 0.2em 0.7em; border-radius: 999px; background: var(--jaune); color: var(--marque); animation: bulle 0.4s var(--sortie) 0.3s both; }
  @keyframes bulle { from { opacity: 0; transform: translate(-50%, -20%) scale(0.92); } }
  .bulle.panne { background: #b3261e; color: #ffffff; }

  /* 6. La morale, dans le ciel. */
  .message { position: absolute; top: calc(5 * var(--pl)); left: calc(6 * var(--pl)); right: calc(6 * var(--pl)); margin: 0; font-family: var(--titre); font-weight: 850; font-size: calc(6 * var(--pl)); line-height: 1.05; }
  .message span { display: block; animation: entre 0.6s var(--sortie) 0.3s both; }
  .message .fort { width: fit-content; margin-top: calc(1.5 * var(--pl)); padding: 0.05em 0.25em; border-radius: 0.12em; background: var(--jaune); color: var(--marque); animation-delay: 1.8s; }

  /* Mouvement réduit : les étapes en vignettes fixes. */
  .vignettes { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 20px 12px; counter-reset: etape; }
  .vignettes > li:last-child { grid-column: 1 / -1; }
  .vignettes .scene { border-radius: var(--rayon); }
  .vignettes > li > p { margin: 8px 0 0; font-size: 17px; font-weight: 700; line-height: 1.3; }
  .vignettes > li > p::before { counter-increment: etape; content: counter(etape) ". "; }
  .fixe :global(*), .fixe :global(*::before), .fixe :global(*::after) { animation: none !important; }
</style>
