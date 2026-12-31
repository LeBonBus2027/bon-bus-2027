import { describe, expect, it } from "vitest";
import { placer, recouvrement, rectPastille } from "./etiquettes";

describe("placer", () => {
  it("évite que deux pastilles se recouvrent, même pour des bus collés", () => {
    const cibles = Array.from({ length: 5 }, (_, i) => ({ id: `c${i}`, x: 500 + i * 6, y: 400 + (i % 2) * 8, largeur: 220 }));
    const places = placer(cibles);
    for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) {
      const a = places[i]!, b = places[j]!;
      expect(recouvrement(rectPastille(a.x, a.y, a.largeur), rectPastille(b.x, b.y, b.largeur))).toBe(0);
    }
  });

  it("laisse la pastille d'un bus hors de l'écran à côté de lui, sans la coller au bord", () => {
    const [dehors, dedans] = placer([{ id: "a", x: 900, y: 130, largeur: 120 }, { id: "b", x: 20, y: 130, largeur: 120 }], [], { x1: 0, y1: 0, x2: 360, y2: 260 });
    expect(Math.hypot(dehors!.x - 900, dehors!.y - 130)).toBeLessThan(120);
    expect(dedans!.x - 60).toBeGreaterThanOrEqual(0);
  });

  it("sur un petit téléphone, garde toutes les pastilles dans l'écran et lisibles", () => {
    // 300 petites cartes tirées au hasard (graine fixe) : cinq bus serrés entre la gare et la maison.
    let g = 2027;
    const hasard = () => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648;
    let chevauchements = 0;
    for (let k = 0; k < 300; k++) {
      const cadre = { x1: 0, y1: 0, x2: 360, y2: 260 }, y = 110 + hasard() * 30;
      const cibles = Array.from({ length: 5 }, (_, i) => ({ id: `c${i}`, x: 40 + hasard() * hasard() * 260, y: y + (hasard() - 0.5) * 70, largeur: 108 + hasard() * 52 }));
      const places = placer(cibles, [{ x1: 270, y1: y - 45, x2: 360, y2: y + 10 }, { x1: 0, y1: y - 45, x2: 74, y2: y }], cadre);
      for (const p of places) {
        expect(p.x - p.largeur / 2).toBeGreaterThanOrEqual(0); expect(p.x + p.largeur / 2).toBeLessThanOrEqual(360);
        expect(p.y - 17).toBeGreaterThanOrEqual(0); expect(p.y + 17).toBeLessThanOrEqual(260);
      }
      const vus = places.map(p => ({ x1: p.x - p.largeur / 2, x2: p.x + p.largeur / 2, y1: p.y - 17, y2: p.y + 17 }));
      chevauchements += Number(vus.some((a, i) => vus.some((b, j) => i < j && recouvrement(a, b) > 0)));
    }
    expect(chevauchements).toBeLessThanOrEqual(6);   // 2 % : la place manque parfois vraiment
  });

  it("garde chaque pastille près de son bus", () => {
    const places = placer([{ id: "a", x: 300, y: 300, largeur: 200 }]);
    expect(Math.abs(places[0]!.y - 300)).toBeLessThanOrEqual(42);
  });
});
