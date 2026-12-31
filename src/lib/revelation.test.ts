import { describe, expect, it } from "vitest";
import type { Classe } from "./calcul";
import { questions, type Candidat } from "./donnees";
import type { Niveau } from "./niveaux";
import { de } from "./francais";
import { accroche, lignesPartage, lignesTicket, trajetAPartager } from "./partage";
import { effet, morale, peintures, reveler, rejeu } from "./revelation";

/** Les textes utilisent des espaces insécables (typographie française) : on compare sans en tenir compte. */
const norm = (s: string) => s.replace(/ /g, " ");

const cand = (id: string, d: number): Classe<Candidat> => ({
  candidat: { id, nom: id.toUpperCase(), parti: "", url_source: "" },
  trajet: { etapes: [], distance: d, arrets: Math.round(d), couverture: 1, incomplet: false },
});

describe("reveler", () => {
  const classement = [cand("a", 2), cand("b", 4), cand("c", 6), cand("d", 9), cand("e", 13)];

  it("salue l'intuition quand le favori est le plus proche", () => {
    const r = reveler(classement, { a: "adore", b: "bof", c: "bof", d: "pas", e: "jamais" } satisfies Record<string, Niveau>);
    expect(r.intuition).toBe(true);
    expect(norm(r.message)).toContain("Ton intuition était la bonne");
  });

  it("compare le plus beau bus au plus proche sinon, et signale le demi-tour", () => {
    const r = reveler(classement, { a: "jamais", b: "bof", c: "bof", d: "pas", e: "adore" });
    expect(r.decu?.candidat.id).toBe("e");
    expect(norm(r.message)).toContain("Ton coup de cœur, E, s'arrête à 13 arrêts de chez toi.");
    expect(norm(r.message)).toContain("parti dans l'autre sens");
    expect(norm(r.message)).toContain("dans ton bac « Jamais »");
  });

  it("prend le favori le plus éloigné quand il y en a plusieurs", () => {
    const r = reveler(classement, { a: "bof", b: "adore", c: "pas", d: "adore", e: "jamais" });
    expect(r.decu?.candidat.id).toBe("d");
    expect(norm(r.message)).toContain("Un de tes coups de cœur, D,");
  });

  it("gratte tous les bus : grands écarts d'abord (le plus grand en premier), puis réussites, puis le reste", () => {
    // Peintures : a luxe, b neuf, c correct, d cabossé, e épave.
    const r = reveler(classement, { a: "bof", b: "bof", c: "bof", d: "adore", e: "adore" });
    expect(r.focus.map(c => c.candidat.id)).toEqual(["e", "d", "a", "b", "c"]);
    // « Jamais » resté épave : pas de mise en avant, il garde sa place dans le classement.
    const r2 = reveler(classement, { a: "adore", b: "bof", c: "bof", d: "bof", e: "jamais" });
    expect(r2.focus.map(c => c.candidat.id)).toEqual(["a", "b", "c", "d", "e"]);
    expect(new Set(r2.focus).size).toBe(classement.length);
  });

  it("reste correct si tout le monde est inconnu", () => {
    const tous = Object.fromEntries(classement.map(c => [c.candidat.id, "inconnu" as Niveau]));
    const r = reveler(classement, tous);
    expect(r.decu).toBeUndefined();
    expect(r.intuition).toBe(false);
    expect(norm(r.message)).toContain("Le bus qui te rapproche le plus, c'est A");
  });
});

describe("les cas où une phrase toute faite mentirait", () => {
  const tous = (n: Niveau, c: readonly { candidat: { id: string } }[]) => Object.fromEntries(c.map(x => [x.candidat.id, n]));
  const lire = (c: Parameters<typeof reveler>[0], bacs: Record<string, Niveau>) => {
    const r = reveler(c, bacs, () => 0);
    return { r, tout: norm([r.message, r.metaphore, morale(r), ...lignesPartage(r, bacs, true), ...lignesTicket(r, bacs, true).map(l => l.titre)].join(" ")) };
  };

  it("tous les bus dans le même bac : ni intuition, ni favori", () => {
    for (const n of ["adore", "bof", "jamais"] as const) expect(lire([cand("a", 9), cand("b", 12)], tous(n, [cand("a", 9), cand("b", 12)])).tout, n).not.toMatch(/intuition|coup de cœur|préféré/);
  });
  it("rien au-dessus de « Bof » : pas de coup de cœur", () => {
    expect(lire([cand("a", 6), cand("b", 12)], { a: "jamais", b: "bof" }).tout).not.toMatch(/intuition|coup de cœur|préféré/);
  });
  it("aucun bus ne se rapproche : on ne dit pas qu'il te rapproche", () => {
    const { r, tout } = lire([cand("a", 12), cand("b", 14)], { a: "adore", b: "bof" });
    expect(tout).toContain("Aucun de tes bus ne te rapproche de chez toi.");
    expect(tout).not.toMatch(/intuition|rapproche le plus|vers chez toi : |roule bien/);
    expect(r.intuition).toBe(false);
  });
  it("tous au même arrêt : personne n'est désigné", () => {
    const c = [cand("a", 10), cand("b", 10), cand("c", 10)];
    const { r, tout } = lire(c, { a: "adore", b: "bof", c: "jamais" });
    expect(tout).toContain("tes réponses ne les départagent pas");
    expect(tout).not.toMatch(/\b[ABC]\b|le plus/);
    expect(new Set(Object.values(r.peinture))).toEqual(new Set(["bof"]));
  });
  it("ex-aequo en tête : on le dit", () => {
    expect(norm(reveler([cand("a", 6), cand("b", 6), cand("c", 9)], { a: "bof", b: "adore", c: "pas" }).message)).toContain("B s'arrête aussi à 6 arrêts.");
  });
  it("bus pile devant la porte : la morale ne dit pas le contraire", () => {
    const { tout } = lire([cand("a", 0), cand("b", 5)], { a: "adore", b: "bof" });
    expect(tout).not.toMatch(/Aucun bus ne te dépose|0 arrêt|à pile/);
  });
});

