/** Étiquettes des bus mis en avant sur la carte d'arrivée : texte, taille, et place sans chevauchement. */
import type { Classe } from "./calcul";
import type { Etiquette } from "./Carte.svelte";
import type { Candidat } from "./donnees";
import type { Vue } from "./camera";
import { placer } from "./etiquettes";
import { urlPhoto } from "./Photo.svelte";
import { arrets } from "./revelation";
import { GARE, MAISON, positionBus, px, type Noeud } from "./ville";

/**
 * @param unite unités du plan par pixel d'écran : les pastilles gardent la même taille à l'écran, quel que soit le zoom.
 * @param cadre ce qu'on voit à l'écran : les pastilles restent dedans.
 * @param boutons largeur et hauteur du coin occupé par les boutons de zoom, en haut à droite du cadre (pixels d'écran).
 * @param court téléphone : le nom et le nombre d'arrêts seulement (« Untel · 6 »), pour que tout tienne.
 */
export function etiquettesPour(
  liste: readonly Classe<Candidat>[],
  ligneDe: (id: string) => readonly Noeud[],
  voie: (id: string) => number,
  meilleurId: string,
  unite = 1,
  court = false,
  cadre: Vue | null = null,
  boutons: { l: number; h: number } | null = null,
): Etiquette[] {
  // Tout le placement se fait en pixels d'écran, puis on revient aux unités du plan.
  const infos = liste.map(f => {
    const p = positionBus(ligneDe(f.candidat.id), f.trajet.distance, voie(f.candidat.id));
    // Nom de famille seulement : pastilles plus courtes, donc zoom plus serré (le tableau garde les noms complets).
    const nom = f.candidat.nom.slice(f.candidat.nom.indexOf(" ") + 1);
    const texte = `${nom} · ${court ? f.trajet.arrets : arrets(f.trajet.arrets)}`;
    return { id: f.candidat.id, x: p.x / unite, y: (p.y - 8) / unite, largeur: texte.length * 7.9 + 22 + (urlPhoto(f.candidat.id) ? 30 : 0), texte };
  });
  const [mx, my] = px(MAISON).map(n => n / unite) as [number, number], [gx, gy] = px(GARE).map(n => n / unite) as [number, number];
  // Zones à ne pas recouvrir : la maison et la gare, avec leur pancarte.
  // Et hors de l'écran : quatre bandes tout autour du cadre, plus le coin des boutons.
  const bords = cadre ? (() => {
    const [x1, y1, w, h] = cadre.map(n => n / unite) as Vue, x2 = x1 + w, y2 = y1 + h, G = 4000;
    return [{ x1: x1 - G, y1: y1 - G, x2: x1, y2: y2 + G }, { x1: x2, y1: y1 - G, x2: x2 + G, y2: y2 + G }, { x1, y1: y1 - G, x2, y2: y1 }, { x1, y1: y2, x2, y2: y2 + G },
      ...(boutons ? [{ x1: x2 - boutons.l, y1, x2, y2: y1 + boutons.h }] : [])];
  })() : [];
  const places = placer(infos, [...bords, ...bords, ...bords,
    { x1: mx + 64 / unite - 48, y1: my - 46 / unite - 36, x2: mx + 64 / unite + 48, y2: my + 10 },
    { x1: gx - 34, y1: gy - 58 / unite - 36, x2: gx + 34, y2: gy - 12 / unite },
  ]);
  return infos.map((info, i) => ({
    id: info.id, x: places[i]!.x * unite, y: places[i]!.y * unite, largeur: info.largeur * unite, texte: info.texte,
    cible: { x: info.x * unite, y: info.y * unite }, accent: info.id === meilleurId,
  }));
}
