/**
 * Ce que l'on partage : le texte (réseaux) et le ticket (image). Sans nom de candidat ni prénom par défaut
 * (cahier des charges, section 2). Mêmes mots et mêmes cas que la révélation (voir revelation.ts).
 */
import type { Comparaison } from "./duo";
import { de } from "./francais";
import { BAC, type Niveau } from "./niveaux";
import { effet, favori, majuscule, type Revelation } from "./revelation";
import { dessinerDuo, dessinerTicket, type ImageBus, type LigneTicket } from "./ticket";

type Bacs = Readonly<Record<string, Niveau>>;
const n = (k: number) => `${k} arrêt${k > 1 ? "s" : ""}`;
const sarrete = (k: number) => (k === 0 ? "s'arrête pile devant chez moi" : `s'arrête à ${n(k)} de chez moi`);

/** Tout ce dont l'écran de partage a besoin, pour un trajet ou pour deux. `noms` : la case est cochée. */
export interface APartager {
  titre: string;
  invitation: string;
  /** Sans l'appel, le hashtag ni le lien. */
  texte: (noms: boolean) => string;
  appel: string;
  /** Les bus à dessiner sur le ticket. */
  bus: readonly Niveau[];
  dessiner: (noms: boolean, imageBus: ImageBus, hote: string) => Promise<Blob>;
  /** L'image, pour les lecteurs d'écran. */
  description: (noms: boolean) => string;
  bouton: string;
  /** La case à cocher, et ce qu'on partage tant qu'elle ne l'est pas. */
  choix: string;
  discretion: string;
}

/** L'histoire en quelques mots, en tête du ticket : jamais de nom, et seulement ce que les arrêts montrent. */
export function accroche(r: Revelation, bacs: Bacs): string {
  const bac = bacs[r.meilleur.candidat.id] ?? "inconnu";
  if (r.inseparables) return "Égalité parfaite !";
  if (!r.rapproche) return "Je rentre à pied !";
  if (r.meilleur.trajet.arrets === 0) return "Pile devant chez moi !";
  if (r.intuition) return r.decu ? "J'avais vu juste… à moitié !" : "J'avais vu juste !";
  if (bac === "inconnu") return "Quelle surprise !";
  if (bac === "pas" || bac === "jamais") return r.decu ? "J'avais tout faux !" : "Quelle surprise !";
  if (!r.decu) return "J'ai trouvé mon bus !";
  const e = effet(bacs[r.decu.candidat.id] ?? "inconnu", r.peinture[r.decu.candidat.id]!), lui = majuscule(favori(r, "mon"));
  return e === "panne" ? `${lui} est en panne !` : e === "cale" ? `${lui} a calé en route !` : "Un autre bus passe plus près !";
}

export function lignesPartage(revelation: Revelation, bacs: Bacs, avecNoms: boolean): string[] {
  const { meilleur, decu, intuition, inseparables, rapproche } = revelation;
  const k = meilleur.trajet.arrets, bac = bacs[meilleur.candidat.id];
  const nomM = avecNoms ? ` (${meilleur.candidat.nom})` : "";
  if (inseparables) return [k === 0 ? "Tous mes bus s'arrêtent pile devant chez moi." : `Tous mes bus s'arrêtent au même endroit : ${n(k)} de chez moi.`];
  if (!rapproche) return [`Aucun de mes bus ne me rapproche de chez moi. Celui qui me laisse le moins loin${nomM} ${sarrete(k)}.`];
  if (!decu) return [intuition ? `${majuscule(favori(revelation, "mon"))}${nomM} est celui qui me rapproche le plus : il ${sarrete(k)}.` : `Le bus qui me rapproche le plus${nomM} ${sarrete(k)}.`];
  const nomD = avecNoms ? ` (${decu.candidat.nom})` : "";
  return [
    `${majuscule(favori(revelation, "mon"))}${nomD} ${sarrete(decu.trajet.arrets)}.`,
    intuition
      ? `Un autre${nomM}, ${k === 0 ? "pile devant" : `à ${n(k)}`}.`
      : bac === "inconnu" || !bac
        ? `Celui qui me rapproche le plus${nomM}, je ne le connaissais même pas.`
        : `Celui qui me rapproche le plus${nomM} était dans mon bac « ${BAC[bac]} ».`,
  ];
}

/** Le texte pour les réseaux : l'accroche du ticket, sauf si la phrase suivante dit déjà la même chose. */
export function textePartage(r: Revelation, bacs: Bacs, avecNoms: boolean): string {
  const a = accroche(r, bacs), redite = a.startsWith(majuscule(favori(r, "mon"))) || (r.meilleur.trajet.arrets === 0 && !r.decu && !r.inseparables);
  return [...(redite ? [] : [a]), ...lignesPartage(r, bacs, avecNoms)].join(" ");
}

