import { tirageCrypto } from "./aleatoire";
import { R0, type Classe, type Reponse } from "./calcul";
import { grandTheme, type Candidat, type Question } from "./donnees";
import { de } from "./francais";
import { BAC, ORDRE_BEAUTE, type Niveau } from "./niveaux";

export interface Passage { index: number; libelle: string }

/**
 * Ordre de rejeu et points d'arrêt de l'animation.
 * Version rapide : une étape par question répondue. Version complète : une étape par grand thème.
 */
export function rejeu(ordre: readonly string[], reponses: Readonly<Record<string, Reponse>>, parId: ReadonlyMap<string, Question>) {
  const repondues = ordre.filter(id => (reponses[id] ?? null) !== null);
  if (repondues.length <= 20) {
    return { ordre: repondues, passages: repondues.map((_, i) => ({ index: i, libelle: `Question ${i + 1} sur ${repondues.length}` })) };
  }
  const themes: string[] = [];
  for (const id of repondues) {
    const t = grandTheme(parId.get(id)!);
    if (!themes.includes(t)) themes.push(t);
  }
  const trie = themes.flatMap(t => repondues.filter(id => grandTheme(parId.get(id)!) === t));
  const passages: Passage[] = themes.map(t => ({ index: trie.findLastIndex(id => grandTheme(parId.get(id)!) === t), libelle: t }));
  return { ordre: trie, passages };
}

export interface Revelation {
  meilleur: Classe<Candidat>;
  /** Ton favori qui te laisse plus loin que le meilleur : le plus éloigné de ton plus beau bac (« J'adore » ou « Plutôt bien »). */
  decu?: Classe<Candidat>;
  focus: Classe<Candidat>[];
  /** « Tout le monde descend » : les 3 bus qui s'arrêtent le plus près. */
  podium: Classe<Candidat>[];
  /** Ton plus beau bac occupé (« J'adore » s'il n'est pas vide, etc.). */
  haut?: Niveau;
  plusieursFavoris: boolean;
  /** Peinture grattée de chaque bus de la gare, d'après son rang (voir peintures). */
  peinture: Record<string, Peinture>;
  message: string;
  /** Petite morale imagée : ce que tu voyais du bus, puis où il va vraiment. */
  metaphore: string;
  /** Le meilleur était un de tes favoris (et il te rapproche vraiment). */
  intuition: boolean;
  /** Tous les bus de ta gare s'arrêtent au même endroit : aucun n'est « le plus proche ». */
  inseparables: boolean;
  /** Le meilleur s'arrête plus près que la gare. */
  rapproche: boolean;
}

/** Ce que l'utilisateur voyait, selon le bac où il a rangé le candidat (sa perception, pas un jugement). Mêmes noms de bus que partout. */
export const VU: Record<Niveau, string> = {
  adore: "un autocar de luxe", bien: "un bus neuf", bof: "un bus correct",
  pas: "un bus cabossé", jamais: "une épave", inconnu: "un bus gris",
};

export const arrets = (n: number) => (n === 0 ? "pile devant ta porte" : `${n}\u00a0arrêt${n > 1 ? "s" : ""}`);
/** Pour les afficheurs et les colonnes étroites : « 9 arrêts », « à ta porte ». */
export const arretsCourts = (n: number) => (n === 0 ? "à ta porte" : arrets(n));
/** « s'arrête à 9 arrêts de chez toi », « s'arrête pile devant ta porte ». */
export const sarrete = (n: number) => (n === 0 ? `s'arrête ${arrets(0)}` : `s'arrête à ${arrets(n)} de chez toi`);

/** Le bac de départ, sans accord : on ne connaît pas le genre des candidats, et on ne le devine pas. */
const rangement = (niveau: Niveau | undefined) =>
  (!niveau || niveau === "inconnu" ? "un bus que tu ne connaissais pas" : `dans ton bac « ${BAC[niveau]} »`);

