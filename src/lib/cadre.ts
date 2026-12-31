/**
 * Les illustrations se dimensionnent d'après leur cadre : --pl et --ph valent 1 % de sa largeur et de sa hauteur (cqw et cqh en CSS).
 * Les iPhone et iPad restés sous iOS 15 ne connaissent pas ces unités : là, on mesure le cadre à leur place.
 */
export const mesurer = CSS.supports("width: 1cqw") ? undefined : (cadre: HTMLElement) => {
  const guet = new ResizeObserver(() => {
    cadre.style.setProperty("--pl", `${cadre.clientWidth / 100}px`);
    cadre.style.setProperty("--ph", `${cadre.clientHeight / 100}px`);
  });
  guet.observe(cadre);
  return () => guet.disconnect();
};