/** Lignes du ticket : bus imaginé → bus réel, avec l'effet et le décor de la révélation. */
export function lignesTicket(revelation: Revelation, bacs: Bacs, avecNoms: boolean): LigneTicket[] {
  const { meilleur, decu, inseparables, rapproche } = revelation;
  const ligne = (titre: string, c: typeof meilleur): LigneTicket => {
    const avant = bacs[c.candidat.id] ?? "inconnu", apres = revelation.peinture[c.candidat.id] ?? "bof", e = effet(avant, apres), arrets = c.trajet.arrets;
    // Tous au même arrêt : on ne met en avant aucun candidat, le hasard seul l'aurait choisi.
    if (inseparables) return { titre, apres, arrets, decor: "calme" };
    return { titre, nom: avecNoms ? c.candidat.nom : undefined, avant, apres, arrets, effet: e,
      decor: c === decu ? (e === "panne" ? "boue" : e === "cale" ? "fumee" : "calme") : rapproche ? "fete" : decu ? "calme" : "pas" };
  };
  const lui = ligne(inseparables ? "Tous mes bus au même arrêt" : !rapproche ? "Celui qui me laisse le moins loin"
    : revelation.intuition && !decu ? `${majuscule(favori(revelation, "mon"))} me rapproche bien` : "Celui qui me rapproche le plus", meilleur);
  return decu ? [ligne(majuscule(favori(revelation, "mon")), decu), lui] : [lui];
}

export const trajetAPartager = (r: Revelation, bacs: Bacs): APartager => ({
  titre: "Partage ton ticket",
  invitation: "Tes proches devinent-ils quel bus te ramène chez toi ? Envoie-leur ton ticket.",
  bus: [...new Set(lignesTicket(r, bacs, false).flatMap(l => (l.avant ? [l.avant, l.apres] : [l.apres])))],
  texte: noms => textePartage(r, bacs, noms),
  appel: "Et toi, quel bus te ramène chez toi ?",
  dessiner: (noms, imageBus, hote) => dessinerTicket(accroche(r, bacs), lignesTicket(r, bacs, noms), imageBus, hote),
  description: noms => `Aperçu de ton ticket de bus à partager : « ${accroche(r, bacs)} » ${lignesTicket(r, bacs, noms).map(l => `${l.titre}${l.nom ? ` (${l.nom})` : ""} : ${l.arrets === 0 ? "devant chez moi" : n(l.arrets)}.`).join(" ")}`,
  bouton: "Partager mon ticket",
  choix: "Afficher les noms des candidats",
  discretion: "Sans les noms, ton partage ne dévoile pas tes préférences : il donne juste envie d'essayer. Le lien mène à l'accueil, jamais à ton résultat.",
});

/** À deux : la distance entre les deux maisons, dite comme on parle d'un quartier. Mêmes seuils que l'écran « Ensemble ». */
export const accrocheDuo = (maisons: number) =>
  maisons === 0 ? "Même porte, mêmes idées !" : maisons <= 3 ? "On habite la même rue !" : maisons <= 7 ? "On est du même quartier !" : maisons <= 12 ? "Pas le même quartier !" : "Aux deux bouts de la ligne !";

export function duoAPartager(c: Comparaison, prenoms: readonly [string, string]): APartager {
  const entre = (noms: boolean) => (noms ? `la maison ${de(prenoms[0])} et celle ${de(prenoms[1])}` : "nos deux maisons");
  const distance = (noms: boolean) => `${c.maisons === 0 ? "Aucun arrêt" : n(c.maisons)} entre ${entre(noms)}.`;
  return {
    titre: "Partagez votre ticket",
    invitation: "Et chez vos proches, combien d'arrêts d'une porte à l'autre ? Envoyez-leur votre ticket.",
    bus: ["adore"],
    texte: noms => `${accrocheDuo(c.maisons)} ${distance(noms)} Sur ${c.communes} question${c.communes > 1 ? "s" : ""} en commun : ${c.accord} fois du même côté, ${c.desaccord} fois de côtés opposés.`,
    appel: "Et vous, combien d'arrêts vous séparent ?",
    dessiner: (noms, imageBus, hote) => dessinerDuo(accrocheDuo(c.maisons), { ...c, noms: noms ? prenoms : undefined }, imageBus, hote),
    description: noms => `Aperçu de votre ticket de bus à partager : « ${accrocheDuo(c.maisons)} » ${distance(noms)}`,
    bouton: "Partager notre ticket",
    choix: "Afficher nos prénoms",
    discretion: "Sans les prénoms, le ticket ne dit pas qui vous êtes. Aucun candidat n'y figure, et le lien mène à l'accueil, jamais à votre résultat.",
  };
}
