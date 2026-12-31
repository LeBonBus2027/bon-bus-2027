/**
 * Textes « De quoi parle-t-on ? » (data/explications.json, produit par scripts/explications.mjs). Ils pèsent plus lourd que tout
 * le reste du site : ils sont découpés en dix paquets, téléchargés seulement quand on déplie une explication.
 * Les questions y sont réparties sans rapport avec leur thème : le paquet demandé ne dit rien de ce qu'on lit.
 */
import { minutes, paquetDe, paquets } from "virtual:explications";

export interface Bloc { titre: string; elements: string[] }
export interface Explication {
  contexte: Bloc | null;
  preuves: Bloc[];
  aussi: string[];
  choix: string[];
  sources: { titre: string; url: string }[];
}

export const minutesDeLecture = (id: string): number | undefined => minutes[id];

export async function chargerExplication(id: string): Promise<Explication> {
  const paquet = await paquets[paquetDe[id] ?? -1]?.();
  const texte = paquet?.default[id];
  if (!texte) throw new Error(`Explication absente : ${id}`);
  return texte;
}
