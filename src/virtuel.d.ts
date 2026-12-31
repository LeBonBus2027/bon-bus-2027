/** Données allégées à la construction du site (voir vite.config.ts). */
declare module "virtual:questions" {
  export const questions: import("./lib/donnees").Question[];
  export const positions: Record<string, Record<string, import("./lib/calcul").Position>>;
}
declare module "virtual:photos" {
  const photos: Record<string, { local: string; cadrage?: { zoom: number; x: number; y: number } }>;
  export default photos;
}
declare module "virtual:explications" {
  /** Temps de lecture de chaque texte, en minutes. */
  export const minutes: Record<string, number>;
  export const paquetDe: Record<string, number>;
  export const paquets: (() => Promise<{ default: Record<string, import("./lib/explications").Explication> }>)[];
}
