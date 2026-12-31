/** Un dessin SVG de la page → une image, pour le ticket et la carte à gratter. Rien ne sort du navigateur. */
export async function imageSvg(svg: SVGSVGElement, largeur = 660): Promise<HTMLImageElement> {
  const copie = svg.cloneNode(true) as SVGSVGElement;
  copie.querySelectorAll(".bouffee, .mouche").forEach(el => el.remove());   // animées en CSS, absentes de l'image
  const v = svg.viewBox.baseVal;
  copie.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copie.setAttribute("width", String(largeur));
  copie.setAttribute("height", String(Math.round((largeur * v.height) / v.width)));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copie)], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
