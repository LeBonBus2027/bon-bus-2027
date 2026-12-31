import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";

/** En-têtes du bloc « /* » de public/_headers (format Cloudflare Pages), réutilisés par `vite preview` pour tester la vraie CSP. */
function entetes(): Record<string, string> {
  const toutes = readFileSync(new URL("./public/_headers", import.meta.url), "utf8").split("\n");
  const debut = toutes.findIndex(l => l.trim() === "/*");
  const fin = toutes.findIndex((l, i) => i > debut && /^\S/.test(l));
  const lignes = toutes.slice(debut + 1, fin < 0 ? undefined : fin);
  return Object.fromEntries(lignes.filter(l => /^\s+\S+:/.test(l)).map(l => {
    const i = l.indexOf(":");
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }));
}

/**
 * Le site ne télécharge que ce qu'il affiche : à la construction, on retire des données ce que l'écran n'utilise pas
 * (les fichiers de data/ restent complets), et on découpe les explications en dix paquets chargés à la demande.
 */
function donneesAllegees(): Plugin {
  const NB_PAQUETS = 10;
  const lire = (nom: string) => JSON.parse(readFileSync(new URL(`./data/${nom}.json`, import.meta.url), "utf8"));
  type Bloc = { elements: string[] };
  type Texte = { contexte: Bloc | null; preuves: Bloc[]; aussi: string[]; choix: string[] };
  const paquet = (i: number) => i % NB_PAQUETS;
  const contenus: Record<string, () => string> = {
    questions: () => {
      const { questions, positions } = lire("questions");
      const legeres = questions.map(({ id, texte, themes, quiz_rapide }: Record<string, unknown>) => ({ id, texte, themes, quiz_rapide }));
      return `export const questions = ${JSON.stringify(legeres)};\nexport const positions = ${JSON.stringify(positions)};`;
    },
    photos: () => {
      const photos = Object.entries(lire("photos") as Record<string, { local: string; cadrage?: unknown }>);
      return `export default ${JSON.stringify(Object.fromEntries(photos.map(([id, p]) => [id, { local: p.local, cadrage: p.cadrage }])))};`;
    },
    explications: () => {
      const textes = Object.entries(lire("explications") as Record<string, Texte>);
      // Temps de lecture, à 200 mots par minute.
      const minutes = textes.map(([id, t]) => [id, Math.max(1, Math.round([...(t.contexte?.elements ?? []), ...t.preuves.flatMap(b => b.elements), ...t.aussi, ...t.choix].join(" ").split(/\s+/).length / 200))]);
      return `export const minutes = ${JSON.stringify(Object.fromEntries(minutes))};
export const paquetDe = ${JSON.stringify(Object.fromEntries(textes.map(([id], i) => [id, paquet(i)])))};
export const paquets = [${Array.from({ length: NB_PAQUETS }, (_, n) => `() => import("virtual:explications-${n}")`).join(", ")}];`;
    },
  };
  for (let n = 0; n < NB_PAQUETS; n++) {
    contenus[`explications-${n}`] = () => `export default ${JSON.stringify(Object.fromEntries(Object.entries(lire("explications")).filter((_, i) => paquet(i) === n)))};`;
  }
  return {
    name: "donnees-allegees",
    resolveId: id => (id.startsWith("virtual:") && id.slice(8) in contenus ? `\0${id}` : undefined),
    load: id => (id.startsWith("\0virtual:") ? contenus[id.slice(9)]?.() : undefined),
  };
}

export default defineConfig({
  plugins: [donneesAllegees(), svelte()],
  build: { target: "es2022", sourcemap: false },
  // HSTS et upgrade-insecure-requests n'ont pas de sens en local (http) : on les retire en prévisualisation.
  preview: {
    headers: Object.fromEntries(Object.entries(entetes())
      .filter(([k]) => k !== "Strict-Transport-Security")
      .map(([k, v]) => [k, v.replace("; upgrade-insecure-requests", "")])),
  },
  test: { include: ["src/**/*.test.ts"] },
});
