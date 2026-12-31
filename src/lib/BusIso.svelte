<svelte:options namespace="svg" />

<script lang="ts">
  import BusFlanc from "./BusFlanc.svelte";
  import type { Niveau } from "./niveaux";
  import { DX, DY } from "./ville";

  /**
   * Un bus en volume pour la ville en perspective : le flanc dessiné (BusFlanc) plaqué sur le côté visible, plus un toit
   * et une face (l'avant s'il descend vers la droite, l'arrière s'il monte). Origine : le milieu du bus, sur la chaussée.
   */
  let { niveau, descend }: { niveau: Niveau; descend: boolean } = $props();

  const LONG = Math.hypot(DX, DY), UX = DX / LONG, UY = DY / LONG, L = 54;   // L : largeur du bus, dans le repère du flanc
  const ROBE: Record<Niveau, { toit: string; face: string; haut: number; vitre: string; bande: string }> = {
    adore: { toit: "#36588a", face: "#081a33", haut: 16, vitre: "#a9d6f0", bande: "#ffcd00" },
    bien: { toit: "#6cabf0", face: "#0f4f99", haut: 19, vitre: "#b6e0f5", bande: "#ffffff" },
    bof: { toit: "#b4c1d1", face: "#5d718b", haut: 21, vitre: "#c3d5e2", bande: "#dfe6ee" },
    pas: { toit: "#ddd0b2", face: "#998560", haut: 22, vitre: "#c8cfc4", bande: "#ece2c8" },
    jamais: { toit: "#87776a", face: "#463c35", haut: 25, vitre: "#1c1714", bande: "#8a4b28" },
    inconnu: { toit: "#d9e0e8", face: "#8f9dae", haut: 20, vitre: "#a3b0bf", bande: "#a3b0bf" },
  };
  const r = $derived(ROBE[niveau]);
  // Sens de la marche (m) et vers le fond, depuis le flanc visible (f), en unités d'écran.
  const m = $derived(descend ? [UX, UY] as const : [UX, -UY] as const);
  const f = $derived(descend ? [UX, -UY] as const : [-UX, -UY] as const);
  // Le flanc visible est au premier plan : décalé d'une demi-largeur vers l'avant.
  const ox = $derived((-f[0] * L) / 2 - 100 * m[0]), oy = $derived((-f[1] * L) / 2 - 100 * m[1] - 91);
  const bout = $derived(descend ? 189 : 11);
</script>

<path d="M{-100 * m[0] - f[0] * (L / 2 + 6)} {-100 * m[1] - f[1] * (L / 2 + 6)}l{200 * m[0]} {200 * m[1]}l{f[0] * (L + 8)} {f[1] * (L + 8)}l{-200 * m[0]} {-200 * m[1]}z" fill="#081425" opacity=".28" />
<g transform="translate({ox} {oy})">
  <!-- Toit -->
  <path d="M{16 * m[0]} {16 * m[1] + r.haut + 1}l{168 * m[0]} {168 * m[1]}l{f[0] * L} {f[1] * L}l{-168 * m[0]} {-168 * m[1]}z" fill={r.toit} stroke={r.toit} stroke-width="5" stroke-linejoin="round" />
  {#if niveau !== "inconnu" && niveau !== "jamais"}<path d="M{50 * m[0] + f[0] * 14} {50 * m[1] + f[1] * 14 + r.haut - 3}l{46 * m[0]} {46 * m[1]}l{f[0] * 26} {f[1] * 26}l{-46 * m[0]} {-46 * m[1]}z" fill="#fff" opacity=".38" />{/if}
  <!-- Face avant ou arrière -->
  <g transform="matrix({f[0]} {f[1]} 0 1 {bout * m[0]} {bout * m[1]})">
    <path d="M0 {r.haut + 5}h{L}v{78 - r.haut - 5}H0z" fill={r.face} stroke={r.face} stroke-width="2" stroke-linejoin="round" />
    <path d="M5 {r.haut + 12}h{L - 10}v{descend ? 24 : 17}H5z" fill={r.vitre} />
    {#if descend}
      <path d="M12 {r.haut + 3}h{L - 24}v6h{24 - L}z" fill="#071426" /><path d="M17 {r.haut + 6}h{L - 34}" stroke="#ffcd00" stroke-width="2.5" stroke-dasharray="5 2" />
      <path d="M4 62h10v7H4zM{L - 14} 62h10v7h-10z" fill={niveau === "jamais" || niveau === "inconnu" ? r.bande : "#fff6c9"} />
    {:else}
      <path d="M4 60h6v9H4zM{L - 10} 60h6v9h-6z" fill={niveau === "inconnu" ? r.bande : "#ff5a4e"} /><path d="M16 58h{L - 32}v8h{32 - L}z" fill={r.bande} />
    {/if}
  </g>
  <!-- Flanc -->
  <g transform="matrix({m[0]} {m[1]} 0 1 0 0)"><BusFlanc {niveau} /></g>
</g>