/** « coup de cœur » seulement pour « J'adore » ; pour « Plutôt bien », « bus préféré ». Au pluriel quand il y en a plusieurs. */
export function favori(r: Pick<Revelation, "haut" | "plusieursFavoris">, toi: "ton" | "mon"): string {
  const tes = toi === "ton" ? "tes" : "mes", nom = r.haut === "adore" ? ["coup de cœur", "coups de cœur"] : ["bus préféré", "bus préférés"];
  return r.plusieursFavoris ? `un de ${tes} ${nom[1]}` : `${toi} ${nom[0]}`;
}
export const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Où s'arrête un favori qui te laisse plus loin que le meilleur : seulement le fait mesuré. */
const ecart = (d: Classe<Candidat>) => {
  const n = d.trajet.arrets;
  return n > R0 ? "il est parti dans l'autre sens, vers le terminus" : n === R0 ? "il est resté au niveau de la gare" : "il s'est arrêté plus loin";
};

/**
 * Métaphore de fin. Règles : partir de la perception (« tu le voyais comme… »), puis du seul fait mesuré,
 * la direction du bus. Jamais de jugement sur le candidat (fiabilité, qualité…), jamais d'accord au genre de l'utilisateur.
 * Une image n'est utilisée que si elle est vraie : pas de « vers chez toi » pour un bus qui s'en éloigne, pas de surprise s'il n'y en a pas.
 */
function metaphore(r: Omit<Revelation, "metaphore" | "message">, bac: Niveau, tirage: () => number): string {
  const un = (l: string[]) => l[Math.floor(tirage() * l.length)]!;
  if (r.inseparables) return "Tous les bus sont au même arrêt : pour l'instant, rien ne les sépare.";
  if (!r.rapproche) {
    return r.meilleur.trajet.arrets === R0
      ? "Aucun bus de ta gare ne roule vers chez toi. Il reste celui qui n'est pas parti dans l'autre sens."
      : "Aucun bus de ta gare ne roule vers chez toi. Il reste celui qui s'en éloigne le moins.";
  }
  const vu = VU[bac];
  if (r.intuition) {
    return un([
      `Tu le voyais comme ${vu}, et l'apparence ne trompait pas : c'est bien lui qui te rapproche le plus.`,
      "Ton intuition était la bonne : ce bus-là roule bien vers chez toi.",
    ]);
  }
  const debut = bac === "inconnu"
    ? un([
        "Tu ne connaissais même pas ce bus. C'est pourtant lui qui te rapproche le plus.",
        "Un bus que tu n'avais jamais remarqué… et c'est celui qui te rapproche le plus.",
      ])
    : bac === "pas" || bac === "jamais"
      ? un([
          `Tu le voyais comme ${vu}. Pourtant, c'est lui qui te rapproche le plus.`,
          "Ce bus-là, tu l'aurais laissé passer sans un regard. C'est pourtant lui qui roule vers chez toi.",
        ])
      : r.decu
        ? un([
            `Tu le voyais comme ${vu}, pas comme le meilleur. C'est pourtant lui qui te rapproche le plus.`,
            "Ce n'est pas lui que tu attendais en premier. C'est pourtant lui qui te rapproche le plus.",
          ])
        : `Tu le voyais comme ${vu}. C'est lui qui te rapproche le plus.`;
  if (!r.decu) return debut;
  const quoi = favori(r, "ton");
  if (r.plusieursFavoris) return `${debut} ${majuscule(quoi)}, lui, ${ecart(r.decu).slice(3)}.`;
  return `${debut} ${un([`Et ${quoi} ? ${majuscule(ecart(r.decu))}.`, `Quant à ${quoi}, ${ecart(r.decu)}.`])}`;
}

