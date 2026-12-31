/**
 * Ticket de bus à partager (1080 × 1350, format portrait des réseaux), dessiné dans le navigateur.
 * Rien n'est envoyé : l'image n'existe que sur l'appareil, jusqu'à ce que la personne choisisse de la partager.
 * En tête, l'histoire en quelques mots ; dessous, les décors de la révélation : la boue, la fumée, la fête.
 */
import { graine } from "./aleatoire";
import { dessinerVille } from "./decorVille";
import type { Niveau } from "./niveaux";
import { bord } from "./particules";
import type { Effet } from "./revelation";

export interface LigneTicket {
  titre: string;        // ex. « Mon coup de cœur »
  nom?: string;         // nom du candidat, seulement si la personne l'a choisi
  avant?: Niveau;       // le bus imaginé (bac choisi au départ) ; absent quand on parle de tous les bus à la fois
  apres: Niveau;        // ce qu'il vaut vraiment pour elle
  arrets: number;
  /** Effet de la peinture grattée, figé dans l'image : bus affaissé qui fume, ou qui a calé. */
  effet?: Effet | null;
  /** Le même décor que pendant la révélation. */
  decor: "boue" | "fumee" | "fete" | "calme" | "pas";
}
export interface TicketDuo { maisons: number; communes: number; accord: number; desaccord: number; noms?: readonly [string, string] }
export type ImageBus = (n: Niveau) => Promise<CanvasImageSource | null>;

const NUIT = "#0b1f3a", JAUNE = "#ffcd00", GRIS = "#4a5b72", ROUGE = "#c62828", CIEL = "#dfeaf3";
const W = 1080, H = 1350;
/** Le ticket : bords, marge intérieure, et la perforation du talon (celle de l'en-tête dépend de la longueur de l'accroche). */
const X = 54, Y = 48, L = 972, BAS = 1186, TALON = 1034, M = 48;

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

function police(ctx: Ctx, poids: number, taille: number, espacement = "0px") {
  const famille = poids >= 850 ? '"Sofia Etroite", "Arial Narrow"' : '"Sofia Sans"';
  ctx.font = `${poids} ${taille}px ${famille}, system-ui, sans-serif`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = espacement;
}
/** Écrit dans une largeur donnée : le texte rapetisse s'il le faut, il ne déborde jamais. */
function ecrire(ctx: Ctx, t: string, x: number, y: number, poids: number, taille: number, largeur: number) {
  police(ctx, poids, taille);
  police(ctx, poids, taille * Math.min(1, largeur / ctx.measureText(t).width));
  ctx.fillText(t, x, y);
}
/** L'accroche sur une ligne, ou sur deux si elle peut s'écrire plus gros : on ne coupe pas après un petit mot (« le », « de »…). */
function tenir(ctx: Ctx, t: string, largeur: number, maxi: number) {
  police(ctx, 900, 100);
  const mots = t.split(" "), taille = (...l: string[]) => largeur / Math.max(...l.map(s => ctx.measureText(s).width / 100));
  const coupes = mots.slice(1).map((_, i) => [mots.slice(0, i + 1).join(" "), mots.slice(i + 1).join(" ")]).filter((_, i) => mots[i]!.length > 3);
  const deux = coupes.sort((a, b) => taille(...b) - taille(...a))[0];
  return taille(t) >= maxi * 0.9 || !deux ? { lignes: [t], taille: Math.min(taille(t), maxi * 1.2) } : { lignes: deux, taille: Math.min(taille(...deux), maxi) };
}

/** Rectangle à coins ronds, tracé à la main : les iPhone et iPad restés sous iOS 15 n'ont pas `roundRect`. */
function arrondi(ctx: Ctx, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r); ctx.arcTo(x + l, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}

