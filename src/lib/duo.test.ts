import { describe, expect, it } from "vitest";
import type { Position, Reponse } from "./calcul";
import { comparer, type Comparaison, type Partie } from "./duo";
import { accrocheDuo, duoAPartager } from "./partage";

const qs = ["q1", "q2", "q3", "q4"];
const partie = (r: Reponse[]): Partie => ({ bacs: {}, ordre: qs, reponses: Object.fromEntries(qs.map((q, i) => [q, r[i]!])) });
const pos = (p: Position[]) => Object.fromEntries(qs.map((q, i) => [q, p[i]!]));

describe("comparer", () => {
  const positions = { x: pos([2, 2, 2, 2]), y: pos([-2, -2, -2, -2]), z: pos([0, 0, 0, 0]) };

  it("met les maisons au même endroit quand les réponses sont identiques", () => {
    const c = comparer(partie([2, 1, -1, -2]), partie([2, 1, -1, -2]), ["x"], positions);
    expect(c.maisons).toBe(0);
    expect(c.accord).toBe(4);
  });

  it("éloigne au maximum deux personnes opposées sur tout", () => {
    expect(comparer(partie([2, 2, 2, 2]), partie([-2, -2, -2, -2]), ["x"], positions).maisons).toBe(20);
  });

  it("choisit comme bus commun celui qui laisse le plus loin des deux le moins loin possible", () => {
    const c = comparer(partie([2, 2, 2, 2]), partie([-2, -2, -2, -2]), ["x", "y", "z"], positions);
    // x : 0 et 20 ; y : 20 et 0 ; z : 10 et 10 → z est le compromis.
    expect(c.commun.id).toBe("z");
    expect(c.lignes.map(l => l.id).slice(1).sort()).toEqual(["x", "y"]);
    expect(c.lignes.map(l => l.rang)).toEqual([1, 2, 2]);
    expect(c.aussiBien).toBe(0);
  });

  it("départage les ex-aequo au hasard, jamais par ordre alphabétique, et signale l'égalité", () => {
    const memes = { x: pos([2, 2, 2, 2]), y: pos([2, 2, 2, 2]) }, moi = partie([2, 2, 2, 2]);
    const premier = (cles: number[]) => comparer(moi, moi, ["x", "y"], memes, () => cles.shift()!);
    expect(premier([0.1, 0.9]).commun.id).toBe("x");
    expect(premier([0.9, 0.1]).commun.id).toBe("y");
    expect(premier([0.9, 0.1]).aussiBien).toBe(1);
  });

  it("ignore les questions passées par l'un des deux", () => {
    const c = comparer(partie([2, null, 2, 2]), partie([2, 2, null, 2]), ["x"], positions);
    expect(c.communes).toBe(2);
  });
});

describe("le ticket à deux", () => {
  const c = (maisons: number, accord: number, desaccord: number): Comparaison => ({ maisons, communes: 20, accord, desaccord, lignes: [], commun: { id: "x", a: 0, b: 0, rang: 1 }, aussiBien: 0 });
  const norm = (s: string) => s.replace(/\u00a0/g, " ");

  it("dit la distance comme on parle d'un quartier", () => {
    expect([0, 1, 3, 4, 7, 8, 12, 13, 20].map(n => norm(accrocheDuo(n)))).toEqual([
      "Même porte, mêmes idées !", "On habite la même rue !", "On habite la même rue !", "On est du même quartier !", "On est du même quartier !",
      "Pas le même quartier !", "Pas le même quartier !", "Aux deux bouts de la ligne !", "Aux deux bouts de la ligne !"]);
  });
  it("ne donne les prénoms que si on le demande, avec la bonne élision, et tient sur X", () => {
    const d = duoAPartager(c(9, 6, 4), ["Camille", "Alexandre"]);
    expect(norm(d.texte(false))).toBe("Pas le même quartier ! 9 arrêts entre nos deux maisons. Sur 20 questions en commun : 6 fois du même côté, 4 fois de côtés opposés.");
    expect(norm(d.texte(true))).toContain("9 arrêts entre la maison de Camille et celle d'Alexandre.");
    expect(norm(d.description(false))).not.toMatch(/Camille|Alexandre/);
    const long = duoAPartager(c(20, 0, 20), ["Marie-Bernadette", "Jean-Christophe"]);
    expect(`${long.texte(true)} ${long.appel} #LeBonBus2027`.length + 24).toBeLessThanOrEqual(280);
  });
  it("à une porte ou à un arrêt : pas de faute d'accord", () => {
    expect(norm(duoAPartager(c(0, 20, 0), ["A", "B"]).texte(false))).toContain("Aucun arrêt entre nos deux maisons.");
    expect(norm(duoAPartager(c(1, 18, 0), ["A", "B"]).texte(false))).toContain("1 arrêt entre nos deux maisons.");
  });
});