describe("l'accroche du ticket : l'histoire en quelques mots, un cas à la fois", () => {
  const dire = (arrets: number[], bacs: Niveau[]) => {
    const l = arrets.map((d, i) => cand("abcde"[i]!, d)), b = Object.fromEntries(bacs.map((n, i) => ["abcde"[i]!, n]));
    const r = reveler(l, b, () => 0);
    return { phrase: norm(accroche(r, b)), texte: norm(trajetAPartager(r, b).texte(false)), decors: lignesTicket(r, b, false).map(x => x.decor) };
  };
  it.each<[string, number[], Niveau[], string[]]>([
    ["J'avais vu juste !", [3, 7, 9, 11, 14], ["adore", "bof", "bof", "pas", "jamais"], ["fete"]],
    ["J'avais vu juste… à moitié !", [3, 7, 9, 11, 14], ["adore", "bof", "adore", "pas", "jamais"], ["fumee", "fete"]],
    ["J'avais tout faux !", [2, 5, 8, 10, 14], ["jamais", "bof", "bof", "pas", "adore"], ["boue", "fete"]],
    ["Quelle surprise !", [2, 5, 8, 10, 14], ["inconnu", "bof", "bof", "pas", "adore"], ["boue", "fete"]],
    ["Quelle surprise !", [2, 5, 8, 10, 14], ["pas", "bof", "bof", "pas", "jamais"], ["fete"]],
    ["Mon coup de cœur est en panne !", [2, 5, 8, 10, 14], ["bof", "bof", "bof", "pas", "adore"], ["boue", "fete"]],
    ["Un de mes coups de cœur est en panne !", [2, 5, 8, 10, 14], ["bof", "adore", "bof", "pas", "adore"], ["boue", "fete"]],
    ["Mon bus préféré a calé en route !", [2, 5, 8, 10, 14], ["bof", "bof", "bien", "pas", "jamais"], ["fumee", "fete"]],
    ["Un autre bus passe plus près !", [2, 5, 8, 10, 14], ["bof", "bien", "bof", "pas", "jamais"], ["calme", "fete"]],
    ["J'ai trouvé mon bus !", [2, 5, 8, 10, 14], ["bof", "bof", "bof", "pas", "jamais"], ["fete"]],
    ["Pile devant chez moi !", [0, 5, 8, 10, 14], ["bof", "bof", "bof", "pas", "jamais"], ["fete"]],
    ["Je rentre à pied !", [11, 12, 13, 14, 15], ["adore", "bof", "bof", "pas", "jamais"], ["pas"]],
    ["Je rentre à pied !", [10, 12, 13, 14, 15], ["bof", "bof", "bof", "pas", "adore"], ["boue", "calme"]],
    ["Égalité parfaite !", [8, 8, 8, 8, 8], ["adore", "bof", "bof", "pas", "jamais"], ["calme"]],
  ])("%s", (phrase, arrets, bacs, decors) => {
    const vu = dire(arrets, bacs);
    expect(vu.phrase).toBe(phrase);
    expect(vu.decors).toEqual(decors);
  });
  it("le texte partagé ne se répète pas", () => {
    expect(dire([2, 5, 8, 10, 14], ["bof", "bof", "bof", "pas", "adore"]).texte).toBe("Mon coup de cœur s'arrête à 14 arrêts de chez moi. Celui qui me rapproche le plus était dans mon bac « Bof ».");
    expect(dire([0, 5, 8, 10, 14], ["bof", "bof", "bof", "pas", "jamais"]).texte).toBe("Le bus qui me rapproche le plus s'arrête pile devant chez moi.");
    expect(dire([3, 7, 9, 11, 14], ["adore", "bof", "bof", "pas", "jamais"]).texte).toBe("J'avais vu juste ! Mon coup de cœur est celui qui me rapproche le plus : il s'arrête à 3 arrêts de chez moi.");
  });
});

