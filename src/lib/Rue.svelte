<script lang="ts" module>
  import { rangee, silhouette } from "./facades";
  // La rue est longue : la caméra peut la parcourir (accueil), et elle déborde des grands écrans. x = 0 : le milieu de la maison.
  const X0 = -3000, X1 = 1500, SOL = 330;
  const VUE = `${X0} 0 ${X1 - X0} 400`;
  const rue = rangee(X0, X1, SOL, [-175, 190], 27);
  const loin = silhouette(X0, X1, 330, 5);
  const ARBRES = [-2790, -2470, -2140, -1890, -1560, -1230, -1010, -690, -455, 330, 560, 900, 1240];
  const LAMPES = [-2620, -2010, -1400, -850, -300, 430, 1060];
  const ETOILES = Array.from({ length: 46 }, (_, i) => ({ x: (i * 61.8) % 100, y: (i * 37.3) % 62, r: 1 + (i % 3) * 0.5 }));
</script>

<script lang="ts">
  import Bus from "./Bus.svelte";
  import { mesurer } from "./cadre";
  import Maison from "./Maison.svelte";
  import type { Niveau } from "./niveaux";

  /**
   * La rue illustrée, avec ta maison : décor de l'accueil, des questions et du relais. Purement décoratif.
   * `voyage` : au chargement, la caméra suit le bus à travers la ville jusqu'à chez toi (une seule fois, 4 secondes).
   * `depart` : le bus recule d'un cheveu, puis file hors de l'image (voir Rideau.svelte).
   */
  let { progression = 1, anime = false, bus = null, voyage = false, depart = false, cadre = "centre", proche = false, astre = true }: {
    progression?: number; anime?: boolean; bus?: Niveau | null; voyage?: boolean; depart?: boolean;
    /** Où se place la maison dans le cadre. */
    cadre?: "centre" | "droite";
    /** Cadrage serré sur la maison (bandeau des questions). */
    proche?: boolean;
    /** Le soleil (ou la lune) ; sans, quand un texte occupe le ciel. */
    astre?: boolean;
  } = $props();

  let roule = $state(true);
</script>

