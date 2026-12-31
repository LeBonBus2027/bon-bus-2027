/** Petit moteur de particules sur une toile plein cadre : copeaux, éclats de peinture, rayons, confettis, poussière, boue. */
type Forme = "papier" | "bouffee" | "goutte" | "etoile" | "eclat" | "anneau" | "rayon";
export interface Particule {
  x: number; y: number; vx: number; vy: number;
  forme: Forme; taille: number; couleur: string;
  /** Durée de vie, en secondes. */
  vie: number;
  /** Gravité (px/s²), frottement de l'air (0 à 1 par seconde environ), rotation (rad/s), croissance (px/s), attente (s). */
  g?: number; air?: number; vr?: number; croit?: number; attente?: number;
  /** Angle de départ (rad), au hasard par défaut ; seconde dimension d'un papier ou d'un rayon, épaisseur d'un anneau. */
  angle?: number; hauteur?: number;
  /** Morceau d'image, pour les éclats de peinture. */
  image?: CanvasImageSource; sx?: number; sy?: number; sw?: number; sh?: number;
}
interface Vivante extends Particule { age: number; r: number; phase: number }

/** Un décor dessiné sous les particules, image par image (`dt` en secondes) ; rend faux une fois fini. */
export type Decor = (c: CanvasRenderingContext2D, dt: number) => boolean;

export const hasard = (min: number, max: number) => min + Math.random() * (max - min);
const parmi = <T>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]!;

/** Un faisceau de lumière, fin au départ et qui s'évase : dessiné une fois, puis étiré et tourné. */
let faisceau: HTMLCanvasElement | null = null;
function unFaisceau() {
  if (faisceau) return faisceau;
  faisceau = document.createElement("canvas");
  faisceau.width = 256; faisceau.height = 64;
  const c = faisceau.getContext("2d")!, g = c.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, "rgb(255 246 200 / 0.95)"); g.addColorStop(0.3, "rgb(255 217 70 / 0.5)"); g.addColorStop(1, "rgb(255 205 0 / 0)");
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, 27); c.lineTo(256, 0); c.lineTo(256, 64); c.lineTo(0, 37); c.fill();
  return faisceau;
}

/** Trois ronds de tailles différentes, qui s'écartent quand la fumée se défait. */
function flocon(c: CanvasRenderingContext2D, r: number, phase: number, ecart: number) {
  c.beginPath();
  for (const [tour, taille, loin] of [[0, 0.82, 0.35], [2.2, 0.66, 0.9], [4.3, 0.52, 1.1]] as const) {
    const x = Math.cos(phase + tour) * r * loin * ecart, y = Math.sin(phase + tour) * r * loin * ecart * 0.7;
    c.moveTo(x + r * taille, y); c.arc(x, y, r * taille, 0, 7);
  }
  c.fill();
}

export class Particules {
  private vivantes: Vivante[] = [];
  private decors: Decor[] = [];
  private image = 0;
  private dernier = 0;
  private ctx: CanvasRenderingContext2D;
  private d = 1;

  constructor(private toile: HTMLCanvasElement) { this.ctx = toile.getContext("2d")!; this.ajuster(); }

  ajuster() {
    this.d = Math.min(2, window.devicePixelRatio || 1);
    this.toile.width = Math.round(this.toile.clientWidth * this.d);
    this.toile.height = Math.round(this.toile.clientHeight * this.d);
  }

  /** Au plus 900 à la fois : au-delà, on n'en voit pas plus et un petit téléphone ralentit. */
  ajouter(...p: Particule[]) {
    for (const x of p.slice(0, Math.max(0, 900 - this.vivantes.length))) this.vivantes.push({ ...x, age: -(x.attente ?? 0), r: x.angle ?? hasard(0, 6.3), phase: hasard(0, 6.3) });
    this.lancer();
  }

  /** Ajoute un décor, dessiné sous les particules. */
  poser(d: Decor) { this.decors.push(d); this.lancer(); }

  private lancer() {
    if (this.image || !(this.vivantes.length || this.decors.length)) return;
    this.dernier = performance.now();
    this.image = requestAnimationFrame(this.pas);
  }

