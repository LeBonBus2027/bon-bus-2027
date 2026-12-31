/**
 * Mode duo : comparaison de deux trajets faits sur le même téléphone.
 * Mêmes règles que pour un candidat : on mesure aussi la distance entre les deux « maisons »,
 * en traitant les réponses de l'un comme les positions de l'autre.
 */
import { tirageCrypto } from "./aleatoire";
import { pas, R0, trajet, type Position, type Reponse } from "./calcul";
import type { Niveau } from "./niveaux";

export interface Partie {
  bacs: Record<string, Niveau>;
  reponses: Record<string, Reponse>;
  ordre: string[];
}

export interface LigneDuo {
  id: string; a: number; b: number;
  /** Rang affiché : le même pour les bus aux mêmes arrêts (la personne la plus loin, puis le total). */
  rang: number;
}

export interface Comparaison {
  /** Distance entre les deux maisons, en arrêts (0 = mêmes idées, 20 = opposées sur tout). */
  maisons: number;
  communes: number;
  accord: number;
  desaccord: number;
  /** Candidats triés du plus « commun » (le plus proche du plus éloigné des deux) au moins commun. */
  lignes: LigneDuo[];
  commun: LigneDuo;
  /** Nombre d'autres bus qui font aussi bien que le compromis, à l'arrêt près. */
  aussiBien: number;
}

export function comparer(a: Partie, b: Partie, ids: readonly string[], positions: Readonly<Record<string, Readonly<Record<string, Position>>>>, tirage: () => number = tirageCrypto): Comparaison {
  const communesIds = a.ordre.filter(q => (a.reponses[q] ?? null) !== null && (b.reponses[q] ?? null) !== null);
  const pasMaisons = communesIds.map(q => pas(a.reponses[q] ?? null, b.reponses[q] ?? null));
  const somme = pasMaisons.reduce<number>((s, p) => s + p, 0);
  const maisons = communesIds.length ? Math.round(R0 * (1 - somme / (2 * communesIds.length))) : R0;

  // Départagés par la distance exacte, puis au hasard : jamais par ordre alphabétique, qui avantagerait toujours les mêmes.
  const EPSILON = 1e-9;
  const ecart = (x: number, y: number) => (Math.abs(x - y) < EPSILON ? 0 : x - y);
  const triees = ids
    .map(id => {
      const ta = trajet(a.ordre, a.reponses, positions[id] ?? {}), tb = trajet(b.ordre, b.reponses, positions[id] ?? {});
      return { id, a: ta.arrets, b: tb.arrets, max: Math.max(ta.distance, tb.distance), somme: ta.distance + tb.distance, cle: tirage() };
    })
    .sort((x, y) => Math.max(x.a, x.b) - Math.max(y.a, y.b) || x.a + x.b - (y.a + y.b) || ecart(x.max, y.max) || ecart(x.somme, y.somme) || x.cle - y.cle);
  const pareil = (x: LigneDuo | (typeof triees)[number], y: typeof x) => Math.max(x.a, x.b) === Math.max(y.a, y.b) && x.a + x.b === y.a + y.b;
  const lignes: LigneDuo[] = triees.map(l => ({ id: l.id, a: l.a, b: l.b, rang: triees.findIndex(x => pareil(x, l)) + 1 }));

  return {
    maisons,
    communes: communesIds.length,
    accord: pasMaisons.filter(p => p > 0).length,
    desaccord: pasMaisons.filter(p => p < 0).length,
    lignes,
    commun: lignes[0]!,
    aussiBien: lignes.filter(l => l.rang === 1).length - 1,
  };
}