/** Le verdict en une à trois phrases. Chaque cas a la sienne : on n'affirme que ce que les arrêts affichés montrent. */
function verdict(r: Omit<Revelation, "metaphore" | "message">, classement: readonly Classe<Candidat>[], bacs: Readonly<Record<string, Niveau>>): string {
  const n = r.meilleur.candidat.nom, nm = r.meilleur.trajet.arrets, bac = rangement(bacs[r.meilleur.candidat.id]);
  if (r.inseparables) {
    return nm === R0
      ? "Tous tes bus sont au niveau de la gare : tes réponses ne les départagent pas."
      : `Tous tes bus s'arrêtent au même endroit (${arrets(nm)}) : tes réponses ne les départagent pas.`;
  }
  const phrases: string[] = [];
  if (!r.rapproche) {
    phrases.push(`Aucun de tes bus ne te rapproche de chez toi. Celui qui te laisse le moins loin, c'est ${n} (${arrets(nm)}), ${bac}.`);
  } else if (r.decu) {
    phrases.push(r.intuition
      ? `${n}, ${bac}, est bien le bus qui te rapproche le plus (${arrets(nm)}).`
      : `${majuscule(favori(r, "ton"))}, ${r.decu.candidat.nom}, ${sarrete(r.decu.trajet.arrets)}.`);
    if (r.intuition) phrases.push(`Mais ${r.decu.candidat.nom}, dans le même bac, ${sarrete(r.decu.trajet.arrets)}.`);
    if (r.decu.trajet.arrets > R0) phrases.push("Son bus est même parti dans l'autre sens, vers le terminus.");
    if (!r.intuition) phrases.push(`Celui qui te rapproche le plus, c'est ${n} (${arrets(nm)}), ${bac}.`);
  } else if (r.intuition) {
    phrases.push(`Ton intuition était la bonne : ${n}, ${bac}, est le bus qui te rapproche le plus (${arrets(nm)}).`);
  } else {
    phrases.push(`Le bus qui te rapproche le plus, c'est ${n} (${arrets(nm)}), ${bac}.`);
  }
  // Autres bus au même arrêt que lui : le site affiche des arrêts, il ne peut pas dire « le plus » sans le préciser.
  const autres = classement.filter(c => c !== r.meilleur && c.trajet.arrets === nm);
  const aussi = nm === 0 ? arrets(0) : `à ${arrets(nm)}`;
  if (autres.length) phrases.push(autres.length === 1 ? `${autres[0]!.candidat.nom} s'arrête aussi ${aussi}.` : `${autres.length}\u00a0autres bus s'arrêtent aussi ${aussi}.`);
  if (r.meilleur.trajet.incomplet) phrases.push(`La position ${de(n)} est inconnue sur beaucoup de tes questions : ce résultat est à prendre avec prudence.`);
  return phrases.join(" ");
}

/** La morale, sous le verdict : la phrase du jeu, sauf quand le résultat la contredit. */
export function morale(r: Revelation): string {
  if (r.meilleur.trajet.arrets === 0) return "Un bus qui te dépose pile devant chez toi, c'est rare. D'habitude, on prend celui qui rapproche le plus.";
  const debut = "Aucun bus ne te dépose pile devant chez toi.";
  if (r.inseparables) return `${debut} Et cette fois, rien ne départage les tiens.`;
  return r.rapproche ? `${debut} Prends celui qui te rapproche le plus.` : `${debut} Et cette fois, aucun des tiens ne t'en rapproche.`;
}

/**
 * « Gratter la peinture » montre tous les bus de ta gare, dans l'ordre de l'histoire : d'abord les grands écarts
 * (un bus que tu voyais beau devenu cabossé ou épave, le plus grand écart en premier), puis tes réussites
 * (« J'adore » vraiment autocar de luxe), puis les autres, dans l'ordre du classement.
 */
export function reveler(classement: readonly Classe<Candidat>[], bacs: Readonly<Record<string, Niveau>>, tirage: () => number = tirageCrypto): Revelation {
  const meilleur = classement[0]!, nm = meilleur.trajet.arrets;
  const haut = ORDRE_BEAUTE.find(n => classement.some(c => bacs[c.candidat.id] === n));
  // Tes favoris : ton plus beau bac, s'il est vraiment positif et s'il distingue certains bus des autres.
  const duHaut = classement.filter(c => bacs[c.candidat.id] === haut);
  const favoris = (haut === "adore" || haut === "bien") && duHaut.length < classement.length ? duHaut : [];
  const beau = favoris.at(-1);
  const peinture = peintures(classement);
  const priorite = (c: Classe<Candidat>) => {
    const avant = bacs[c.candidat.id] ?? "inconnu", apres = peinture[c.candidat.id]!, e = effet(avant, apres);
    return e === "panne" ? -ORDRE_BEAUTE.indexOf(apres) + ORDRE_BEAUTE.indexOf(avant) - 10 : e === "brille" ? 0 : 1;
  };
  const focus = classement.map((c, i) => ({ c, i, p: priorite(c) })).sort((a, b) => a.p - b.p || a.i - b.i).map(x => x.c);
  const inseparables = classement.length > 1 && classement.every(c => c.trajet.arrets === nm);
  const rapproche = nm < R0;
  const base = {
    meilleur, haut, peinture, focus, inseparables, rapproche, podium: classement.slice(0, 3),
    decu: beau && beau.trajet.arrets > nm ? beau : undefined,
    plusieursFavoris: favoris.length > 1,
    intuition: rapproche && !inseparables && favoris.includes(meilleur),
  };
  return { ...base, message: verdict(base, classement, bacs), metaphore: metaphore(base, bacs[meilleur.candidat.id] ?? "inconnu", tirage) };
}