  arreter() { cancelAnimationFrame(this.image); this.image = 0; this.vivantes = []; this.decors = []; this.effacer(); }

  private effacer() { this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.globalAlpha = 1; this.ctx.clearRect(0, 0, this.toile.width, this.toile.height); }

  private pas = (t: number) => {
    const dt = Math.min(0.04, (t - this.dernier) / 1000), c = this.ctx;
    this.dernier = t;
    this.effacer();
    c.setTransform(this.d, 0, 0, this.d, 0, 0);
    this.decors = this.decors.filter(d => d(c, dt));
    // On vieillit avant de trier : dessinée après sa fin, une bouffée aurait un rayon négatif, et l'erreur arrêterait tout.
    this.vivantes = this.vivantes.filter(p => (p.age += dt) < p.vie && p.y < this.toile.clientHeight + 80);
    for (const p of this.vivantes) {
      if (p.age < 0) continue;
      const frein = Math.exp(-(p.air ?? 0) * dt);
      p.vx *= frein; p.vy = p.vy * frein + (p.g ?? 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += (p.vr ?? 0) * dt;
      p.taille = Math.max(0, p.taille + (p.croit ?? 0) * dt);
      const reste = 1 - p.age / p.vie, s = p.taille;
      c.setTransform(this.d, 0, 0, this.d, p.x * this.d, p.y * this.d);
      c.globalAlpha = p.forme === "bouffee" ? 1 : Math.min(1, reste * (p.forme === "anneau" ? 1 : 3));
      c.fillStyle = c.strokeStyle = p.couleur;
      if (p.forme === "anneau") { c.lineWidth = Math.max(1, (p.hauteur ?? 26) * reste); c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke(); continue; }
      if (p.forme === "bouffee") {   // un flocon de fumée opaque gonfle d'un coup, puis s'effiloche : ensemble, ils font un vrai nuage de dessin animé
        const k = 1 - reste, r = s * (k < 0.18 ? 1 - (1 - k / 0.18) ** 3 : 1 - ((k - 0.18) / 0.82) ** 2.4), ecart = 0.55 + 0.75 * k;
        flocon(c, r, p.phase, ecart);
        // La lumière vient d'en haut : le même flocon, plus clair, un peu plus haut et plus petit.
        c.translate(-r * 0.1, -r * 0.2); c.fillStyle = "rgb(255 255 255 / 0.15)"; flocon(c, r * 0.8, p.phase, ecart);
        continue;
      }
      if (p.forme === "goutte") {   // étirée dans le sens où elle file
        const v = Math.hypot(p.vx, p.vy);
        c.rotate(Math.atan2(p.vy, p.vx)); c.beginPath(); c.ellipse(0, 0, s * (1 + v / 420), s * (1 - Math.min(0.4, v / 2400)), 0, 0, 7); c.fill();
        continue;
      }
      c.rotate(p.r);
      if (p.forme === "rayon") { c.globalAlpha = Math.sin(Math.PI * reste); c.drawImage(unFaisceau(), 0, -p.hauteur! / 2, s, p.hauteur!); continue; }
      if (p.forme === "etoile") {
        c.beginPath();
        for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, q = k % 2 ? s * 0.34 : s; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
        c.fill();
        continue;
      }
      c.scale(1, Math.cos(p.age * 9 + p.phase));   // le papier tourne sur lui-même en tombant
      const h = p.hauteur ?? s * 0.55;
      if (p.image) c.drawImage(p.image, p.sx!, p.sy!, p.sw!, p.sh!, -s / 2, -h / 2, s, h); else c.fillRect(-s / 2, -h / 2, s, h);
    }
    if (this.vivantes.length || this.decors.length) this.image = requestAnimationFrame(this.pas);
    else { this.image = 0; this.effacer(); }
  };
}

// Couleurs de fête : assez nombreuses pour n'évoquer aucun parti.
const FETE = ["#ffffff", "#ffcd00", "#0b1f3a", "#ff7a59", "#3fb8af", "#f78fb3", "#7c6cf0"];
const OR = ["#ffcd00", "#ffe27a", "#f3b200", "#fff3b8"];
/** Du fond vers l'avant : le cœur sombre du nuage, puis ses volutes claires. */
const POUSSIERE = ["#6d7787", "#8a94a3", "#aab2be", "#c4cad3"];
const BOUE = ["#b98d5c", "#a0764a", "#533619", "#3f2a17"];

export const copeaux = (x: number, y: number, vx: number, vy: number): Particule[] => Array.from({ length: 3 }, () => ({
  forme: "papier", x, y, vx: vx * 0.25 + hasard(-90, 90), vy: vy * 0.2 + hasard(-240, -60), g: 1100, vr: hasard(-9, 9), taille: hasard(5, 13), couleur: parmi(OR), vie: 1.1,
}));

/** Ce qui reste de la peinture vole en éclats, depuis le centre de la carte. */
export function eclats(image: HTMLCanvasElement, r: DOMRect): Particule[] {
  const L = 14, H = 8, sw = image.width / L, sh = image.height / H, w = r.width / L, h = r.height / H;
  return Array.from({ length: L * H }, (_, n) => {
    const i = n % L, j = Math.floor(n / L), dx = (i + 0.5) / L - 0.5, dy = (j + 0.5) / H - 0.5;
    return { forme: "eclat", image, sx: i * sw, sy: j * sh, sw, sh, hauteur: h, taille: w, couleur: "", x: r.left + (i + 0.5) * w, y: r.top + (j + 0.5) * h,
      vx: dx * hasard(500, 1100), vy: dy * 500 + hasard(-420, -120), g: 1500, vr: hasard(-7, 7), vie: 1.5 };
  });
}

/** La lumière fuit par un trou dans la peinture : un faisceau qui s'éloigne du centre de la carte. */
export function fuite(x: number, y: number, r: DOMRect): Particule {
  const angle = Math.atan2(y - r.top - r.height / 2, x - r.left - r.width / 2) + hasard(-0.55, 0.55);
  return { forme: "rayon", x, y, vx: 0, vy: 0, angle, vr: hasard(-0.25, 0.25), taille: hasard(120, 330), croit: 90, hauteur: hasard(16, 44), couleur: "", vie: hasard(0.45, 0.9) };
}

/** Un battement de cœur : un anneau d'or part du bus, de plus en plus fort (k de 0 à 1). */
export const battement = (x: number, y: number, k: number): Particule => ({ forme: "anneau", x, y, vx: 0, vy: 0, taille: 90, croit: 500 + 700 * k, hauteur: 5 + 9 * k, couleur: "#ffcd00", vie: 0.4 });

/** Trois étincelles, quand le bus se montre encore sous son meilleur jour. */
export const etincelles = (r: DOMRect): Particule[] => [[0.2, 0.2], [0.78, 0.14], [0.55, 0.05]].map(([u, v], i) => ({
  forme: "etoile", x: r.left + r.width * u!, y: r.top + r.height * v!, vx: 0, vy: -40, vr: 2, taille: 6, croit: 26, couleur: "#fff3b8", vie: 0.5, attente: 0.12 + i * 0.07,
}));

/** Avant le jackpot : la lumière est aspirée vers le bus. */
export const aspiration = (x: number, y: number, rayon: number, duree: number): Particule[] => Array.from({ length: 70 }, () => {
  const a = hasard(0, 6.3), d = rayon * hasard(0.7, 1.3), v = hasard(0.35, 0.6), attente = hasard(0, Math.max(0, duree - v));
  return { forme: "etoile", x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: (-Math.cos(a) * d) / v, vy: (-Math.sin(a) * d) / v, taille: hasard(4, 11), croit: -8, couleur: parmi(OR), vie: v, attente };
});

/** Le jackpot : onde de choc, étoiles, deux canons à confettis, puis une pluie. */
export function jackpot(x: number, y: number, l: number, h: number): Particule[] {
  const p: Particule[] = [0, 0.12].map(attente => ({ forme: "anneau", x, y, vx: 0, vy: 0, taille: 30, croit: Math.max(l, h) * 1.1, couleur: "#ffffff", vie: 0.6, attente }));
  for (let i = 0; i < 46; i++) { const a = hasard(0, 6.3), v = hasard(260, 900); p.push({ forme: "etoile", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, air: 1.8, vr: hasard(-5, 5), taille: hasard(7, 20), couleur: parmi(["#ffffff", "#0b1f3a", "#fff3b8"]), vie: hasard(0.7, 1.4) }); }
  const papier = (x: number, y: number, vx: number, vy: number, attente: number): Particule => ({ forme: "papier", x, y, vx, vy, air: 1.3, g: 620, vr: hasard(-6, 6), taille: hasard(8, 17), couleur: parmi(FETE), vie: hasard(2.4, 3.8), attente });
  const n = Math.min(110, Math.round(l / 5) + 40), force = Math.sqrt(h) * 48;
  for (const cote of [0, 1]) for (let i = 0; i < n; i++) p.push(papier(cote ? l + 8 : -8, h * 0.82, (cote ? -1 : 1) * hasard(0.15, 0.75) * Math.max(520, l * 1.1), -hasard(0.45, 1) * force, hasard(0, 0.16) + (i % 3 === 0 ? 0.55 : 0)));
  for (let i = 0; i < n; i++) p.push(papier(hasard(0, l), -20, hasard(-60, 60), hasard(40, 220), hasard(0.7, 2.1)));
  return p;
}

/** Le bus baisse d'un cran ou deux : il disparaît dans un gros nuage de poussière, qui se dissipe par les côtés. */
export const nuage = (r: DOMRect): Particule[] => Array.from({ length: 52 }, (_, i) => {
  const rang = Math.floor(i / 13), a = hasard(0, 6.3), d = Math.sqrt(Math.random()), dx = Math.cos(a) * d, dy = Math.sin(a) * d;
  return { forme: "bouffee", x: r.left + r.width * (0.5 + 0.44 * dx), y: r.top + r.height * (0.56 + 0.3 * dy), vx: dx * hasard(60, 190), vy: dy * 60 - hasard(10, 70), air: 1.4,
    taille: r.width * hasard(0.075, 0.15) * (1.15 - 0.1 * rang), couleur: POUSSIERE[rang]!, vie: hasard(0.75, 1.45), attente: rang * 0.03 + hasard(0, 0.05) };
});

/** La coulée s'écrase sur le toit du bus : la boue gicle en couronne, des deux côtés. */
export const eclaboussures = (r: DOMRect): Particule[] => Array.from({ length: 70 }, (_, i) => {
  const cote = i % 2 ? 1 : -1, a = -Math.PI / 2 + cote * hasard(0.2, 1.35), v = hasard(320, 1050);
  return { forme: "goutte", x: r.left + r.width * (0.5 + cote * hasard(0.02, 0.42)), y: r.top + r.height * hasard(0.18, 0.3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 2100, taille: hasard(2, 9), couleur: parmi(BOUE), vie: 1 };
});

/** Une coulure de boue : place, demi-largeur, longueur. */
export interface Coulure { x: number; w: number; long: number }
/** Le bord d'une nappe à la hauteur y, avec ses coulures arrondies : vers le bas (sens 1, de droite à gauche) ou étirées vers le haut (-1). */
export function bord(c: CanvasRenderingContext2D, coulures: readonly Coulure[], y: number, sens: 1 | -1, k: number) {
  for (const g of sens > 0 ? [...coulures].reverse() : coulures) {
    const L = g.long * k, w = sens > 0 ? g.w : g.w * 0.45, a = sens > 0 ? 1 : -1;
    c.lineTo(g.x + a * w * 2.6, y);
    c.bezierCurveTo(g.x + a * w * 0.8, y, g.x + a * w * 0.8, y + sens * L * 0.25, g.x + a * w * 0.75, y + sens * L * 0.5);
    c.quadraticCurveTo(g.x + a * w * 0.75, y + sens * (L - w), g.x + a * w, y + sens * L);
    c.arc(g.x, y + sens * L, w, sens > 0 ? 0 : Math.PI, sens > 0 ? Math.PI : 2 * Math.PI);
    c.quadraticCurveTo(g.x - a * w * 0.75, y + sens * (L - w), g.x - a * w * 0.75, y + sens * L * 0.5);
    c.bezierCurveTo(g.x - a * w * 0.8, y + sens * L * 0.25, g.x - a * w * 0.8, y, g.x - a * w * 2.6, y);
  }
}

/**
 * Un rideau de boue tombe en trois coulées, recouvre tout, puis s'écoule par le bas ; quelques gouttes restent collées à l'écran.
 * `touche` est appelé quand il atteint la hauteur `yBus`, `couvert` quand on ne voit plus rien (pour changer le bus derrière).
 */
export function rideau(l: number, h: number, yBus: number, touche: () => void, couvert: () => void): Decor {
  const CHUTE = 0.56, ECART = 0.13, FUITE = 0.72, FIN = 3.6, nb = Math.max(5, Math.round(l / 80));
  const NAPPES = ["#8a6440", "#6e4b2b", "#533619"].map((couleur, n) => ({
    couleur, retard: n * ECART,
    coulures: Array.from({ length: nb }, (_, i): Coulure => ({ x: ((i + hasard(0.15, 0.85)) * l) / nb, w: hasard(9, 20), long: hasard(0.05, 0.3) * h })),
  }));
  const gouttes = Array.from({ length: nb + 5 }, (_, i) => ({ x: ((i + hasard(0.2, 0.8)) * l) / (nb + 5), y: 0, y0: hasard(0.02, 0.72) * h, w: hasard(4, 13), v: hasard(14, 80), phase: hasard(0, 6) }));
  /** Hauteur du bord qui tombe, t secondes après son départ : il accélère, puis file. */
  const chute = (t: number) => (-0.32 + (t < CHUTE ? 1.45 * Math.max(0, t / CHUTE) ** 1.7 : 1.45 + (t - CHUTE) * 4)) * h;
  const plein = CHUTE + ECART, sommet = (t: number) => (t > plein ? -0.1 * h + ((t - plein) / FUITE) ** 1.4 * 1.45 * h : -h);
  let t = 0, atteint = false, prevenu = false;

  return (c, dt) => {
    t += dt;
    if (sommet(t) < 1.3 * h) for (const n of NAPPES) {
      const age = t - n.retard, bas = chute(age), haut = sommet(t + n.retard - 2 * ECART), etire = 0.35 + 0.65 * Math.min(1, Math.max(0, age) / (CHUTE + 0.15));
      c.fillStyle = n.couleur;
      c.beginPath(); c.moveTo(0, haut); bord(c, n.coulures, haut, -1, 0.7); c.lineTo(l, haut); c.lineTo(l, bas); bord(c, n.coulures, bas, 1, etire); c.lineTo(0, bas); c.fill();
      // Un reflet mouillé sur chaque coulure.
      c.strokeStyle = "rgb(255 232 196 / 0.25)"; c.lineCap = "round";
      for (const g of n.coulures) {
        const L = g.long * etire;
        c.lineWidth = g.w * 0.3; c.beginPath(); c.moveTo(g.x - g.w * 0.32, bas + L * 0.3); c.lineTo(g.x - g.w * 0.32, bas + L); c.stroke();
      }
    }
    if (!atteint && chute(t) > yBus) { atteint = true; touche(); }
    if (!prevenu && t >= CHUTE) { prevenu = true; couvert(); }
    // Les gouttes restées sur l'écran : elles glissent par à-coups, laissent une traînée, puis sèchent.
    for (const g of gouttes) {
      if (sommet(t) < g.y0) continue;
      g.y += g.v * (0.6 + 0.6 * Math.sin(t * 3 + g.phase)) * dt;
      const reste = Math.max(0, Math.min(1, (FIN - t) / 1.1)), y = g.y0 + g.y;
      c.globalAlpha = reste; c.fillStyle = "#533619";
      c.beginPath(); c.moveTo(g.x, g.y0 - g.w * 5); c.quadraticCurveTo(g.x + g.w * 0.7, y - g.w * 1.5, g.x + g.w, y); c.arc(g.x, y, g.w, 0, Math.PI); c.quadraticCurveTo(g.x - g.w * 0.7, y - g.w * 1.5, g.x, g.y0 - g.w * 5); c.fill();
      c.fillStyle = "rgb(255 232 196 / 0.4)"; c.beginPath(); c.arc(g.x - g.w * 0.35, y - g.w * 0.1, g.w * 0.25, 0, 7); c.fill();
      c.globalAlpha = 1;
    }
    return t < FIN;
  };
}