{#snippet unArbre(x: number)}
  <g transform="translate({x} {SOL + 8})">
    <path d="M-3 0v-44h6v44z" fill="var(--tronc)" /><circle cx="0" cy="-66" r="27" fill="var(--feuille-1)" /><circle cx="-15" cy="-52" r="17" fill="var(--feuille-1)" />
    <circle cx="9" cy="-73" r="15" fill="var(--feuille-2)" /><path d="M-13 0h26v4h-26z" fill="var(--bordure)" />
  </g>
{/snippet}

<div class="rue {cadre}" class:proche class:voyage class:depart aria-hidden="true" {@attach mesurer}>
  <svg class="etoiles" viewBox="0 0 100 62" preserveAspectRatio="none">{#each ETOILES as e, i (i)}<ellipse cx={e.x} cy={e.y} rx={e.r * 0.07} ry={e.r * 0.16} fill="var(--halo)" />{/each}</svg>
  {#if astre}<span class="astre"></span>{/if}
  <svg class="couche nuages" viewBox={VUE}>
    {#each [-2300, -1700, -1050, -330, 300, 760, 1180] as x, i (x)}
      <path transform="translate({x} {[52, 96, 40, 104, 46, 88, 50][i]}) scale({[1, 0.7, 1.2, 0.8, 0.9, 1.1, 0.8][i]})" d="M0 30a16 16 0 0 1 6-31 27 27 0 0 1 50-9 21 21 0 0 1 33 14 14 14 0 0 1 3 26z" fill="var(--nuage)" opacity=".85" />
    {/each}
  </svg>
  <svg class="couche collines" viewBox={VUE}>
    <path d="M{X0} 330V230c300-90 520 20 800-40s420-60 700 10 480-70 760-20 420 50 700-10 380-30 540 30 700-20 1000 10v120z" fill="var(--colline-1)" />
    <path d="M{X0} 330V275c260-60 500 10 760-20s500-50 780 5 520-40 780-10 460 30 700-5 900 10 1480 0v85z" fill="var(--colline-2)" />
  </svg>
  <svg class="couche lointain" viewBox={VUE}><path d={loin.d} fill="var(--loin)" /><path d={loin.fenetres} fill="var(--halo)" opacity=".75" /></svg>
  <svg class="couche pres" viewBox={VUE}>
    {#each rue.traces as t, i (i)}<path d={t.d} fill={t.couleur} />{/each}
    <g font-size="9.5" font-weight="800" letter-spacing=".8" text-anchor="middle" fill="var(--boiserie)" class="enseignes">{#each rue.enseignes as e (e.x)}<text x={e.x} y={e.y}>{e.texte}</text>{/each}</g>
    <!-- Le jardin -->
    <path d="M-175 300h365v32h-365z" fill="var(--herbe)" /><path d="M-175 300c20-24 34-8 46-20s28-6 34 6 20 0 26 14zM96 300c8-22 26-14 34-24s30-2 36 8 18 0 24 16z" fill="var(--feuille-2)" />
    <g transform="translate(-120 160)"><Maison {progression} {anime} /></g>
    <path d="M{X0} {SOL}H{X1}v20H{X0}z" fill="var(--trottoir)" /><path d="M{X0} {SOL + 18}H{X1}v5H{X0}z" fill="var(--bordure)" />
    <path d="M{X0} {SOL + 23}H{X1}V400H{X0}z" fill="var(--bitume)" />
    <path d="M{X0} 380H{X1}" stroke="var(--ligne-route)" stroke-width="3" stroke-dasharray="34 26" opacity=".8" />
    {#each ARBRES as x (x)}{@render unArbre(x)}{/each}
    {#each LAMPES as x (x)}
      <g transform="translate({x} {SOL + 9})"><circle cy="-104" cx="14" r="24" fill="var(--halo)" opacity=".28" /><path d="M0 0v-104q0-9 9-9h7" stroke="var(--toit-3)" stroke-width="3.5" fill="none" /><path d="M9 -114h13l3 7H6z" fill="var(--toit-3)" /><path d="M8 -107h15l-3 6h-9z" fill="var(--lampe)" /></g>
    {/each}
    <!-- L'arrêt de bus, devant le jardin -->
    <g transform="translate(-158 {SOL + 10})"><path d="M0 0v-86" stroke="var(--toit-3)" stroke-width="3.5" /><rect x="-15" y="-92" width="30" height="30" rx="6" fill="#ffcd00" /><path d="M-8 -84h16v12h-16zM-5 -70.5h3M2 -70.5h3" fill="#0b1f3a" stroke="#0b1f3a" stroke-width="2" /><path d="M-6 -82h12v5h-12z" fill="#ffcd00" /><rect x="-10" y="-58" width="20" height="24" rx="2" fill="var(--boiserie)" /></g>
  </svg>
  {#if bus}
    <svg class="bus" viewBox="-34 -8 240 112" onanimationend={() => (roule = false)}><Bus niveau={bus} roule={(voyage && roule) || depart} /></svg>
  {/if}
</div>

<style>
  /* --h : la hauteur du décor (400 unités de dessin), bornée pour que la maison garde une bonne taille sur tous les écrans. */
  .rue {
    position: absolute; inset: 0; overflow: hidden; container-type: size; --pl: 1cqw; --ph: 1cqh; background: linear-gradient(var(--ciel-haut), var(--ciel-bas) 82%);
    --h: min(100 * var(--ph), 104 * var(--pl), 620px); --maison: calc(50 * var(--pl)); --bas: 0;
  }
  .rue.droite { --maison: calc(100 * var(--pl) - min(var(--h) * 0.52, 34 * var(--pl))); }
  .rue.proche { --h: clamp(0px, 190 * var(--ph), 145 * var(--pl)); --bas: -0.09; }
  .couche { position: absolute; bottom: calc(var(--h) * var(--bas)); height: var(--h); width: calc(var(--h) * 11.25); left: calc(var(--maison) - var(--h) * 7.5); max-width: none; }
  .etoiles { position: absolute; inset: 0; width: 100%; height: 70%; }
  .astre { position: absolute; width: calc(var(--h) * 0.15); height: calc(var(--h) * 0.15); border-radius: 50%; background: var(--astre); right: calc(8 * var(--pl)); top: calc(9 * var(--ph)); }
  .droite .astre { right: calc(24 * var(--pl)); }
  .bus { position: absolute; height: calc(var(--h) * 0.25); width: auto; bottom: calc(var(--h) * (var(--bas) + 0.022)); left: max(3 * var(--pl), calc(var(--maison) - var(--h) * 0.86)); }
  .droite .bus { left: max(2 * var(--pl), calc(var(--maison) - var(--h) * 1.02)); }
  .enseignes { font-family: var(--titre); }

  /* Le voyage : chaque plan défile à sa vitesse, le bus reste dans le cadre, et la maison entre en scène à la fin. */
  @media (prefers-reduced-motion: no-preference) {
    .voyage .couche { animation: camera 4.4s cubic-bezier(0.35, 0, 0.12, 1) both; }
    .voyage .pres { --trajet: 3.3; }
    .voyage .lointain { --trajet: 1.2; }
    .voyage .collines { --trajet: 0.6; }
    .voyage .nuages { --trajet: 0.34; }
    .voyage .bus { animation: suivre 4.4s cubic-bezier(0.35, 0, 0.12, 1) both; }
    /* Sur `translate`, qui s'ajoute au voyage encore en cours : pas de saut si on part avant la fin. */
    .depart .bus { animation: foncer 0.5s forwards; }
    .voyage.depart .bus { animation: suivre 4.4s cubic-bezier(0.35, 0, 0.12, 1) both, foncer 0.5s forwards; }
  }
  @keyframes foncer { 0% { animation-timing-function: var(--sortie); } 18% { translate: -7% 0; rotate: -2deg; animation-timing-function: cubic-bezier(0.45, 0.05, 0.9, 0.7); } 100% { translate: calc(112 * var(--pl)) 0; rotate: 0deg; } }
  @keyframes camera { from { transform: translateX(calc(var(--h) * var(--trajet))); } }
  @keyframes suivre { 0% { transform: translateX(calc(var(--h) * -0.7)); } 35% { transform: translateX(calc(var(--h) * 0.14)); } }
</style>