/** Étoile à quatre branches (l'éclat des bus qui brillent). */
function etoile(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 - Math.PI / 2, d = k % 2 ? r * 0.28 : r;
    ctx.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
  }
  ctx.closePath(); ctx.fill();
}
const rond = (ctx: Ctx, x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
function lueur(ctx: Ctx, x: number, y: number, r: number, couleur: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, couleur); g.addColorStop(1, `${couleur}00`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** La forme du ticket : coins ronds, et deux encoches à chaque perforation. */
function contour(ctx: Ctx, haut: number) {
  const x2 = X + L, r = 34, e = 24;
  ctx.beginPath(); ctx.moveTo(X + r, Y); ctx.arcTo(x2, Y, x2, Y + r, r);
  for (const y of [haut, TALON]) { ctx.lineTo(x2, y - e); ctx.arc(x2, y, e, -Math.PI / 2, Math.PI / 2, true); }
  ctx.arcTo(x2, BAS, X, BAS, r); ctx.arcTo(X, BAS, X, Y, r);
  for (const y of [TALON, haut]) { ctx.lineTo(X, y + e); ctx.arc(X, y, e, Math.PI / 2, -Math.PI / 2, true); }
  ctx.arcTo(X, Y, X + r, Y, r); ctx.closePath();
}

/** Fond, en-tête, talon et appel : communs aux deux tickets. `corps` dessine entre les deux perforations, de `haut` à TALON. */
async function fabriquer(titre: string, corps: (ctx: Ctx, haut: number) => Promise<void>, talon: string, appel: string, hote: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d") as Ctx;
  // Les polices du site, chargées avant de dessiner (sinon le texte sortirait dans celle du système).
  await Promise.all(['900 40px "Sofia Etroite"', '800 24px "Sofia Sans"', '900 40px "Doto"'].map(f => document.fonts.load(f).catch(() => [])));

  // Fond : la ville du jeu.
  dessinerVille(ctx, [560, 180, 720, (720 * H) / W], W, H, 1, false);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textBaseline = "alphabetic"; ctx.lineCap = "butt";
  const t = tenir(ctx, titre, L - 2 * M, 158), pas = t.taille * 0.88, haut = Math.round(Y + 126 + pas * t.lignes.length);
  ctx.save(); ctx.shadowColor = "rgba(11, 31, 58, 0.5)"; ctx.shadowBlur = 60; ctx.shadowOffsetY = 14; contour(ctx, haut); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.restore();

  ctx.save(); contour(ctx, haut); ctx.clip();
  // En-tête bleu nuit : le nom, puis l'histoire en très gros.
  ctx.fillStyle = NUIT; ctx.fillRect(X, Y, L, haut - Y);
  ctx.beginPath(); ctx.rect(X, haut, L, TALON - haut); ctx.clip();
  await corps(ctx, haut);
  ctx.restore();
  ctx.textAlign = "left"; ctx.fillStyle = "#ffffff"; police(ctx, 900, 50); ctx.fillText("LeBonBus", X + M, Y + 74);
  ctx.fillStyle = JAUNE; ctx.fillText("2027", X + M + ctx.measureText("LeBonBus").width, Y + 74);
  ctx.textAlign = "right"; police(ctx, 800, 27); ctx.fillText("Titre de transport", X + L - M, Y + 70);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffffff";
  police(ctx, 900, t.taille);
  t.lignes.forEach((l, i) => ctx.fillText(l, X + M, Y + 98 + pas * i + t.taille * 0.78));

  // Les perforations.
  ctx.lineWidth = 5; ctx.setLineDash([18, 13]);
  for (const [y, couleur] of [[haut, "rgba(255, 255, 255, 0.55)"], [TALON, "#b9c6d4"]] as const) { ctx.strokeStyle = couleur; ctx.beginPath(); ctx.moveTo(X + 40, y); ctx.lineTo(X + L - 40, y); ctx.stroke(); }
  ctx.setLineDash([]);

  // Le talon : faux code-barres et tampon.
  ctx.fillStyle = NUIT;
  let xb = X + M;
  for (const [i, m] of [3, 1, 2, 1, 4, 2, 1, 3, 1, 1, 2, 4, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 4, 1, 2, 2, 1, 3, 1, 2, 3].entries()) { if (i % 2 === 0) ctx.fillRect(xb, TALON + 28, m * 4, 60); xb += m * 4 + 4; }
  ctx.fillStyle = GRIS; ecrire(ctx, talon, X + M, TALON + 126, 700, 26, 560);
  ctx.save();
  ctx.translate(X + L - 206, TALON + 66); ctx.rotate(-0.13); ctx.fillStyle = "#ffffff"; arrondi(ctx, -168, -64, 336, 128, 14); ctx.fill();
  ctx.strokeStyle = ctx.fillStyle = ROUGE; ctx.lineWidth = 7; ctx.stroke(); ctx.textAlign = "center";
  police(ctx, 900, 72, "3px"); ctx.fillText("COMPOSTÉ", 0, 14);
  police(ctx, 800, 25); ctx.fillText("Présidentielle 2027", 0, 47);
  ctx.restore();

  // L'appel, sous le ticket : la question, puis l'adresse et le hashtag, pour suivre ce qui s'en dit sur les réseaux.
  ctx.textAlign = "center"; police(ctx, 900, 64);
  const l1 = Math.min(W - 60, ctx.measureText(appel).width + 64);
  ctx.fillStyle = JAUNE; arrondi(ctx, (W - l1) / 2, BAS + 16, l1, 82, 16); ctx.fill();
  ctx.fillStyle = NUIT; ecrire(ctx, appel, W / 2, BAS + 78, 900, 64, l1 - 48);
  police(ctx, 900, 42);
  const l2 = ctx.measureText(`${hote}   #LeBonBus2027`).width, x2 = (W - l2) / 2;
  ctx.fillStyle = NUIT; arrondi(ctx, x2 - 26, BAS + 90, l2 + 52, 58, 14); ctx.fill();
  ctx.textAlign = "left"; ctx.fillStyle = "#ffffff"; ctx.fillText(hote, x2, BAS + 133);
  ctx.textAlign = "right"; ctx.fillStyle = JAUNE; ctx.fillText("#LeBonBus2027", x2 + l2, BAS + 133);

  const blob = await new Promise<Blob | null>(ok => canvas.toBlob(ok, "image/png"));
  if (!blob) throw new Error("Ticket non généré");
  return blob;
}

/** Le fond d'une ligne, comme pendant la révélation. (cx, cy) : le centre du bus d'arrivée. */
function decor(ctx: Ctx, genre: LigneTicket["decor"], y: number, h: number, cx: number, cy: number) {
  const t = graine(27);
  ctx.fillStyle = { boue: "#2e1f12", fumee: "#2b3444", fete: JAUNE, calme: CIEL, pas: CIEL }[genre]; ctx.fillRect(X, y, L, h);
  if (genre === "boue") {
    lueur(ctx, cx, cy, 420, "#94703f");
    // La boue dégouline de l'en-tête.
    for (const [couleur, k, d] of [["#6e4b2b", 1, 0], ["#533619", 0.55, 38]] as const) {
      const n = 11, coulures = Array.from({ length: n }, (_, i) => ({ x: X + d + ((i + 0.25 + 0.5 * t()) * L) / n, w: 9 + 9 * t(), long: 26 + 110 * t() * t() }));
      ctx.fillStyle = couleur; ctx.beginPath(); ctx.moveTo(X, y - 20); ctx.lineTo(X + L, y - 20); ctx.lineTo(X + L, y + 14 * k); bord(ctx, coulures, y + 14 * k, 1, k); ctx.lineTo(X, y + 14 * k); ctx.fill();
    }
  } else if (genre === "fumee") lueur(ctx, cx, cy, 420, "#6a7789");
  else if (genre === "fete") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    for (let k = 0; k < 18; k++) { const a = (k * Math.PI) / 9 + 0.09, b = a + Math.PI / 18; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 1200 * Math.cos(a), cy + 1200 * Math.sin(a)); ctx.lineTo(cx + 1200 * Math.cos(b), cy + 1200 * Math.sin(b)); ctx.fill(); }
    lueur(ctx, cx, cy, h * 0.75, "#fffbe6");
  } else if (genre === "pas") {
    // Des traces de semelles, un pied après l'autre.
    ctx.fillStyle = "#a9bdd0";
    for (let k = 0; k < 7; k++) {
      ctx.save(); ctx.translate(X + L - 72 - k * 62, y + 172 + (k % 2 ? 19 : -19)); ctx.rotate(-Math.PI / 2 + (k % 2 ? 0.12 : -0.12));
      ctx.beginPath(); ctx.ellipse(0, -10, 10, 16, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 16, 8, 8, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }
}

/** Le bus d'arrivée, centré en cx, roues à la hauteur `sol`, avec son effet figé. Rien ne vole au-dessus de `libre` : c'est la place du titre. */
function busReel(ctx: Ctx, img: CanvasImageSource, cx: number, sol: number, l: number, effet: Effet | null | undefined, fete: boolean, libre: number) {
  const h = (l * 107) / 230, y = sol - h * 0.9, x = cx - l / 2;
  if (effet === "panne" || effet === "cale") {
    ctx.fillStyle = effet === "panne" ? "rgba(148, 138, 126, 0.55)" : "rgba(196, 202, 211, 0.6)";
    for (const [u, v, r] of effet === "panne" ? [[0.02, 0.62, 0.05], [-0.04, 0.42, 0.07], [-0.02, 0.14, 0.09], [0.06, -0.12, 0.1]] : [[0.02, 0.68, 0.045], [-0.045, 0.5, 0.065], [-0.02, 0.26, 0.08]]) rond(ctx, x + l * u!, y + h * v!, l * r!);
  }
  if (effet === "panne") {
    ctx.save(); ctx.translate(cx, y + h * 0.9); ctx.rotate(0.08);
    if ("filter" in ctx) ctx.filter = "grayscale(0.5) brightness(0.92)";
    ctx.drawImage(img, -l / 2, -h * 0.9 - 6, l, h);
    ctx.restore();
  } else ctx.drawImage(img, x, y, l, h);
  if (!fete) return;
  const t = graine(8), FETE = ["#ffffff", NUIT, "#ff7a59", "#3fb8af", "#f78fb3", "#7c6cf0"];
  for (let k = 0; k < 30; k++) {   // des confettis tout autour, jamais devant le bus
    const a = t() * 6.28, d = 0.56 + 0.3 * t(), v = y + h * 0.5 + Math.sin(a) * h * d * 1.15;
    if (v < libre || v > sol) continue;
    ctx.save(); ctx.translate(cx + Math.cos(a) * l * d, v); ctx.rotate(t() * 6.28); ctx.fillStyle = FETE[k % 6]!; ctx.fillRect(-l * 0.014, -l * 0.007, l * 0.028, l * 0.014 * (0.5 + t())); ctx.restore();
  }
  for (const [u, v, r] of [[0.03, 0.02, 0.05], [0.98, -0.02, 0.062], [0.62, -0.12, 0.03], [1.04, 0.62, 0.034], [-0.05, 0.5, 0.036]]) { if (y + h * v! < libre) continue; ctx.fillStyle = "#ffffff"; etoile(ctx, x + l * u!, y + h * v!, l * r! * 1.25); ctx.fillStyle = NUIT; etoile(ctx, x + l * u!, y + h * v!, l * r! * 0.72); }
}

const enVrai = (n: number) => `En vrai : ${n === 0 ? "devant chez moi" : `${n} arrêt${n > 1 ? "s" : ""}`}`;

/** Un trajet : le bus imaginé, puis le bus réel. Deux lignes quand le favori s'est arrêté plus loin que le meilleur. */
export const dessinerTicket = (titre: string, lignes: readonly LigneTicket[], imageBus: ImageBus, hote: string) => fabriquer(titre, async (ctx, haut) => {
  const h = (TALON - haut) / lignes.length, seul = lignes.length === 1, P = 107 / 230;
  for (const [i, l] of lignes.entries()) {
    const y = haut + i * h, [avant, apres] = await Promise.all([l.avant ? imageBus(l.avant) : null, imageBus(l.apres)]);
    // Sous le titre et le nom : à gauche le bus imaginé, à droite le vrai. Une seule ligne : le vrai prend toute la largeur.
    // Deux lignes : le vrai bus se glisse sous le titre s'il y a la hauteur, sinon à côté (et le titre se serre).
    const pied = seul ? 118 : 88, titreBas = y + (seul ? 74 : 60) + (l.nom ? 48 : 0), haute = (marge: number) => (h - marge - pied) / (P * 0.9);
    const dessous = seul || haute(58) >= 430, taille = seul ? Math.min(avant ? 800 : 680, haute(avant ? 226 : 200)) : dessous ? Math.min(520, haute(58)) : Math.min(430, haute(24));
    const cx = seul ? X + L / 2 : X + L - 36 - taille / 2, sol = y + h - pied, place = dessous ? L - 2 * M : L - taille - 76;
    const encre = l.decor === "boue" || l.decor === "fumee" ? "#ffffff" : NUIT;
    ctx.save(); ctx.beginPath(); ctx.rect(X, y, L, h); ctx.clip();
    decor(ctx, l.decor, y, h, cx, sol - taille * 0.2);
    // Tous au même arrêt : deux autres bus attendent derrière.
    if (apres && !avant) for (const u of [-1, 1]) ctx.drawImage(apres, cx + u * taille * 0.36 - taille * 0.3, sol - taille * 0.6, taille * 0.6, taille * 0.6 * P);
    if (apres) busReel(ctx, apres, cx, sol, taille, l.effet, l.decor === "fete", titreBas + (seul ? 140 : 26));
    ctx.textAlign = "left"; ctx.fillStyle = encre; ecrire(ctx, l.titre, X + M, y + (seul ? 74 : 60), 900, seul ? 62 : 52, place);
    if (l.nom) { ctx.fillStyle = encre === NUIT ? NUIT : JAUNE; ecrire(ctx, l.nom, X + M, titreBas, 900, 48, seul ? place : L - taille - 76); }
    if (avant) {
      const petit = seul ? 250 : l.nom ? 200 : 220, yp = seul ? titreBas + 20 : sol - petit * P * 0.9;
      ctx.drawImage(avant, X + M - 14, yp, petit, petit * P);
      ctx.fillStyle = encre; ecrire(ctx, "J'imaginais", seul ? X + M + petit : X + M + petit / 2 - 87, seul ? yp + 76 : y + h - 32, 800, 30, 200);
      if (!seul) {   // la flèche, du bus imaginé au vrai
        const fx = (X + M - 14 + petit + cx - taille / 2 - (l.effet === "panne" || l.effet === "cale" ? 62 : 26)) / 2, fy = sol - 52;
        ctx.strokeStyle = encre; ctx.lineWidth = 10; ctx.lineCap = ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(fx - 30, fy); ctx.lineTo(fx + 30, fy); ctx.moveTo(fx + 7, fy - 23); ctx.lineTo(fx + 30, fy); ctx.lineTo(fx + 7, fy + 23); ctx.stroke();
      }
    }
    ctx.textAlign = "center"; ctx.fillStyle = encre;
    ecrire(ctx, enVrai(l.arrets), cx, y + h - (seul ? 34 : 24), 900, seul ? 88 : 58, seul ? 800 : taille + 30);
    ctx.restore();
  }
}, "Selon mon ressenti et mes réponses", "Et toi, quel bus te ramène chez toi ?", hote);

/** La petite maison du jeu, repère 240 × 180, sol à y = 160 (mêmes tracés que Maison.svelte, de jour). */
const MAISON: readonly (readonly [string, string])[] = [
  ["#f7efe2", "M50 82h140v78H50z"], ["#e79c7c", "M156 26h18v36h-18z"], ["#c2634a", "M153 22h24v7h-24z"],
  ["#3f7f86", "M108 160v-38a12 12 0 0 1 24 0v38zM53 106h8v30h-8zM93 106h8v30h-8zM139 106h8v30h-8zM179 106h8v30h-8z"], ["#7fa9c6", "M112 134v-11a8 8 0 0 1 16 0v11z"],
  ["#ffffff", "M62 106h30v30h-30zM148 106h30v30h-30z"], ["#ffdd7a", "M65 109h10.5v24h-10.5zM78.5 109h10.5v24h-10.5zM151 109h10.5v24h-10.5zM164.5 109h10.5v24h-10.5z"],
  [JAUNE, "M36 88L120 18l84 70z"], ["#3f566f", "M30 90L120 14l90 76-7 5-83-69-83 69z"], ["#ffffff", "M110 63a10 10 0 0 1 20 0a10 10 0 0 1-20 0z"], ["#ffdd7a", "M113 63a7 7 0 0 1 14 0a7 7 0 0 1-14 0z"],
];

/** À deux : les deux maisons, et les arrêts qui les séparent. */
export const dessinerDuo = (titre: string, d: TicketDuo, imageBus: ImageBus, hote: string) => fabriquer(titre, async (ctx, haut) => {
  const route = TALON - 108, cx = X + L / 2;
  const ciel = ctx.createLinearGradient(0, haut, 0, route);
  ciel.addColorStop(0, "#7cc4ea"); ciel.addColorStop(1, "#fbe9c4"); ctx.fillStyle = ciel; ctx.fillRect(X, haut, L, TALON - haut);
  ctx.fillStyle = "#fff3b8"; rond(ctx, X + L - 78, haut + 84, 44);
  ctx.fillStyle = "#a9d3c9"; ctx.beginPath(); ctx.ellipse(X + 240, route + 70, 620, 250, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#7fbba6"; ctx.beginPath(); ctx.ellipse(X + 820, route + 80, 520, 200, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#dbe2ea"; ctx.fillRect(X, route - 16, L, 20); ctx.fillStyle = "#56657c"; ctx.fillRect(X, route, L, 120);

  // L'afficheur : le nombre d'arrêts, en points lumineux.
  ctx.fillStyle = "#071426"; ctx.strokeStyle = "#1c2c45"; ctx.lineWidth = 10; arrondi(ctx, cx - 330, haut + 44, 660, 218, 26); ctx.fill(); ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; police(ctx, 800, 34); ctx.fillText("Entre nos deux maisons", cx, haut + 102);
  ctx.fillStyle = JAUNE; ctx.font = '900 118px "Doto", monospace'; if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  ctx.fillText(d.maisons === 0 ? "0 arrêt" : `${d.maisons} arrêt${d.maisons > 1 ? "s" : ""}`, cx, haut + 222, 620);

  // Les deux maisons, plus ou moins loin l'une de l'autre, et un point par arrêt.
  const l = 230, ecart = l * 0.9 + (L - 2 * 30 - l - l * 0.9) * (d.maisons / 20), places = [cx - ecart / 2, cx + ecart / 2] as const;
  for (const x of places) { ctx.save(); ctx.translate(x - l / 2, route - 12 - (160 * l) / 240); ctx.scale(l / 240, l / 240); for (const [c, trace] of MAISON) { ctx.fillStyle = c; ctx.fill(new Path2D(trace)); } ctx.restore(); }
  for (let k = 0; k <= d.maisons && d.maisons > 0; k++) { ctx.fillStyle = JAUNE; ctx.strokeStyle = NUIT; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(places[0] + (ecart * k) / d.maisons, route + 26, 9, 0, 7); ctx.fill(); ctx.stroke(); }
  const bus = await imageBus("adore");
  if (bus && d.maisons >= 8) ctx.drawImage(bus, cx - 90, route - 84, 180, 84);
  if (d.noms) d.noms.forEach((nom, i) => { ctx.fillStyle = "#ffffff"; ecrire(ctx, nom, places[i]!, route + 84, 900, 46, Math.max(180, ecart - 24)); });
}, `${d.accord} fois du même côté, ${d.desaccord} fois de côtés opposés`, "Et vous, combien d'arrêts vous séparent\u00a0?", hote);
