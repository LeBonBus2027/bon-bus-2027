/**
 * Les façades de la rue illustrée, tirées une fois pour toutes avec une graine fixe : tout le monde voit la même rue.
 * Tout tient en quelques tracés par couleur (les couleurs viennent du thème : la rue de jour, ou la même la nuit).
 */
import { graine } from "./aleatoire";

export interface Trace { d: string; couleur: string }
export interface Enseigne { x: number; y: number; texte: string }

const MURS = ["--mur-1", "--mur-2", "--mur-3", "--mur-4", "--mur-5"], TOITS = ["--toit-1", "--toit-2", "--toit-3"];
const rect = (x: number, y: number, l: number, h: number) => `M${x.toFixed(1)} ${y.toFixed(1)}h${l.toFixed(1)}v${h.toFixed(1)}h${(-l).toFixed(1)}z`;

/** Une rangée d'immeubles de x0 à x1, posés sur la ligne `sol`, en laissant libre l'intervalle `vide` (la maison et son jardin). */
export function rangee(x0: number, x1: number, sol: number, vide: [number, number], seed: number): { traces: Trace[]; enseignes: Enseigne[] } {
  const t = graine(seed);
  const entre = (a: number, b: number) => a + t() * (b - a);
  const un = <T>(l: readonly T[]) => l[Math.floor(t() * l.length)]!;
  const ordre: string[] = [], par = new Map<string, string>();
  const poser = (couche: number, couleur: string, d: string) => {
    const cle = `${couche}|${couleur}`;
    if (!par.has(cle)) ordre.push(cle);
    par.set(cle, (par.get(cle) ?? "") + d);
  };
  const enseignes: Enseigne[] = [];
  const NOMS = ["BOULANGERIE", "CAFÉ", "LIBRAIRIE", "FLEURS", "ÉPICERIE", "CINÉMA"];
  let nom = 0, dernier = "";

  for (let x = x0; x < x1;) {
    const travees = Math.floor(entre(2, 5)), larg = travees * 27 + 20;
    if (x < vide[1] && x + larg > vide[0]) { x = x < vide[0] && vide[0] - x > 74 ? vide[0] - 74 : vide[1]; if (x < vide[0]) { /* dernier immeuble étroit avant le jardin */ } else continue; }
    const l = Math.min(larg, x < vide[0] ? vide[0] - x : larg);
    const n = Math.max(1, Math.floor((l - 16) / 27)), etages = Math.floor(entre(2, 5)), boutique = t() < 0.55 && n > 1;
    const rdc = 40, etage = 31, h = rdc + etages * etage, haut = sol - h;
    let mur = un(MURS); if (mur === dernier) mur = MURS[(MURS.indexOf(mur) + 1) % MURS.length]!;
    dernier = mur;
    poser(0, mur, rect(x, haut, l, h));
    // Toit : mansarde (avec lucarnes), deux pans, ou terrasse.
    const toit = un(TOITS), genre = t();
    if (genre < 0.5) {
      poser(1, toit, `M${x - 2} ${haut}l7 -27h${l - 10}l7 27z`);
      for (let k = 0; k < n; k++) { const lx = x + (l - n * 27) / 2 + k * 27 + 7; poser(2, "--boiserie", rect(lx, haut - 20, 13, 16)); poser(3, t() < 0.5 ? "--fenetre-vive" : "--fenetre", rect(lx + 2, haut - 18, 9, 13)); }
    } else if (genre < 0.82) poser(1, toit, `M${x - 4} ${haut}L${x + l / 2} ${haut - 14 - l * 0.22}L${x + l + 4} ${haut}z`);
    else poser(1, "--bordure", rect(x - 2, haut - 5, l + 4, 7));
    // Cheminées
    if (genre < 0.82 && t() < 0.7) { const cx = x + l * entre(0.15, 0.3); poser(-1, "--mur-3", rect(cx, haut - 44, 11, 40)); poser(-1, "--toit-2", rect(cx - 1.5, haut - 47, 14, 4)); }
    // Corniche et bandeaux
    poser(2, "--boiserie", rect(x, haut, l, 3.5) + rect(x, sol - rdc - 2, l, 3));
    const volets = t() < 0.5, marge = (l - n * 27) / 2;
    for (let e = 0; e < etages; e++) for (let k = 0; k < n; k++) {
      const fx = x + marge + k * 27 + 6.5, fy = haut + 8 + e * etage;
      poser(2, "--boiserie", rect(fx - 1.5, fy - 1.5, 17, 22));
      poser(3, t() < 0.45 ? "--fenetre-vive" : "--fenetre", rect(fx, fy, 6.3, 19) + rect(fx + 7.7, fy, 6.3, 19));
      if (volets) poser(3, "--volet", rect(fx - 6, fy - 1, 5, 21) + rect(fx + 15, fy - 1, 5, 21));
      else if (e === etages - 2) poser(4, "--toit-3", rect(fx - 4, fy + 12, 22, 1.5) + rect(fx - 4, fy + 20, 22, 1.8) + [0, 4, 8, 12, 16, 20].map(b => rect(fx - 4 + b, fy + 12, 1, 9)).join(""));
    }
    // Rez-de-chaussée : boutique avec store, ou porte cochère.
    if (boutique) {
      const devanture = un(["--volet", "--toit-3", "--toit-2"]);
      poser(2, devanture, rect(x + 5, sol - 34, l - 10, 34));
      poser(3, "--fenetre-vive", rect(x + 10, sol - 18, l - 38, 14)); poser(3, "--fenetre", rect(x + l - 24, sol - 18, 13, 18));
      const nb = Math.floor((l - 6) / 8), lb = (l - 6) / nb;
      for (let b = 0; b < nb; b++) poser(4, b % 2 ? "--boiserie" : "--store", `M${x + 3 + b * lb} ${sol - 26}h${lb}v7a${lb / 2} 4 0 0 1 ${-lb} 0z`);
      const texte = NOMS[nom++ % NOMS.length]!;
      if (texte.length * 6.2 < l - 12) enseignes.push({ x: x + l / 2, y: sol - 27.5, texte });
    } else {
      const px = x + marge + Math.floor(n / 2) * 27 + 5;
      poser(2, "--boiserie", `M${px - 2} ${sol}v-25a10 9 0 0 1 21 0v25z`); poser(3, "--volet", `M${px} ${sol}v-24a8.5 7.5 0 0 1 17 0v24z`);
      for (let k = 0; k < n; k++) if (k !== Math.floor(n / 2)) { const fx = x + marge + k * 27 + 6.5; poser(2, "--boiserie", rect(fx - 1.5, sol - 31.5, 17, 20)); poser(3, t() < 0.4 ? "--fenetre-vive" : "--fenetre", rect(fx, sol - 30, 14, 17)); }
    }
    x += l;
  }
  const traces = ordre.sort((a, b) => Number(a.split("|")[0]) - Number(b.split("|")[0])).map(c => ({ d: par.get(c)!, couleur: `var(${c.split("|")[1]})` }));
  return { traces, enseignes };
}

/** Silhouette lointaine de la ville : toits, clocher, cheminées, en une seule couleur, plus quelques fenêtres. */
export function silhouette(x0: number, x1: number, sol: number, seed: number): { d: string; fenetres: string } {
  const t = graine(seed);
  let d = "", fenetres = "";
  for (let x = x0; x < x1;) {
    const l = 34 + t() * 60, h = 60 + t() * 85, g = t();
    d += rect(x, sol - h, l + 1, h);
    if (g < 0.45) d += `M${x} ${sol - h}l${l / 2} ${-l * 0.35}l${l / 2} ${l * 0.35}z`;
    else if (g > 0.94) d += rect(x + l / 2 - 11, sol - h - 50, 22, 52) + `M${x + l / 2 - 14} ${sol - h - 50}l14 -44l14 44z`;
    for (let k = 0; k < 7; k++) if (t() < 0.6) fenetres += rect(x + 6 + Math.floor(t() * (l - 14) / 9) * 9, sol - h + 10 + Math.floor(t() * (h - 40) / 13) * 13, 4, 6);
    x += l;
  }
  return { d, fenetres };
}