describe("élision devant un nom", () => {
  it("suit l'oreille", () => {
    expect(["Édouard", "Alice", "Yves", "Hélène", "Yann", "Sam", "Hamza"].map(de)).toEqual(["d'Édouard", "d'Alice", "d'Yves", "d'Hélène", "de Yann", "de Sam", "de Hamza"]);
  });
});

describe("rejeu", () => {
  const parId = new Map(questions.map(q => [q.id, q]));

  it("rejoue question par question en version rapide", () => {
    const ordre = questions.filter(q => q.quiz_rapide).map(q => q.id);
    const reponses = Object.fromEntries(ordre.map(id => [id, 1 as const]));
    const r = rejeu(ordre, reponses, parId);
    expect(r.passages).toHaveLength(20);
  });

  it("rejoue thème par thème en version complète, en gardant toutes les questions", () => {
    const ordre = questions.map(q => q.id);
    const reponses = Object.fromEntries(ordre.map(id => [id, 1 as const]));
    const r = rejeu(ordre, reponses, parId);
    expect(r.passages.length).toBeLessThanOrEqual(10);
    expect(r.ordre).toHaveLength(100);
    expect(r.passages.at(-1)?.index).toBe(99);
  });
});

describe("metaphore", () => {
  const classement = [cand("a", 2), cand("b", 4), cand("c", 6), cand("d", 9), cand("e", 13)];
  const tirages = [() => 0, () => 0.99];

  it("part de la perception et décrit la direction, sans jugement sur le candidat", () => {
    const interdits = /fiable|panne|nul|mauvais|incompétent|menteur|dangereu/i;
    const cas: Record<string, Niveau>[] = [
      { a: "adore", b: "bof", c: "bof", d: "pas", e: "jamais" },
      { a: "jamais", b: "bof", c: "bof", d: "pas", e: "adore" },
      { a: "inconnu", b: "bien", c: "bof", d: "pas", e: "adore" },
      { a: "bien", b: "bof", c: "pas", d: "jamais", e: "adore" },
      { a: "jamais", b: "jamais", c: "jamais", d: "jamais", e: "jamais" },
    ];
    for (const bacs of cas) for (const t of tirages) {
      const m = reveler(classement, bacs, t).metaphore;
      expect(m.length).toBeGreaterThan(20);
      expect(m).not.toMatch(interdits);
      expect(m).not.toMatch(/undefined|Quant à un|Quant à une/);
    }
  });

  it("signale le demi-tour du plus beau bus", () => {
    const m = reveler(classement, { a: "jamais", b: "bof", c: "bof", d: "pas", e: "adore" }, () => 0).metaphore;
    expect(norm(m)).toContain("Tu le voyais comme une épave");
    expect(norm(m)).toContain("Et ton coup de cœur ? Il est parti dans l'autre sens, vers le terminus.");
  });
});

describe("peintures", () => {
  it("donne l'autocar de luxe au plus proche, l'épave au plus loin, et répartit les autres", () => {
    const sept = [1, 3, 4, 6, 8, 9, 14].map((d, i) => cand(`c${i}`, d));
    expect(Object.values(peintures(sept))).toEqual(["adore", "bien", "bien", "bof", "pas", "pas", "jamais"]);
  });
  it("même peinture pour des bus au même nombre d'arrêts ; un seul bus est l'autocar de luxe", () => {
    expect(peintures([cand("a", 2), cand("b", 2), cand("c", 5)])).toEqual({ a: "adore", b: "adore", c: "jamais" });
    // Ex-aequo en queue : tous épaves ; ex-aequo au milieu : rang du milieu de leur groupe.
    expect(Object.values(peintures([2, 6, 11, 11, 11, 11, 11].map((d, i) => cand(`c${i}`, d))))).toEqual(["adore", "bien", "jamais", "jamais", "jamais", "jamais", "jamais"]);
    expect(Object.values(peintures([1, 4, 4, 4, 8, 9, 14].map((d, i) => cand(`c${i}`, d))))).toEqual(["adore", "bien", "bien", "bien", "pas", "pas", "jamais"]);
    expect(peintures([cand("a", 12)])).toEqual({ a: "adore" });
  });
});

describe("effet", () => {
  it("fait briller le favori arrivé premier et tomber en panne le favori arrivé dernier", () => {
    expect(effet("adore", "adore")).toBe("brille");
    expect(effet("adore", "jamais")).toBe("panne");
    expect(effet("bien", "pas")).toBe("cale");
    expect(effet("jamais", "bien")).toBe("envol");
    expect(effet("bof", "bien")).toBe("monte");
    expect(effet("bof", "bof")).toBeNull();
    expect(effet("jamais", "jamais")).toBeNull();
    expect(effet("inconnu", "adore")).toBe("envol");
    expect(effet("inconnu", "pas")).toBeNull();
  });
});
