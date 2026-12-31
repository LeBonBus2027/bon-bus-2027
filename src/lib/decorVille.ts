/**
 * Le décor de la ville en perspective (rues, immeubles, canal, parc), dessiné sur un canvas sous les bus.
 * Un canvas plutôt que du SVG : la caméra bouge à chaque image, et seuls les pâtés de maisons visibles sont redessinés.
 * La ville est tirée avec une graine fixe, sans aucun lien avec les candidats : tout le monde voit la même.
 */
import { graine } from "./aleatoire";
import type { Vue } from "./camera";
import { avenue, CANAL, COLS, DX, DY, GARE, MAISON, PARC, PLACETTES, PONTS, px, ROWS, TERMINUS } from "./ville";

interface Palette {
  chaussee: string; ligne: string; trottoir: string; bord: string; herbe: string; herbe2: string; eau: string; eau2: string; quai: string;
  murs: string[]; toits: string[]; vitre: string; allumee: string; feuille: string; feuille2: string; ombre: string; texte: string; lampe: string | null; voile: string;
}
const JOUR: Palette = {
  chaussee: "#7488a1", ligne: "#e8eef5", trottoir: "#dce4ec", bord: "#b9c6d4", herbe: "#a5d08f", herbe2: "#8cc27c", eau: "#5fb3d9", eau2: "#8fd0ea", quai: "#c7d0da",
  murs: ["#f7efe2", "#f0c9a4", "#e8a184", "#a5cecb", "#f5dc93", "#e9e4f0"], toits: ["#6f87a4", "#cf7058", "#8fa3b8", "#d98b6a"],
  vitre: "#5d86a8", allumee: "#7fa9c6", feuille: "#4f9a6a", feuille2: "#76b56f", ombre: "rgb(11 31 58 / 0.16)", texte: "#0f4c70", lampe: null, voile: "rgb(232 240 247 / 0.34)",
};
const NUIT: Palette = {
  chaussee: "#1b2744", ligne: "#7d8db0", trottoir: "#34436a", bord: "#28365a", herbe: "#28504c", herbe2: "#2f5f58", eau: "#17406b", eau2: "#2d6397", quai: "#3c4b73",
  murs: ["#56648a", "#64587c", "#6b4d70", "#3c6287", "#69667e", "#58598a"], toits: ["#263760", "#4a3554", "#2c3f66", "#54405a"],
  vitre: "#2a3b62", allumee: "#ffd873", feuille: "#1f4a4c", feuille2: "#2f6660", ombre: "rgb(4 9 20 / 0.35)", texte: "#aebbd8", lampe: "rgb(255 216 115 / 0.22)", voile: "rgb(16 27 52 / 0.2)",
};

/** Éclaircit (f > 0) ou assombrit (f < 0) une couleur. */
const nuances = new Map<string, string>();
const nuance = (hex: string, f: number) => {
  const cle = hex + f, deja = nuances.get(cle);
  if (deja) return deja;
  const teinte = melange(hex, f);
  nuances.set(cle, teinte);
  return teinte;
};
const melange = (hex: string, f: number) => {
  const cible = f > 0 ? 255 : 12, a = Math.abs(f);
  return "#" + [1, 3, 5].map(k => Math.round(parseInt(hex.slice(k, k + 2), 16) * (1 - a) + cible * a).toString(16).padStart(2, "0")).join("");
};

interface Lot { u0: number; u1: number; v0: number; v1: number; h: number; mur: number; toit: number; pointu: boolean; graine: number }
interface Arbre { u: number; v: number; r: number }
interface Pate { i: number; j: number; x: number; y: number; genre: "bati" | "parc" | "eau" | "libre"; lots: Lot[]; arbres: Arbre[] }

