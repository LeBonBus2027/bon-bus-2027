import { expect, test, type Page } from "@playwright/test";
import { allerAuRecap, classerTout, gratterTout, NB_RETENUS, repondreTout, surveiller } from "./outils";

/** Les cas tordus : bouton retour, double appui, prénoms identiques, coupure de réseau, fuseau horaire… */

const versQuestions = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
};

test("le bouton retour revient à l'écran précédent sans rien perdre", async ({ page }) => {
  const problemes = surveiller(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await versQuestions(page);
  // Version choisie par erreur : le retour permet encore d'en changer.
  await page.getByRole("button", { name: /Version complète/ }).click();
  await expect(page.getByText("Question 1 sur 100")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Ta gare routière" })).toBeVisible();
  await page.goForward();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 7);
  await expect(page.getByText("Question 8 sur 20")).toBeVisible();
  const question = await page.locator("h1.question").innerText();

  await page.goBack();
  await expect(page.getByRole("heading", { name: "Ta gare routière" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  // On repart : le classement et les réponses sont toujours là.
  await page.getByRole("button", { name: "C'est parti" }).click();
  await expect(page.getByRole("heading", { name: "Ta gare routière" })).toBeVisible();
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await expect(page.getByText("Question 8 sur 20")).toBeVisible();
  await expect(page.locator("h1.question")).toHaveText(question);

  // Une page annexe au milieu du parcours, puis retour.
  await page.getByRole("link", { name: "Confidentialité", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Confidentialité" })).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Question 8 sur 20")).toBeVisible();

  await repondreTout(page, 13);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await allerAuRecap(page);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Ta maison est construite" })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();

  // Après « Recommencer », le retour ne rouvre pas un écran vidé.
  await allerAuRecap(page);
  await page.getByRole("button", { name: "Recommencer" }).click();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  await page.getByRole("button", { name: "C'est parti" }).click();
  await expect(page.getByText(/Candidat 1 sur/)).toBeVisible();
  expect(problemes).toEqual([]);
});

test("un rechargement en cours de route repart proprement de l'accueil", async ({ page }) => {
  const problemes = surveiller(page);
  await versQuestions(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  expect(problemes).toEqual([]);
});

test("un double appui ne répond pas à la question suivante, ni ne range le candidat suivant", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await page.getByRole("button", { name: "Bof" }).dblclick();
  await expect(page.getByText(/Candidat 2 sur/)).toBeVisible();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await page.getByRole("button", { name: "Neutre", exact: true }).dblclick();
  await page.waitForTimeout(200);
  await expect(page.getByText("Question 2 sur 20")).toBeVisible();
});

test("à deux : même prénom, onglets au clavier, et changement d'onglet en pleine animation", async ({ page }) => {
  test.slow();
  const problemes = surveiller(page);
  await page.goto("/");
  await page.getByRole("button", { name: "À deux" }).click();
  await page.getByLabel("Premier prénom").fill("Sam");
  await page.getByLabel("Second prénom").fill("Sam");
  await page.getByRole("button", { name: "Commencer à deux" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Passer la main à Sam" }).click();
  await expect(page.getByRole("heading", { name: /Passe la main/ })).toBeVisible();
  // Le retour n'ouvre pas les réponses de la première personne.
  await page.goBack();
  await expect(page.getByRole("heading", { name: /Passe la main/ })).toBeVisible();
  await page.getByRole("button", { name: "C'est moi, j'y vais" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await expect(page.getByText("Question 1 sur 20")).toBeVisible();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Comparer nos trajets" }).click();
  await expect(page.locator(".ticket .jauge-personne")).toHaveCount(2);

  const onglets = page.getByRole("tab");
  await onglets.nth(2).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(onglets.nth(1)).toBeFocused();
  await expect(page.getByRole("heading", { name: "Le grand départ" })).toBeVisible();
  // On quitte l'onglet pendant que ses bus roulent : l'ancien trajet ne fait plus rien bouger.
  await page.getByRole("button", { name: "Passer l'animation" }).waitFor();
  await onglets.nth(0).click();
  await page.waitForTimeout(500);
  await expect(page.getByRole("heading", { name: "Le grand départ" })).toBeVisible();
  await page.getByRole("button", { name: "Passer l'animation" }).click();
  await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();
  expect(problemes).toEqual([]);
});

test("une page d'information ouverte pendant que les bus roulent reste utilisable, et le grattage attend au retour", async ({ page }) => {
  const problemes = surveiller(page);
  await versQuestions(page);
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await page.getByRole("button", { name: "Passer l'animation" }).click();
  await page.getByRole("link", { name: "Confidentialité", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Confidentialité" })).toBeVisible();
  // Les bus sont arrivés entre-temps : la fenêtre à gratter ne doit pas bloquer la page qu'on lit.
  await page.waitForTimeout(1500);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.getByRole("link", { name: "Revenir au site" }).click();
  await expect(page.locator("dialog.grattage h2")).toBeFocused();
  // Pareil si on y retourne pendant le grattage (ici par l'adresse), puis avec le bouton retour.
  await page.evaluate(() => { location.hash = "methode"; });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.goBack();
  await expect(page.locator("dialog.grattage h2")).toBeVisible();
  await gratterTout(page);
  expect(problemes).toEqual([]);
});

test("les explications ne se téléchargent que si on les ouvre, et une coupure se rattrape", async ({ page }) => {
  const paquets: string[] = [];
  page.on("request", r => { if (r.url().includes("explications-")) paquets.push(r.url()); });
  await versQuestions(page);
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await page.waitForTimeout(1500);
  expect(paquets).toEqual([]);

  await page.route("**/*explications-*", r => r.abort());
  await page.getByRole("button", { name: /De quoi parle-t-on/ }).click();
  await expect(page.getByText("Le texte n'a pas pu être chargé.")).toBeVisible();
  await page.unroute("**/*explications-*");
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.getByRole("tab", { name: /Ce qui reste un choix/ })).toBeVisible();
  // La question suivante est déjà prête.
  await repondreTout(page, 1);
  await expect(page.getByRole("tab", { name: /Ce qui reste un choix/ })).toBeVisible();
});

test.describe("depuis la Martinique", () => {
  test.use({ timezoneId: "America/Martinique" });
  test("les dates affichées sont les mêmes qu'à Paris", async ({ page, browser }) => {
    const paris = await (await browser.newContext({ timezoneId: "Europe/Paris" })).newPage();
    const dates = async (p: Page, ancre: string) => {
      await p.goto(`/${ancre}`);
      await p.locator("h1").first().waitFor();
      await p.waitForLoadState("networkidle");
      return (await p.locator("body").innerText()).match(/\d{2}\/\d{2}\/\d{4}|\d{1,2} \S+ 202\d/g);
    };
    for (const ancre of ["", "#methode", "#mentions-legales", "#a-propos"]) {
      const la = await dates(page, ancre);
      expect(la?.length, ancre).toBeGreaterThan(0);
      expect(la, ancre).toEqual(await dates(paris, ancre));
    }
    await paris.context().close();
  });
});

test("petit écran (320 px) : rien ne déborde, du début à la fin", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const deborde = async (ou: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), ou).toBeLessThanOrEqual(0);
  await page.goto("/");
  await deborde("accueil");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await deborde("classement");
  await classerTout(page);
  await deborde("gare");
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await page.getByRole("button", { name: /De quoi parle-t-on/ }).click();
  await page.getByRole("tab").first().waitFor();
  await deborde("explication");
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await page.locator("dialog.grattage").waitFor();
  await deborde("grattage");
  await gratterTout(page);
  await deborde("diaporama");
  await allerAuRecap(page);
  await page.getByRole("button", { name: /^Pourquoi/ }).first().click();
  await deborde("récap");
});

test("zoomer la carte : les étiquettes suivent leur bus sans sauter, puis se rangent", async ({ page }) => {
  const problemes = surveiller(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await allerAuRecap(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const carte = page.locator(".carte svg[role=img]");
  await expect(carte.locator(".etiquette")).toHaveCount(NB_RETENUS);
  // Écart à l'écran entre chaque étiquette et son bus, à chaque image d'un zoom à la molette (ou à deux doigts).
  const sauts = await carte.evaluate(async svg => {
    const image = () => new Promise(f => requestAnimationFrame(f)), r = svg.getBoundingClientRect();
    const ecarts = () => [...svg.querySelectorAll<SVGGElement>(".etiquette")].map(e => {
      const a = e.getScreenCTM()!, b = svg.querySelector<SVGGElement>(`.bus[data-id="${e.dataset.id}"]`)!.getScreenCTM()!;
      return [a.e - b.e, a.f - b.f] as const;
    });
    // Sur une machine très lente, une longue image fait croire le geste fini : les étiquettes se rangent, et on attend qu'elles aient fini.
    let avant = ecarts(), pire = 0, repos = 0;
    for (let k = 0; k < 24; k++) {
      const t = performance.now();
      svg.dispatchEvent(new WheelEvent("wheel", { ctrlKey: true, deltaY: -9, clientX: r.left + r.width * 0.35, clientY: r.top + r.height / 2, bubbles: true, cancelable: true }));
      await image();
      const apres = ecarts();
      if (performance.now() - t > 150) repos = performance.now() + 700;
      if (performance.now() > repos) pire = Math.max(pire, ...apres.map(([x, y], i) => Math.hypot(x - avant[i]![0], y - avant[i]![1])));
      avant = apres;
    }
    return pire;
  });
  expect(sauts).toBeLessThan(8);
  // Le geste fini, elles se rangent sans se cacher.
  const chevauchements = () => carte.locator(".etiquette > rect").evaluateAll(l => {
    const R = l.map(e => e.getBoundingClientRect());
    return R.flatMap((a, i) => R.slice(i + 1).filter(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2)).length;
  });
  await expect.poll(chevauchements).toBe(0);
  // Boutons : deux appuis rapides s'ajoutent, et « recentrer » ramène tout à l'écran.
  const largeur = () => carte.evaluate(e => Number(e.getAttribute("viewBox")!.split(" ")[2]));
  await page.getByRole("button", { name: "Recentrer sur chez toi" }).click();
  await page.waitForTimeout(1200);
  const depart = await largeur();
  await page.getByRole("button", { name: "Zoomer", exact: true }).evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
  await expect.poll(largeur).toBeCloseTo(Math.max(240, depart * 0.7 * 0.7), 0);
  await page.getByRole("button", { name: "Recentrer sur chez toi" }).click();
  await expect.poll(largeur).toBeCloseTo(depart, 0);
  expect(problemes).toEqual([]);
});

test("à deux, avec des prénoms longs : ils se lisent en entier sur un petit téléphone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "À deux" }).click();
  await page.getByLabel("Premier prénom").fill("Marie-Christine");
  await page.getByLabel("Second prénom").fill("Emmanuelle");
  await page.getByRole("button", { name: "Commencer à deux" }).click();
  for (const premier of [true, false]) {
    await classerTout(page);
    await page.getByRole("button", { name: /place aux questions/ }).click();
    if (premier) await page.getByRole("button", { name: /Version rapide/ }).click();
    await repondreTout(page, 20);
    await page.getByRole("button", { name: premier ? "Passer la main à Emmanuelle" : "Comparer nos trajets" }).click();
    if (premier) await page.getByRole("button", { name: "C'est moi, j'y vais" }).click();
  }
  // Dans les onglets et devant les jauges : ni tronqués, ni plus larges que l'écran.
  const noms = page.locator(".onglets button, .nom-personne");
  await expect(noms).toHaveCount(3 + 2 + 2 * NB_RETENUS);
  expect(await noms.evaluateAll(l => l.filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("un vieil iPhone (iOS 15) : l'illustration garde ses proportions, et le ticket se dessine", async ({ page }) => {
  // Ce que Safari 15 ne connaît pas : les unités de conteneur (cqw, cqh) en CSS, et `roundRect` pour dessiner.
  await page.route(/\.css$/, async route => {
    const reponse = await route.fetch();
    await route.fulfill({ response: reponse, body: (await reponse.text()).replace(/(\d)cq(?=[wh]\b)/g, "$1zz") });
  });
  await page.addInitScript(() => {
    delete (CanvasRenderingContext2D.prototype as Partial<CanvasRenderingContext2D>).roundRect;
    const { supports } = CSS;
    CSS.supports = (...a: string[]) => !a.join(" ").includes("cqw") && Reflect.apply(supports, CSS, a);
  });
  const problemes = surveiller(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  // Le bus roule en bas de l'image, sous le titre et les boutons ; un défaut l'affichait en géant, par-dessus.
  const bus = (await page.locator(".hero .rue > .bus").boundingBox())!, texte = (await page.locator(".hero .duree").boundingBox())!;
  expect(bus.y).toBeGreaterThan(texte.y + texte.height);
  expect(bus.width).toBeLessThan(220);
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await allerAuRecap(page);
  await expect(page.getByRole("img", { name: /Aperçu de ton ticket/ })).toBeVisible();
  expect(problemes).toEqual([]);
});

test("une page d'information qui plante laisse un message et un bouton, jamais un écran vide", async ({ page }) => {
  // On remplace le code des mentions légales par du code qui plante aussitôt.
  await page.route(/\/assets\/MentionsLegales-[^/]+\.js$/, r => r.fulfill({ contentType: "text/javascript", body: "export default () => { throw new Error('panne'); };" }));
  await page.goto("/#mentions-legales");
  const message = page.getByRole("alert");
  await expect(message).toContainText("Cette page n'a pas pu s'afficher.");
  await expect(message.getByRole("button", { name: "Recharger la page" })).toBeVisible();
  // Les autres pages et le parcours restent utilisables.
  await page.getByRole("link", { name: "Confidentialité", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Confidentialité" })).toBeVisible();
  await expect(message).toHaveCount(0);
  await page.getByRole("link", { name: "Revenir au site" }).click();
  await expect(page.getByRole("button", { name: "C'est parti" })).toBeVisible();
});
