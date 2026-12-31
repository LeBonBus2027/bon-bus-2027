/**
 * Ce que l'on partage : le texte (réseaux) et les lignes du ticket (image). Sans nom de candidat par défaut
 * (cahier des charges, section 2). Mêmes mots et mêmes cas que le diaporama (voir revelation.ts).
 */
import { BAC, type Niveau } from "./niveaux";
import { effet, favori, majuscule, type Revelation } from "./revelation";
import type { LigneTicket } from "./ticket";

const n = (k: number) => `${k} arrêt${k > 1 ? "s" : ""}`;
const sarrete = (k: number) => (k === 0 ? "s'arrête pile devant chez moi" : `s'arrête à ${n(k)} de chez moi`);

export function lignesPartage(revelation: Revelation, bacs: Readonly<Record<string, Niveau>>, avecNoms: boolean): string[] {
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
      ? `Un autre, dans le même bac${nomM}, me rapproche le plus : il ${sarrete(k)}.`
      : bac === "inconnu" || !bac
        ? `Celui qui me rapproche le plus${nomM}, je ne le connaissais même pas.`
        : `Celui qui me rapproche le plus${nomM} était dans mon bac « ${BAC[bac]} ».`,
  ];
}

/** Lignes du ticket : bus imaginé → bus réel, avec l'effet de la peinture grattée. */
export function lignesTicket(revelation: Revelation, bacs: Readonly<Record<string, Niveau>>, avecNoms: boolean): LigneTicket[] {
  const { meilleur, decu, inseparables, rapproche } = revelation;
  const ligne = (titre: string, c: typeof meilleur): LigneTicket => {
    const avant = bacs[c.candidat.id] ?? "inconnu", apres = revelation.peinture[c.candidat.id] ?? "bof";
    // Tous au même arrêt : on ne met en avant aucun candidat, le hasard seul l'aurait choisi.
    return { titre, nom: avecNoms && !inseparables ? c.candidat.nom : undefined, avant, apres, arrets: c.trajet.arrets, effet: effet(avant, apres) };
  };
  const lui = ligne(inseparables ? "Tous mes bus au même arrêt" : !rapproche ? "Celui qui me laisse le moins loin"
    : revelation.intuition && !decu ? `${majuscule(favori(revelation, "mon"))} me rapproche bien` : "Celui qui me rapproche le plus", meilleur);
  return decu ? [ligne(majuscule(favori(revelation, "mon")), decu), lui] : [lui];
}
