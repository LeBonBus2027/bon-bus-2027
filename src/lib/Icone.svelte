<script lang="ts">
  /** Petites icônes au trait, toutes sur la même grille 24 × 24 ; décoratives (le texte ou l'aria-label dit tout). */
  const TRACES = {
    soleil: "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8",
    lune: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z",
    pause: "M8 5v14M16 5v14", lecture: "M7 4.5v15l12.5-7.5z", rejouer: "M4 12a8 8 0 1 0 2.7-6M4 4v4.5h4.5",
    fleche: "M4 12h16M14 6l6 6-6 6", retour: "M20 12H4M10 6l-6 6 6 6", croix: "M6 6l12 12M18 6L6 18",
    maison: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", egal: "M5 9.5h14M5 15h14", main: "M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v1m0 0a1.5 1.5 0 0 1 3 0v3a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.6-2.2L5 15a1.6 1.6 0 0 1 2.4-2L8 13.5",
    son: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11", muet: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5",
    cadenas: "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z",
  } as const;
  let { nom, taille = 22 }: { nom: keyof typeof TRACES; taille?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={taille} height={taille} aria-hidden="true"><path d={TRACES[nom]} /></svg>

<style>
  svg { flex: none; fill: none; stroke: currentColor; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; vertical-align: -0.2em; }
</style>