const EXT = { i0: -13, i1: COLS + 11, j0: -13, j1: ROWS + 12 };
const LIBRES = [[MAISON[0], MAISON[1] - 1], [GARE[0] - 1, GARE[1] - 1], [TERMINUS[0] - 1, TERMINUS[1]]];
const dansParc = (i: number, j: number) => i >= PARC.i && i < PARC.i + PARC.w && j >= PARC.j && j < PARC.j + PARC.h;

const PATES: Pate[] = (() => {
  const t = graine(1789), liste: Pate[] = [];
  for (let i = EXT.i0; i < EXT.i1; i++) for (let j = EXT.j0; j < EXT.j1; j++) {
    const [x, y] = px([i + 0.5, j + 0.5]);
    const genre = j === CANAL ? "eau" : dansParc(i, j) ? "parc" : LIBRES.some(l => l[0] === i && l[1] === j) || t() < 0.05 ? "libre" : "bati";
    const lots: Lot[] = [], arbres: Arbre[] = [];
    const lot = (u0: number, u1: number, v0: number, v1: number, h: number, pointu: boolean) =>
      lots.push({ u0, u1, v0, v1, h, pointu, mur: Math.floor(t() * 6), toit: Math.floor(t() * 4), graine: Math.floor(t() * 1e6) });
    if (genre === "bati") {
      const plan = t();
      if (plan < 0.3) for (const u of [0.24, 0.53]) for (const v of [0.24, 0.53]) lot(u, u + 0.23, v, v + 0.23, 9 + t() * 9, true);
      else if (plan < 0.55) { lot(0.24, 0.76, 0.24, 0.46, 15 + t() * 11, false); lot(0.24, 0.48, 0.54, 0.76, 9 + t() * 9, true); lot(0.53, 0.76, 0.54, 0.76, 9 + t() * 7, true); }
      else if (plan < 0.78) { lot(0.24, 0.46, 0.24, 0.76, 14 + t() * 12, t() < 0.4); lot(0.54, 0.76, 0.24, 0.48, 10 + t() * 9, true); lot(0.54, 0.76, 0.54, 0.76, 8 + t() * 9, true); }
      else { lot(0.27, 0.73, 0.27, 0.73, 20 + t() * 14, false); }
      if (t() < 0.6) arbres.push({ u: 0.88, v: 0.2 + t() * 0.6, r: 4 + t() * 2 });
      if (t() < 0.5) arbres.push({ u: 0.2 + t() * 0.6, v: 0.88, r: 4 + t() * 2 });
    } else if (genre === "parc" || genre === "libre") {
      const speciale = LIBRES.some(l => l[0] === i && l[1] === j);
      for (let k = 0; k < (speciale ? 0 : 7); k++) arbres.push({ u: 0.16 + t() * 0.68, v: 0.16 + t() * 0.68, r: 5 + t() * 4 });
    }
    arbres.sort((a, b) => a.u + a.v - b.u - b.v);
    liste.push({ i, j, x, y, genre, lots, arbres });
  }
  // Du fond vers l'avant : ce qui est devant recouvre ce qui est derrière.
  return liste.sort((a, b) => a.i + a.j - b.i - b.j || a.i - b.i);
})();

type Ctx = CanvasRenderingContext2D;