export type Peinture = Exclude<Niveau, "inconnu">;

/**
 * Peinture grattée : ce que vaut vraiment chaque bus POUR TOI, d'après son rang parmi tes bus (pas sa distance).
 * Le plus proche devient l'autocar de luxe, le plus éloigné l'épave ; les rangs intermédiaires se répartissent
 * régulièrement sur les 5 niveaux. Des bus au même nombre d'arrêts ont la même peinture : tous de luxe s'ils sont en tête, tous épaves s'ils sont en queue, sinon celle du milieu de leur groupe. Tous au même arrêt : rien ne les distingue, tous « bus correct ». Même règle pour tous.
 */
export function peintures(classement: readonly Classe<Candidat>[]): Record<string, Peinture> {
  const n = classement.length;
  if (n > 1 && classement.every(c => c.trajet.arrets === classement[0]!.trajet.arrets)) return Object.fromEntries(classement.map(c => [c.candidat.id, "bof" as const]));
  return Object.fromEntries(classement.map((c): [string, Peinture] => {
    // Ex-aequo (même nombre d'arrêts) : en tête, tous autocars de luxe ; en queue, tous épaves ; entre les deux, le rang du milieu du groupe.
    const egal = (x: Classe<Candidat>) => x.trajet.arrets === c.trajet.arrets;
    const premier = classement.findIndex(egal), dernier = classement.findLastIndex(egal);
    const rang = premier === 0 ? 0 : dernier === n - 1 ? n - 1 : (premier + dernier) / 2;
    return [c.candidat.id, n < 2 ? "adore" : ORDRE_BEAUTE[Math.round((rang * (ORDRE_BEAUTE.length - 1)) / (n - 1))] as Peinture];
  }));
}

/**
 * Animation de la peinture grattée, selon l'écart entre le bac de départ et la peinture :
 * brille (« J'adore » et vraiment le plus beau),
 * panne (chute de 3 niveaux ou plus), cale (chute de 1 ou 2),
 * envol (montée de 2 niveaux ou plus, ou bus inconnu devenu autocar de luxe), monte (montée de 1).
 */
export type Effet = "brille" | "panne" | "cale" | "envol" | "monte";
export function effet(avant: Niveau, apres: Peinture): Effet | null {
  const a = ORDRE_BEAUTE.indexOf(apres);
  if (avant === "adore" && apres === "adore") return "brille";
  if (avant === "inconnu") return a === 0 ? "envol" : null;
  const ecart = a - ORDRE_BEAUTE.indexOf(avant);
  return ecart >= 3 ? "panne" : ecart >= 1 ? "cale" : ecart <= -2 ? "envol" : ecart === -1 ? "monte" : null;
}

/** Ce que dit l'animation, pour les lecteurs d'écran et quand les animations sont coupées. */
export const EFFET: Record<Effet, string> = { brille: "Il brille", panne: "En panne", cale: "Il cale", envol: "Belle surprise", monte: "Il monte en gamme" };

/** Rang affiché : le même pour les bus au même arrêt (1, 1, 3…), puisqu'à l'écran rien ne les distingue. */
export const rangAffiche = (classement: readonly Classe<Candidat>[], c: Classe<Candidat>) => classement.findIndex(x => x.trajet.arrets === c.trajet.arrets) + 1;
