import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aspiration, battement, copeaux, eclaboussures, eclats, etincelles, fuite, jackpot, nuage, Particules, rideau } from "./particules";

/**
 * Une fausse toile, plus stricte qu'un navigateur : il lève une erreur pour un rayon négatif (et l'animation s'arrête net),
 * mais ignore en silence une opacité impossible (et la particule clignote).
 */
function toile() {
  let opacite = 1;
  const verifier = (...n: number[]) => { if (n.some(x => !Number.isFinite(x))) throw new Error(`coordonnée impossible : ${n}`); };
  const rayon = (...n: number[]) => { if (n.some(x => !(x >= 0))) throw new Error(`rayon négatif : ${n}`); };
  const ctx = {
    get globalAlpha() { return opacite; },
    set globalAlpha(v: number) { if (!(v >= 0 && v <= 1)) throw new Error(`opacité impossible : ${v}`); opacite = v; },
    arc: (x: number, y: number, r: number) => { verifier(x, y); rayon(r); },
    ellipse: (x: number, y: number, a: number, b: number) => { verifier(x, y); rayon(a, b); },
    moveTo: verifier, lineTo: verifier, bezierCurveTo: verifier, quadraticCurveTo: verifier, fillRect: verifier, setTransform: verifier, rotate: verifier, scale: verifier, translate: verifier,
    drawImage: (_: unknown, ...n: number[]) => verifier(...n), createLinearGradient: () => ({ addColorStop: () => undefined }),
    clearRect: () => undefined, beginPath: () => undefined, fill: () => undefined, stroke: () => undefined,
  };
  return { width: 390, height: 844, clientWidth: 390, clientHeight: 844, getContext: () => ctx } as unknown as HTMLCanvasElement;
}

let suivante: FrameRequestCallback | null = null;
beforeEach(() => {
  vi.stubGlobal("window", { devicePixelRatio: 2 });
  vi.stubGlobal("document", { createElement: toile });
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { suivante = f; return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => { suivante = null; });
});
afterEach(() => { vi.unstubAllGlobals(); suivante = null; });

/** Fait défiler les images jusqu'à ce que le moteur s'arrête de lui-même ; rend le temps écoulé, en secondes. */
function derouler(pas: number, maxi = 12) {
  let t = performance.now();
  for (let s = 0; s < maxi; s += pas / 1000) {
    const f = suivante;
    if (!f) return s;
    suivante = null;
    f(t += pas);
  }
  throw new Error("le moteur ne s'arrête pas");
}

const carte = { left: 40, top: 260, width: 310, height: 160 } as DOMRect;
const EFFETS = {
  "les copeaux": () => copeaux(200, 300, 900, -900), "les éclats de peinture": () => eclats(toile(), carte), "la lumière qui fuit": () => [fuite(100, 300, carte)],
  "les battements": () => [0, 0.5, 1].map(k => battement(195, 340, k)), "les étincelles": () => etincelles(carte), "la lumière aspirée": () => aspiration(195, 340, 340, 1.32),
  "le jackpot": () => jackpot(195, 340, 390, 844), "le nuage de poussière": () => nuage(carte), "les éclaboussures": () => eclaboussures(carte),
};

describe("les effets de la révélation", () => {
  // 60 images par seconde, un téléphone lent, et une cadence qui ne tombe jamais juste.
  for (const pas of [16.7, 40, 7.3]) for (const [nom, effet] of Object.entries(EFFETS)) {
    it(`${nom} : de la première à la dernière image, sans erreur (${pas} ms par image)`, () => {
      const p = new Particules(toile());
      for (let k = 0; k < 6; k++) p.ajouter(...effet());
      expect(derouler(pas)).toBeGreaterThan(0.2);
    });
  }

  it("la boue prévient quand elle touche le bus, puis quand elle couvre tout, une seule fois chacune", () => {
    const etapes: string[] = [], p = new Particules(toile());
    p.poser(rideau(390, 844, 308, () => etapes.push("touche"), () => etapes.push("couvert")));
    derouler(16.7);
    expect(etapes).toEqual(["touche", "couvert"]);
  });

  it("un effet lancé après la fin du précédent repart", () => {
    const p = new Particules(toile());
    p.ajouter(...nuage(carte)); derouler(16.7);
    p.ajouter(...jackpot(195, 340, 390, 844)); expect(suivante).not.toBeNull(); derouler(16.7);
  });
});
