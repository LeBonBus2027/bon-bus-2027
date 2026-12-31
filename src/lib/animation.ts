/** Petites animations au rythme de l'écran, qui respectent le réglage « réduire les animations ». */

export const mouvementReduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const doux = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** Part vite et finit en douceur : un compteur qui s'arrête. */
export const freine = (t: number) => 1 - (1 - t) ** 3;

/**
 * Appelle `pas(t)` à chaque image, t allant de 0 à 1 en `ms` millisecondes, selon `courbe` (accélération douce par défaut).
 * Saute directement à la fin si l'animation est réduite ou si `arreter()` devient vrai.
 */
export function animer(ms: number, pas: (t: number) => void, arreter: () => boolean = () => false, courbe = doux): Promise<void> {
  return new Promise(fin => {
    if (!ms || arreter() || mouvementReduit()) { pas(1); fin(); return; }
    const t0 = performance.now();
    const image = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      pas(courbe(t));
      if (t < 1 && !arreter()) requestAnimationFrame(image); else { pas(1); fin(); }
    };
    requestAnimationFrame(image);
  });
}
