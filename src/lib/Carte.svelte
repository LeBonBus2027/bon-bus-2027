<script lang="ts" module>
  import type { Niveau } from "./niveaux";
  import type { Noeud } from "./ville";

  export interface BusSurCarte { id: string; niveau: Niveau; ligne: readonly Noeud[]; d: number; voie: number; attenue: boolean; effet?: "panne" | "brille" }
  /** Une pastille : son bus (`cible`, sur le plan), puis sa taille et son écart avec lui, en pixels d'écran. */
  export interface Etiquette { id: string; texte: string; cible: { x: number; y: number }; dx: number; dy: number; largeur: number; accent: boolean }
  export interface Pieton { id: string; points: [number, number][]; accent: boolean }
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { animer, freine } from "./animation";
  import BusIso from "./BusIso.svelte";
  import { dessinerVille } from "./decorVille";
  import { PHOTOS, urlPhoto } from "./Photo.svelte";
  import { themeActuel } from "./theme";
  import { GARE, MAISON, positionBus, px, TERMINUS } from "./ville";
  import { ajuster, LARGEUR_ZOOM_MIN, largeurZoomMax, type Vue } from "./camera";

  let { bus, vue = $bindable(), taille = $bindable({ l: 0, h: 0 }), pietons = [], etiquettes = [], unite = 1, interactive = false, geste = $bindable(false), couverte = false, selectionne = null, onChoisir, tailleBus = 0.33, repere = 1 }: {
    bus: BusSurCarte[];
    vue: Vue;
    /** Taille du cadre à l'écran, mesurée ici (la carte remplit son conteneur). */
    taille?: { l: number; h: number };
    pietons?: Pieton[];
    etiquettes?: Etiquette[];
    /** Unités du plan par pixel d'écran, pour des étiquettes toujours lisibles. */
    unite?: number;
    /** Carte finale : on peut la déplacer, zoomer et toucher un bus. */
    interactive?: boolean;
    /** Vrai pendant qu'on déplace ou qu'on zoome la carte à la main, jusqu'à ce que tout s'arrête. */
    geste?: boolean;
    /** Le grattage occupe tout l'écran : dessous, les pastilles se rangent d'un coup. */
    couverte?: boolean;
    selectionne?: string | null;
    onChoisir?: (id: string) => void;
    /** Taille des bus sur le plan (la bande-annonce de l'accueil les grossit). */
    tailleBus?: number;
    /** Grossissement des pancartes « gare », « chez toi » et « terminus ». */
    repere?: number;
  } = $props();

  let cadre: HTMLDivElement | undefined = $state();
  let toile: HTMLCanvasElement | undefined = $state();
  let svg: SVGSVGElement | undefined = $state();

  $effect(() => {
    if (!cadre) return;
    const mesurer = () => { const l = cadre?.clientWidth ?? 0, h = cadre?.clientHeight ?? 0; if (l !== taille.l || h !== taille.h) taille = { l, h }; };
    mesurer();
    // À l'image suivante : changer la mise en page pendant la mesure ferait signaler une boucle par le navigateur.
    const obs = new ResizeObserver(() => requestAnimationFrame(mesurer));
    obs.observe(cadre);
    return () => obs.disconnect();
  });

  /** Le cadre demandé, élargi aux proportions exactes de l'écran. */
  const vueReelle = $derived(ajuster(vue, taille.l, taille.h));

  // La ville suit le thème : de jour en mode clair, de nuit en mode sombre.
  let nuit = $state(themeActuel() === "sombre");
  $effect(() => {
    const suivre = () => { nuit = themeActuel() === "sombre"; };
    const systeme = matchMedia("(prefers-color-scheme: dark)");
    const obs = new MutationObserver(suivre);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    systeme.addEventListener("change", suivre);
    return () => { obs.disconnect(); systeme.removeEventListener("change", suivre); };
  });

  // Peindre la ville coûte cher (des milliers de fenêtres). On la peint donc plus large que le cadre, puis on fait glisser
  // et grossir cette image, ce que la carte graphique fait sans effort. On ne repeint que si le cadre en sort, si le grossissement
  // devient visible, ou une fois le mouvement fini, pour retrouver un dessin parfaitement net.
  const MARGE = 0.22;
  let peinte: { zone: Vue; echelle: number; l: number; h: number; nuit: boolean } | null = null;
  let nettete: ReturnType<typeof setTimeout> | undefined;

  function peindre(v: Vue, l: number, h: number) {
    const ctx = toile?.getContext("2d");
    if (!ctx || !toile) return;
    const densite = Math.min(2, window.devicePixelRatio || 1), large = 1 + 2 * MARGE;
    const zone: Vue = [v[0] - v[2] * MARGE, v[1] - v[3] * MARGE, v[2] * large, v[3] * large];
    toile.width = Math.round(l * large * densite);
    toile.height = Math.round(h * large * densite);
    toile.style.width = `${l * large}px`;
    toile.style.height = `${h * large}px`;
    dessinerVille(ctx, zone, l * large, h * large, densite, nuit);
    peinte = { zone, echelle: l / v[2], l, h, nuit };
  }
  function poser(v: Vue, l: number) {
    if (!peinte || !toile) return;
    const e = l / v[2];
    toile.style.transform = `translate(${(peinte.zone[0] - v[0]) * e}px, ${(peinte.zone[1] - v[1]) * e}px) scale(${e / peinte.echelle})`;
  }

  $effect(() => {
    const v = vueReelle, { l, h } = taille;
    if (!toile || !l) return;
    const z = peinte?.zone, f = peinte ? l / v[2] / peinte.echelle : 0;
    const dedans = !!z && v[0] >= z[0] && v[1] >= z[1] && v[0] + v[2] <= z[0] + z[2] && v[1] + v[3] <= z[1] + z[3];
    if (!peinte || !dedans || f > 1.5 || peinte.l !== l || peinte.h !== h || peinte.nuit !== nuit) peindre(v, l, h);
    poser(v, l);
    clearTimeout(nettete);
    if (Math.abs(l / v[2] / (peinte?.echelle ?? 1) - 1) > 0.002) nettete = setTimeout(() => { peindre(v, l, h); poser(v, l); }, 180);
    return () => clearTimeout(nettete);
  });

  // --- Navigation. Souris : glisser pour déplacer, molette + Ctrl (ou pincement) pour zoomer. Tactile : un doigt fait défiler
  // la PAGE (on ne reste jamais coincé sur la carte), deux doigts déplacent et zooment la carte. Toucher = choisir un bus.
  const doigts = new Map<number, { x: number; y: number }>();
  let depart: { x: number; y: number; cible: string | null } | null = null;
  let bouge = false;

  const echelle = () => vueReelle[2] / (taille.l || 1);

  let finGeste: ReturnType<typeof setTimeout> | undefined;
  /** Nouveau cadre voulu par le geste en cours. */
  function bouger(v: Vue) {
    vue = v;
    geste = true;
    clearTimeout(finGeste);
    finGeste = setTimeout(() => (geste = false), 220);   // juste après le dessin net de la ville
  }

  /** Zoom de facteur f autour d'un point de l'écran (coordonnées client). */
  function zoomer(f: number, cx: number, cy: number) {
    if (!svg) return;
    const r = svg.getBoundingClientRect(), v = vueReelle;
    const w = Math.min(largeurZoomMax(v[2] / v[3]), Math.max(LARGEUR_ZOOM_MIN, v[2] * f)), h = (w * v[3]) / v[2];
    const ux = (cx - r.left) / r.width, uy = (cy - r.top) / r.height;
    bouger([v[0] + (v[2] - w) * ux, v[1] + (v[3] - h) * uy, w, h]);
  }

  function appui(e: PointerEvent) {
    if (!interactive) return;
    svg!.setPointerCapture(e.pointerId);
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.size === 1) {
      depart = { x: e.clientX, y: e.clientY, cible: (e.target as Element).closest("[data-id]")?.getAttribute("data-id") ?? null };
      bouge = false;
    }
  }

  function deplacement(e: PointerEvent) {
    const avant = doigts.get(e.pointerId);
    if (!interactive || !avant) return;
    const k = echelle(), v = vueReelle;
    if (doigts.size === 1) {
      if (e.pointerType === "touch") window.scrollBy(0, avant.y - e.clientY);
      else bouger([v[0] - (e.clientX - avant.x) * k, v[1] - (e.clientY - avant.y) * k, v[2], v[3]]);
      if (depart && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > 6) bouge = true;
    } else if (doigts.size === 2) {
      const [a, b] = [...doigts.values()];
      const autre = a === avant ? b! : a!;
      // Déplacement du milieu des deux doigts, puis zoom selon l'écart entre eux.
      bouger([v[0] - ((e.clientX - avant.x) / 2) * k, v[1] - ((e.clientY - avant.y) / 2) * k, v[2], v[3]]);
      const d0 = Math.hypot(avant.x - autre.x, avant.y - autre.y), d1 = Math.hypot(e.clientX - autre.x, e.clientY - autre.y);
      if (d0 > 0 && d1 > 0) zoomer(d0 / d1, (e.clientX + autre.x) / 2, (e.clientY + autre.y) / 2);
      bouge = true;
    }
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  function relache(e: PointerEvent) {
    if (!interactive) return;
    doigts.delete(e.pointerId);
    if (doigts.size === 0 && depart && !bouge && depart.cible) onChoisir?.(depart.cible);
    if (doigts.size === 0) depart = null;
  }

  // La molette seule fait défiler la page (la carte prend toute la largeur : on y resterait coincé) ; avec Ctrl, elle zoome.
  $effect(() => {
    if (!svg || !interactive) return;
    const roulette = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomer(Math.exp(e.deltaY * 0.004), e.clientX, e.clientY); };
    svg.addEventListener("wheel", roulette, { passive: false });
    return () => svg?.removeEventListener("wheel", roulette);
  });

  /** Point de la grille à la hauteur z, pour dessiner les bâtiments repères. */
  const P = (i: number, j: number, z = 0) => { const [x, y] = px([i, j]); return `${x.toFixed(1)} ${(y - z).toFixed(1)}`; };
  const [tx, ty] = px(TERMINUS), [gx, gy] = px(GARE), [mx, my] = px(MAISON);
  const [M0, M1] = [MAISON[0], MAISON[1] - 1], [G0, G1] = [GARE[0] - 1, GARE[1] - 1], [T0, T1] = [TERMINUS[0] - 1, TERMINUS[1]];

  // Où dessiner chaque pastille autour de son bus. Elle le suit pendant qu'on zoome ; quand on la range ailleurs, elle y glisse.
  type Ecarts = Record<string, readonly [number, number]>;
  let ecarts = $state.raw<Ecarts>({});
  $effect(() => {
    const vers: Ecarts = Object.fromEntries(etiquettes.map(e => [e.id, [e.dx, e.dy]])), de = untrack(() => ecarts);
    let fini = false;
    animer(etiquettes.length && !untrack(() => couverte) ? 280 : 0, t => {
      if (!fini) ecarts = Object.fromEntries(Object.entries(vers).map(([id, [x, y]]) => { const [x0, y0] = de[id] ?? [x, y]; return [id, [x0 + (x - x0) * t, y0 + (y - y0) * t]]; }));
    }, () => fini, freine);
    return () => { fini = true; };
  });
  const place = (e: Etiquette) => { const [dx, dy] = ecarts[e.id] ?? [e.dx, e.dy]; return { x: e.cible.x + dx * unite, y: e.cible.y + dy * unite }; };

  // Du fond vers l'avant, pour que les bus se recouvrent dans le bon ordre.
  const places = $derived(bus.map(b => ({ ...b, p: positionBus(b.ligne, b.d, b.voie) })).sort((a, b) => a.p.y - b.p.y));
