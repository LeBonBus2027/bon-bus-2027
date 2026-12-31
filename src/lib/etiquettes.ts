/**
 * Placement des pastilles des bus mis en avant : pour chaque bus, on essaie plusieurs emplacements
 * autour de lui et on garde celui qui recouvre le moins les autres pastilles, les bus et la maison.
 */

export interface Cible { id: string; x: number; y: number; largeur: number }
export interface Place { id: string; x: number; y: number; largeur: number }

const HAUTEUR = 36;
const BUS = { l: 64, h: 34 };       // encombrement d'un bus à l'échelle de la carte
const MARGE = 6;
/** Emplacements essayés autour du bus : en hauteur (pixels), et de côté (1 = juste à côté du bus). */
const HAUTEURS = [0, ...[21, 42, 63, 84, 105, 126, 147, 168, 189, 210].flatMap(h => [-h, h])];
const ECARTS = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1, 1.3, -1.3];

export interface Rect { x1: number; y1: number; x2: number; y2: number }
const rectPastille = (x: number, y: number, l: number): Rect => ({ x1: x - l / 2 - MARGE, y1: y - HAUTEUR / 2 - MARGE, x2: x + l / 2 + MARGE, y2: y + HAUTEUR / 2 + MARGE });
const rectBus = (x: number, y: number): Rect => ({ x1: x - BUS.l / 2, y1: y - BUS.h / 2, x2: x + BUS.l / 2, y2: y + BUS.h / 2 });
const recouvrement = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) * Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));

/**
 * @param cibles bus mis en avant (position et largeur de leur pastille)
 * @param obstacles autres zones à éviter (maison, gare…)
 * @param cadre ce qu'on voit à l'écran : les pastilles des bus visibles restent dedans
 */
export function placer(cibles: readonly Cible[], obstacles: readonly Rect[] = [], cadre: Rect | null = null): Place[] {
  // Recouvrir une autre pastille la rend illisible : c'est bien pire que cacher un bout de bus.
  const fixes = [...obstacles.map(r => ({ r, poids: 4 })), ...cibles.map(c => ({ r: rectBus(c.x, c.y), poids: 1 }))];
  const places = new Map<string, Place>();
  // Les bus les plus entourés d'abord : ce sont eux qui ont le moins de choix.
  const ordre = [...cibles].sort((a, b) => voisins(b, cibles) - voisins(a, cibles));
  // Un premier tour pour poser les pastilles, puis on repasse : chacune se décale si les autres lui ont pris sa place.
  for (let tour = 0, bouge = true; bouge && tour < 6; tour++) {
    bouge = false;
    for (const c of ordre) {
      const occupe = [...fixes, ...ordre.filter(o => o !== c && places.has(o.id)).map(o => { const p = places.get(o.id)!; return { r: rectPastille(p.x, p.y, p.largeur), poids: 20 }; })];
      const d = c.largeur / 2 + BUS.l / 2 + 8, avant = places.get(c.id), bords = cadre && visible(c, cadre) ? cadre : null;
      let meilleur = { x: c.x, y: c.y - 42, cout: Infinity };
      for (const dy of HAUTEURS) for (const k of ECARTS) {
        if (Math.abs(dy) < 42 && Math.abs(k) < 1) continue;   // pas sur son propre bus
        const x = bords ? borner(c.x + k * d, bords.x1, bords.x2, c.largeur / 2) : c.x + k * d;
        const y = bords ? borner(c.y + dy, bords.y1, bords.y2, HAUTEUR / 2) : c.y + dy;
        const r = rectPastille(x, y, c.largeur);
        let cout = Math.hypot(x - c.x, y - c.y) * 0.5;   // à égalité, le plus proche
        for (const o of occupe) {
          if (cout >= meilleur.cout) break;   // déjà moins bien : inutile de finir (la carte se recalcule à chaque image d'un zoom)
          cout += recouvrement(r, o.r) * o.poids;
        }
        if (cout < meilleur.cout) meilleur = { x, y, cout };
      }
      if (avant?.x !== meilleur.x || avant.y !== meilleur.y) bouge = true;
      places.set(c.id, { id: c.id, x: meilleur.x, y: meilleur.y, largeur: c.largeur });
    }
  }
  return cibles.map(c => places.get(c.id)!);
}

/** Ce bus se voit-il à l'écran, au moins en partie ? */
const visible = (c: Cible, r: Rect) => recouvrement(rectBus(c.x, c.y), r) > 0;

/** Ramène un centre dans le cadre, pour que la pastille entière y tienne (au milieu si elle est plus large que lui). */
const borner = (v: number, min: number, max: number, demi: number) =>
  max - min < 2 * (demi + MARGE) ? (min + max) / 2 : Math.max(min + demi + MARGE, Math.min(max - demi - MARGE, v));

function voisins(c: Cible, toutes: readonly Cible[]) {
  return toutes.filter(o => o !== c && Math.hypot(o.x - c.x, o.y - c.y) < 160).length;
}

export { rectPastille, recouvrement };