export function dessinerVille(ctx: Ctx, vue: Vue, largeur: number, hauteur: number, densite: number, nuit: boolean) {
  const P = nuit ? NUIT : JOUR, k = (largeur * densite) / vue[2];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = P.chaussee; ctx.fillRect(0, 0, largeur * densite, hauteur * densite);
  ctx.setTransform(k, 0, 0, k, -vue[0] * k, -vue[1] * k);
  const visible = (x: number, y: number, m = 0) => x > vue[0] - DX - m && x < vue[0] + vue[2] + DX + m && y > vue[1] - DY - m && y < vue[1] + vue[3] + DY + 45 + m;
  const pt = (i: number, j: number, z = 0): [number, number] => { const [x, y] = px([i, j]); return [x, y - z]; };
  const poly = (couleur: string, ...pts: [number, number][]) => { ctx.fillStyle = couleur; ctx.beginPath(); pts.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const dalle = (couleur: string, i0: number, j0: number, i1: number, j1: number, z = 0) => poly(couleur, pt(i0, j0, z), pt(i1, j0, z), pt(i1, j1, z), pt(i0, j1, z));
  const arbre = (x: number, y: number, r: number) => {
    ctx.fillStyle = P.ombre; ctx.beginPath(); ctx.ellipse(x + 2, y, r * 0.95, r * 0.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = P.feuille; ctx.beginPath(); ctx.arc(x, y - r * 1.15, r, 0, 7); ctx.fill();
    ctx.fillStyle = P.feuille2; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 1.4, r * 0.62, 0, 7); ctx.fill();
  };

  // 1. Le sol : trottoirs, parc, canal.
  const vus = PATES.filter(p => visible(p.x, p.y));
  const T = 0.13;
  for (const p of vus) {
    const { i, j } = p;
    if (p.genre === "eau") {
      dalle(P.quai, i - 0.01, j + 0.1, i + 1.01, j + 0.9); dalle(P.eau, i - 0.01, j + 0.2, i + 1.01, j + 0.86);
      ctx.strokeStyle = P.eau2; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.beginPath();
      for (const [a, b] of [[0.2, 0.4], [0.62, 0.62], [0.4, 0.76]]) { ctx.moveTo(...pt(i + a!, j + b!)); ctx.lineTo(...pt(i + a! + 0.16, j + b!)); }
      ctx.stroke();
    } else if (p.genre === "parc") dalle(P.herbe, i + (i === PARC.i ? T : -0.01), j + (j === PARC.j ? T : -0.01), i + (i === PARC.i + PARC.w - 1 ? 1 - T : 1.01), j + (j === PARC.j + PARC.h - 1 ? 1 - T : 1.01));
    else { dalle(P.bord, i + T, j + T, i + 1 - T, j + 1 - T, -2); dalle(p.genre === "libre" ? P.herbe : P.trottoir, i + T, j + T, i + 1 - T, j + 1 - T); }
  }
  // Allée et bassin du parc.
  const [cx, cy] = px([PARC.i + 1, PARC.j + 1]);
  if (visible(cx, cy, 90)) {
    ctx.strokeStyle = P.trottoir; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(...pt(PARC.i + T, PARC.j + 1)); ctx.lineTo(...pt(PARC.i + 2 - T, PARC.j + 1)); ctx.moveTo(...pt(PARC.i + 1, PARC.j + T)); ctx.lineTo(...pt(PARC.i + 1, PARC.j + 2 - T)); ctx.stroke();
    ctx.fillStyle = P.trottoir; ctx.beginPath(); ctx.ellipse(cx, cy, 27, 15, 0, 0, 7); ctx.fill(); ctx.fillStyle = P.eau; ctx.beginPath(); ctx.ellipse(cx, cy, 19, 10.5, 0, 0, 7); ctx.fill();
  }
  // Placettes : une rue fermée devient un bout de trottoir planté.
  for (const [a, b] of PLACETTES) {
    const [ax, ay] = px(a); if (!visible(ax, ay, 40)) continue;
    const long = a[1] === b[1];
    dalle(P.trottoir, a[0] + (long ? T + 0.02 : -T - 0.01), a[1] + (long ? -T - 0.01 : T + 0.02), b[0] + (long ? -T - 0.02 : T + 0.01), b[1] + (long ? T + 0.01 : -T - 0.02));
    for (const f of [0.3, 0.5, 0.7]) arbre(...pt(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f), 5);
  }
  // Ponts.
  for (let i = EXT.i0; i <= EXT.i1; i++) {
    if (!(i >= 0 && i < COLS ? PONTS.includes(i) : i % 3 === 0)) continue;
    const [x, y] = px([i, CANAL + 0.5]); if (!visible(x, y, 30)) continue;
    dalle(P.bord, i - 0.18, CANAL + 0.08, i + 0.18, CANAL + 0.92, -3); dalle(P.trottoir, i - 0.18, CANAL + 0.08, i + 0.18, CANAL + 0.92); dalle(P.chaussee, i - T, CANAL, i + T, CANAL + 1);
  }

  // 2. Marquages : pointillés blancs, et le jaune signal sur les grands axes.
  for (const grande of [false, true]) {
    ctx.strokeStyle = grande ? "#ffcd00" : P.ligne; ctx.globalAlpha = grande ? 1 : 0.55; ctx.lineWidth = grande ? 3 : 1.3; ctx.lineCap = "butt"; ctx.setLineDash(grande ? [] : [6, 7]); ctx.beginPath();
    for (let i = EXT.i0; i <= EXT.i1; i++) for (let j = EXT.j0; j <= EXT.j1; j++) {
      const [x, y] = px([i, j]); if (!visible(x, y, 60)) continue;
      for (const [a, b, horizontal] of [[i + 1, j, true], [i, j + 1, false]] as [number, number, boolean][]) {
        if (avenue([i, j], [a, b]) !== grande) continue;
        if (!horizontal && j === CANAL && !(i >= 0 && i < COLS ? PONTS.includes(i) : i % 3 === 0)) continue;
        if (horizontal ? j === PARC.j + 1 && i >= PARC.i && i < PARC.i + PARC.w : i === PARC.i + 1 && j >= PARC.j && j < PARC.j + PARC.h) continue;
        if (PLACETTES.some(([p, q]) => p[0] === i && p[1] === j && q[0] === a && q[1] === b)) continue;
        ctx.moveTo(...pt(i + (horizontal ? 0.17 : 0), j + (horizontal ? 0 : 0.17))); ctx.lineTo(...pt(a - (horizontal ? 0.17 : 0), b - (horizontal ? 0 : 0.17)));
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.setLineDash([]);

  // 3. Les volumes, du fond vers l'avant.
  const details = k > 0.9 * densite * 0.6;
  for (const p of vus) {
    for (const l of p.lots) {
      const a: [number, number] = [p.i + l.u0, p.j + l.v1], b: [number, number] = [p.i + l.u1, p.j + l.v1], c: [number, number] = [p.i + l.u1, p.j + l.v0], d: [number, number] = [p.i + l.u0, p.j + l.v0];
      const mur = P.murs[l.mur]!, toit = P.toits[l.toit]!;
      poly(P.ombre, pt(...a), pt(...b), pt(...c), [pt(...c)[0] + 9, pt(...c)[1] + 3], [pt(...b)[0] + 9, pt(...b)[1] + 4]);
      poly(nuance(mur, nuit ? -0.12 : -0.06), pt(...a), pt(...b), pt(...b, l.h), pt(...a, l.h));
      poly(nuance(mur, nuit ? -0.4 : -0.24), pt(...b), pt(...c), pt(...c, l.h), pt(...b, l.h));
      if (details) {
        // Fenêtres sur les deux façades visibles, quelques-unes allumées.
        const etages = Math.max(1, Math.floor((l.h - 2) / 7));
        for (const [de, vers, cote] of [[a, b, 0], [b, c, 1]] as const) {
          const n = Math.max(2, Math.round((Math.abs(vers[0] - de[0]) + Math.abs(vers[1] - de[1])) / 0.085));
          for (let e = 0; e < etages; e++) for (let m = 0; m < n; m++) {
            const f0 = (m + 0.28) / n, f1 = (m + 0.72) / n, z = 3 + e * 7;
            const q = (f: number, zz: number) => pt(de[0] + (vers[0] - de[0]) * f, de[1] + (vers[1] - de[1]) * f, zz);
            const allume = ((l.graine >> ((e * 5 + m * 3 + cote * 7) % 18)) & 3) === 0;
            poly(allume ? P.allumee : nuance(P.vitre, cote ? -0.15 : 0.1), q(f0, z), q(f1, z), q(f1, z + 4), q(f0, z + 4));
          }
        }
      }
      if (l.pointu) {
        // Toit à deux pans, faîtage dans la longueur.
        const enI = l.u1 - l.u0 >= l.v1 - l.v0, mi = p.i + (l.u0 + l.u1) / 2, mj = p.j + (l.v0 + l.v1) / 2, z = l.h + 10, o = 0.02;
        const A: [number, number] = [a[0] - o, a[1] + o], B: [number, number] = [b[0] + o, b[1] + o], C: [number, number] = [c[0] + o, c[1] - o], D: [number, number] = [d[0] - o, d[1] - o];
        if (enI) {
          poly(nuance(toit, 0.12), pt(...D, l.h), pt(...C, l.h), pt(C[0], mj, z), pt(D[0], mj, z)); poly(nuance(mur, nuit ? -0.4 : -0.24), pt(...B, l.h), pt(...C, l.h), pt(C[0], mj, z)); poly(toit, pt(...A, l.h), pt(...B, l.h), pt(B[0], mj, z), pt(A[0], mj, z));
        } else {
          poly(nuance(toit, 0.12), pt(...D, l.h), pt(...A, l.h), pt(mi, A[1], z), pt(mi, D[1], z)); poly(nuance(mur, nuit ? -0.12 : -0.06), pt(...A, l.h), pt(...B, l.h), pt(mi, A[1], z)); poly(nuance(toit, -0.16), pt(...B, l.h), pt(...C, l.h), pt(mi, C[1], z), pt(mi, B[1], z));
        }
      } else {
        poly(nuance(mur, nuit ? 0.1 : 0.35), pt(...a, l.h), pt(...b, l.h), pt(...c, l.h), pt(...d, l.h));
        dalle(nuance(toit, 0.25), a[0] + 0.03, d[1] + 0.03, b[0] - 0.03, a[1] - 0.03, l.h);
        const e = (l.u1 - l.u0) * 0.3; dalle(nuance(toit, -0.1), a[0] + 0.06, d[1] + 0.06, a[0] + 0.06 + e, d[1] + 0.06 + e * 0.6, l.h + 3);
      }
    }
    for (const a of p.arbres) arbre(...pt(p.i + a.u, p.j + a.v), a.r);
    // Un lampadaire à chaque carrefour ; la nuit, sa lumière.
    if (P.lampe && p.genre !== "eau") { const [x, y] = pt(p.i + 0.86, p.j + 0.86); ctx.fillStyle = P.lampe; ctx.beginPath(); ctx.ellipse(x, y, 20, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#ffe9a6"; ctx.beginPath(); ctx.arc(x, y - 9, 1.7, 0, 7); ctx.fill(); }
  }

  // Un voile léger : la ville reste un décor, les bus (dessinés par-dessus) ressortent.
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = P.voile; ctx.fillRect(0, 0, largeur * densite, hauteur * densite);
  ctx.setTransform(k, 0, 0, k, -vue[0] * k, -vue[1] * k);

  // 4. Quelques noms, couchés le long des rues.
  const nom = (texte: string, i: number, j: number, enI: boolean, couleur = P.texte) => {
    const [x, y] = px([i, j]); if (!visible(x, y, 80)) return;
    ctx.save(); ctx.transform(0.872, enI ? 0.49 : -0.49, enI ? -0.872 : 0.872, 0.49, x, y);
    ctx.fillStyle = couleur; ctx.font = '700 12px "Sofia Sans", system-ui, sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(texte, 0, 0); ctx.restore();
  };
  nom("Canal Saint-Pierre", 7.5, CANAL + 0.52, true); nom("Canal Saint-Pierre", 1.9, CANAL + 0.52, true);
}
