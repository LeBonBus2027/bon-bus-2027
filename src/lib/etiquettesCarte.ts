/** Étiquettes des bus mis en avant sur la carte d'arrivée : texte, taille, et place sans chevauchement. */
import type { Classe } from "./calcul";
import type { Etiquette } from "./Carte.svelte";
import type { Candidat } from "./donnees";
import type { Vue } from "./camera";
import { placer } from "./etiquettes";
import { urlPhoto } from "./Photo.svelte";
import { arrets } from "./revelation";
import { largeurTexte } from "./texte";
import { GARE, MAISON, positionBus, px, type Noeud } from "./ville";

/**
 * @param unite unités du plan par pixel d'écran, au moment où on range les pastilles : elles gardent la même taille quel que soit le zoom.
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
  // Tout le placement se fait en pixels d'écran.
  const infos = liste.map(f => {
    const p = positionBus(ligneDe(f.candidat.id), f.trajet.distance, voie(f.candidat.id));
    // Nom de famille seulement : pastilles plus courtes, donc zoom plus serré (le tableau garde les noms complets).
    const nom = f.candidat.nom.slice(f.candidat.nom.indexOf(" ") + 1);
    const texte = `${nom} · ${court ? f.trajet.arrets : arrets(f.trajet.arrets)}`;
    return { id: f.candidat.id, x: p.x / unite, y: (p.y - 8) / unite, largeur: largeurTexte(texte, "800 16px") + 22 + (urlPhoto(f.candidat.id) ? 30 : 0), texte };
  });
  const [mx, my] = px(MAISON).map(n => n / unite) as [number, number], [gx, gy] = px(GARE).map(n => n / unite) as [number, number];
  const [x1, y1, x2, y2] = cadre ? [cadre[0], cadre[1], cadre[0] + cadre[2], cadre[1] + cadre[3]].map(n => n / unite) as [number, number, number, number] : [0, 0, 0, 0];
  // Zones à ne pas recouvrir : la maison et la gare, avec leur pancarte, et le coin des boutons.
  const places = placer(infos, [
    { x1: mx + 64 / unite - 48, y1: my - 46 / unite - 36, x2: mx + 64 / unite + 48, y2: my + 10 },
    { x1: gx - 34, y1: gy - 58 / unite - 36, x2: gx + 34, y2: gy - 12 / unite },
    ...(cadre && boutons ? [{ x1: x2 - boutons.l, y1, x2, y2: y1 + boutons.h }] : []),
  ], cadre ? { x1, y1, x2, y2 } : null);
  // La pastille du bus le plus proche se dessine en dernier, donc au-dessus des autres.
  return infos.map((info, i) => ({
    id: info.id, texte: info.texte, largeur: info.largeur, cible: { x: info.x * unite, y: info.y * unite },
    dx: places[i]!.x - info.x, dy: places[i]!.y - info.y, accent: info.id === meilleurId,
  })).sort((a, b) => Number(a.accent) - Number(b.accent));
}