</script>

{#snippet volume(i0: number, i1: number, j0: number, j1: number, z0: number, z1: number, gauche: string, droite: string, dessus: string)}
  <path d="M{P(i0, j1, z0)}L{P(i1, j1, z0)}L{P(i1, j1, z1)}L{P(i0, j1, z1)}z" fill={gauche} />
  <path d="M{P(i1, j1, z0)}L{P(i1, j0, z0)}L{P(i1, j0, z1)}L{P(i1, j1, z1)}z" fill={droite} />
  <path d="M{P(i0, j0, z1)}L{P(i1, j0, z1)}L{P(i1, j1, z1)}L{P(i0, j1, z1)}z" fill={dessus} />
{/snippet}
{#snippet vitreG(i0: number, i1: number, j: number, z0: number, z1: number, c: string)}<path d="M{P(i0, j, z0)}L{P(i1, j, z0)}L{P(i1, j, z1)}L{P(i0, j, z1)}z" fill={c} />{/snippet}
{#snippet vitreD(i: number, j0: number, j1: number, z0: number, z1: number, c: string)}<path d="M{P(i, j0, z0)}L{P(i, j1, z0)}L{P(i, j1, z1)}L{P(i, j0, z1)}z" fill={c} />{/snippet}
{#snippet pancarte(x: number, y: number, texte: string, fond: string, encre: string)}
  {@const l = texte.length * 8.6 + 20}
  <g transform="translate({x} {y}) scale({repere * Math.max(1, unite)})"><path d="M-6 -12L0 -4L6 -12z" fill={fond} /><rect x={-l / 2} y="-34" width={l} height="23" rx="6" fill={fond} /><text y="-17.5" font-size="15" font-weight="800" text-anchor="middle" fill={encre}>{texte}</text></g>
{/snippet}

<div class="cadre" bind:this={cadre}>
<canvas bind:this={toile} aria-hidden="true"></canvas>
<svg bind:this={svg} viewBox={vueReelle.map(n => n.toFixed(1)).join(" ")} class:interactive role="img" onpointerdown={appui} onpointermove={deplacement} onpointerup={relache} onpointercancel={relache} aria-label="Plan de ville : la gare au centre, ta maison à droite, le terminus à gauche">
  <!-- Ta maison : la seule au toit jaune. -->
  <g>
    <path d="M{P(M0 + 0.16, M1 + 0.84)}L{P(M0 + 0.84, M1 + 0.84)}L{P(M0 + 0.84, M1 + 0.16)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="2 2.5" />
    {@render volume(M0 + 0.24, M0 + 0.72, M1 + 0.28, M1 + 0.7, 0, 22, nuit ? "#7d86a8" : "#fffaf0", nuit ? "#565f86" : "#dcd3c2", "#fff")}
    {@render vitreG(M0 + 0.42, M0 + 0.53, M1 + 0.7, 0, 14, "#3f7f86")}
    {@render vitreG(M0 + 0.28, M0 + 0.37, M1 + 0.7, 7, 16, nuit ? "#ffdd7a" : "#7fb6d6")}{@render vitreG(M0 + 0.59, M0 + 0.68, M1 + 0.7, 7, 16, nuit ? "#ffdd7a" : "#7fb6d6")}
    {@render vitreD(M0 + 0.72, M1 + 0.34, M1 + 0.44, 7, 16, nuit ? "#ffdd7a" : "#6d9fbd")}{@render vitreD(M0 + 0.72, M1 + 0.54, M1 + 0.64, 7, 16, nuit ? "#ffdd7a" : "#6d9fbd")}
    <path d="M{P(M0 + 0.72, M1 + 0.7, 22)}L{P(M0 + 0.72, M1 + 0.28, 22)}L{P(M0 + 0.72, M1 + 0.49, 40)}z" fill={nuit ? "#565f86" : "#dcd3c2"} />
    <path d="M{P(M0 + 0.2, M1 + 0.24, 20)}L{P(M0 + 0.76, M1 + 0.24, 20)}L{P(M0 + 0.76, M1 + 0.49, 42)}L{P(M0 + 0.2, M1 + 0.49, 42)}z" fill="#d9a800" />
    <path d="M{P(M0 + 0.2, M1 + 0.74, 20)}L{P(M0 + 0.76, M1 + 0.74, 20)}L{P(M0 + 0.76, M1 + 0.49, 42)}L{P(M0 + 0.2, M1 + 0.49, 42)}z" fill="#ffcd00" />
    {@render volume(M0 + 0.3, M0 + 0.37, M1 + 0.52, M1 + 0.6, 32, 50, "#d98b6a", "#a9604a", "#7d4636")}
  </g>
  <!-- La gare routière : le hall et son quai couvert. -->
  <g>
    {@render volume(G0 + 0.2, G0 + 0.8, G1 + 0.2, G1 + 0.56, 0, 25, "#29497a", "#16325a", "#3c5f94")}
    {#each [0.25, 0.39, 0.53, 0.67] as u (u)}{@render vitreG(G0 + u, G0 + u + 0.09, G1 + 0.56, 4, 19, nuit ? "#ffd873" : "#b6e0f5")}{/each}
    {@render vitreD(G0 + 0.8, G1 + 0.27, G1 + 0.49, 4, 19, nuit ? "#e0b657" : "#8dbdd8")}
    {#each [0.24, 0.5, 0.76] as u (u)}<path d="M{P(G0 + u, G1 + 0.8)}V{Number(P(G0 + u, G1 + 0.8, 15).split(' ')[1])}" stroke="#0b1f3a" stroke-width="2" />{/each}
    {@render volume(G0 + 0.18, G0 + 0.82, G1 + 0.56, G1 + 0.84, 15, 18, "#d9a800", "#b88e00", "#ffcd00")}
  </g>
  <!-- Le terminus : un dépôt, tout au bout de la ligne. -->
  <g>
    {@render volume(T0 + 0.2, T0 + 0.8, T1 + 0.2, T1 + 0.8, 0, 17, "#8d9bb0", "#66758c", "#b3bfcf")}
    {@render vitreD(T0 + 0.8, T1 + 0.26, T1 + 0.48, 0, 12, "#26364d")}{@render vitreD(T0 + 0.8, T1 + 0.54, T1 + 0.75, 0, 12, "#26364d")}
  </g>

  {#each pietons as p (p.id)}
    <polyline points={p.points.map(q => q.join(",")).join(" ")} fill="none" stroke="#0b1f3a" stroke-width={(p.accent ? 9 : 6.5) * Math.max(0.8, unite * 0.8)} stroke-linecap="round" stroke-dasharray="0 13" opacity=".55" />
    <polyline points={p.points.map(q => q.join(",")).join(" ")} fill="none" stroke={p.accent ? "#ffcd00" : "#fff"} stroke-width={(p.accent ? 6 : 4) * Math.max(0.8, unite * 0.8)} stroke-linecap="round" stroke-dasharray="0 13" />
  {/each}

  {#each etiquettes as e (e.id)}
    {@const p = place(e)}
    <line x1={e.cible.x} y1={e.cible.y - 14} x2={p.x} y2={p.y} stroke={e.accent ? "#ffcd00" : "#0b1f3a"} stroke-width={2.5 * unite} />
  {/each}

  {#each places as b (b.id)}
    <g class="bus" class:attenue={b.attenue && b.id !== selectionne} data-id={b.id} transform="translate({b.p.x.toFixed(1)} {b.p.y.toFixed(1)}) scale({tailleBus})">
      {#if interactive}<rect x="-110" y="-110" width="220" height="160" fill="transparent" />{/if}
      {#if b.effet === "brille"}<ellipse cy="-24" rx="170" ry="100" fill="#ffcd00" opacity=".28" /><ellipse cy="-24" rx="125" ry="74" fill="#ffcd00" opacity=".35" />{/if}
      {#key b.niveau}<g class="mue"><g class:panne={b.effet === "panne"}><BusIso niveau={b.niveau} descend={b.p.descend} /></g></g>{/key}
      {#if b.effet === "panne"}{#each [0, 1, 2] as k (k)}<circle class="fumee" style:animation-delay="{0.3 + k * 0.6}s" cx={b.p.descend ? 70 : -70} cy="-60" r="17" fill="#6b625c" />{/each}{/if}
      {#if b.effet === "brille"}{#each [[-80, -110, 1.3], [76, -120, 1.7], [10, -150, 1]] as [x, y, k], n (n)}<g transform="translate({x} {y}) scale({k})"><path class="eclat" style:animation-delay="{n * 0.25}s" d="M0 -14l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fff3b8" stroke="#0b1f3a" stroke-width="1.5" /></g>{/each}{/if}
    </g>
  {/each}

  {@render pancarte(tx - 64, ty - 14, "Terminus", "#0b1f3a", "#fff")}
  {@render pancarte(gx, gy - 58, "Gare", "#0b1f3a", "#fff")}
  {@render pancarte(mx + 64, my - 46, "Chez toi", "#ffcd00", "#0b1f3a")}

  {#each etiquettes as e (e.id)}
    {@const url = urlPhoto(e.id)}
    {@const cad = PHOTOS[e.id]?.cadrage ?? { zoom: 1, x: 50, y: 25 }}
    {@const l = e.largeur}
    {@const px0 = -l / 2 + 17}
    {@const p = place(e)}
    <g class="etiquette" data-id={e.id} transform="translate({p.x} {p.y}) scale({unite})">
      <rect x={-l / 2} y="-17" width={l} height="34" rx="17" fill={e.accent ? "#ffcd00" : "#fff"} stroke={e.id === selectionne ? "#1565c0" : "#0b1f3a"} stroke-width={e.id === selectionne ? 4 : 2} />
      {#if url}
        <clipPath id="photo-{e.id}"><circle cx={px0} cy="0" r="14" /></clipPath>
        <image href={url} x={px0 - 14 * cad.zoom} y={-14 - 28 * (cad.zoom - 1) * (cad.y / 100)} width={28 * cad.zoom} height={28 * cad.zoom}
          preserveAspectRatio="xMidYMin slice" clip-path="url(#photo-{e.id})" />
      {/if}
      <text x={url ? 15 : 0} y="5.5" font-size="16" font-weight="800" text-anchor="middle" fill="#0b1f3a">{e.texte}</text>
    </g>
  {/each}
</svg>
</div>

<style>
  .cadre { position: absolute; inset: 0; overflow: hidden; background: var(--bitume); }
  canvas, svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  canvas { inset: 0 auto auto 0; transform-origin: 0 0; will-change: transform; }
  svg { font-family: var(--texte); }
  .bus { transition: opacity 0.6s; }
  .interactive { touch-action: pan-y; cursor: grab; }
  .interactive:active { cursor: grabbing; }
  .interactive .bus, .interactive .etiquette { cursor: pointer; }
  .bus.attenue { opacity: 0.45; }
  /* Changement d'apparence d'un bus (peinture grattée) : petit « pouf » de transformation. */
  .mue { transform-box: fill-box; transform-origin: 50% 80%; animation: mue 0.6s var(--rebond); }
  @keyframes mue { 0% { transform: scale(0.7); opacity: 0; } }
  .panne { transform: rotate(3deg) translateY(4px); }
  .fumee { opacity: 0; transform-box: fill-box; transform-origin: center; animation: fume 1.9s ease-out 4 both; }
  @keyframes fume { 0% { opacity: 0.75; transform: scale(0.4); } 100% { opacity: 0; transform: translate(-16px, -70px) scale(1.8); } }
  .eclat { transform-box: fill-box; transform-origin: center; animation: eclat 1.3s ease-in-out 3; }
  @keyframes eclat { 50% { transform: scale(0.4) rotate(30deg); opacity: 0.4; } }
  @media (prefers-reduced-motion: reduce) { .mue, .fumee, .eclat { animation: none; } }
</style>
