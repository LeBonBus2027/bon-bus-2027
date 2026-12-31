let regle: CanvasRenderingContext2D | null = null;

/** Largeur d'un texte à l'écran, en pixels, mesurée avec la police du site. `style` : graisse et taille, comme « 800 16px ». */
export function largeurTexte(texte: string, style: string) {
  regle ??= document.createElement("canvas").getContext("2d");
  if (!regle) return texte.length * 8;
  regle.font = `${style} ${getComputedStyle(document.body).fontFamily}`;
  return regle.measureText(texte).width;
}
