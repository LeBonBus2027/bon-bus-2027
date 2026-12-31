import { expect, test } from "@playwright/test";
import { allerAuRecap, auditAccessibilite, classerTout, gratterTout, NB_AUTRES, NB_CANDIDATS, NB_RETENUS, repondreTout, surveiller } from "./outils";

test.describe("parcours complet", () => {
  test("version rapide, de l'accueil au message final", async ({ page }) => {
    test.slow();   // de nombreux audits d'accessibilité à la suite, lents sous Firefox
    const problemes = surveiller(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
    await auditAccessibilite(page, "accueil");
    await page.getByRole("button", { name: "C'est parti" }).click();

    await expect(page.getByText(`Candidat 1 sur ${NB_RETENUS}`)).toBeVisible();
    await auditAccessibilite(page, "classement");
    await classerTout(page);
    await auditAccessibilite(page, "gare routière");
    await page.getByRole("button", { name: /place aux questions/ }).click();

    await page.getByRole("button", { name: /Version rapide/ }).click();
    await expect(page.getByText(/Question 1 sur 20/)).toBeVisible();
    await auditAccessibilite(page, "question");
    await repondreTout(page, 20);
    await expect(page.getByText("20 réponses sur 20")).toBeVisible();
    await page.getByRole("button", { name: "Faire partir les bus" }).click();

    // Diaporama dans le cadre de la carte : le verdict, la peinture grattée, la morale.
    await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();
    await expect(page.locator("dialog.grattage h2")).toBeFocused();
    await expect(page.locator(".diapo .message")).toHaveCount(0);   // rien n'est dévoilé avant de gratter
    await auditAccessibilite(page, "à gratter");
    await gratterTout(page);
    await auditAccessibilite(page, "diaporama");
    await page.getByRole("button", { name: "Suivant", exact: true }).click();
    await expect(page.getByRole("heading", { name: "On a gratté la peinture" })).toBeFocused();
    await page.getByRole("button", { name: "Suivant", exact: true }).click();
    await expect(page.locator(".diapo .girouette")).not.toBeEmpty();
    await auditAccessibilite(page, "morale");
    await page.getByRole("button", { name: "Suivant", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Partage ton ticket" })).toBeFocused();
    await expect(page.locator(".diapo").getByRole("img", { name: /Aperçu de ton ticket/ })).toBeVisible();
    await auditAccessibilite(page, "partage");
    await page.getByRole("button", { name: "Voir mon récap" }).click();
    await expect(page.getByRole("heading", { name: "Ton récap" })).toBeFocused();
    await expect(page.locator(".diapo")).toHaveCount(0);
    await expect(page.locator(".afficheur")).toBeVisible();   // le récap ne répète pas « On a gratté la peinture »
    await expect(page.locator(".message")).not.toBeEmpty();
    await expect(page.getByText("Aucun bus ne te dépose pile devant chez toi.")).toBeVisible();
    await expect(page.locator(".tes-bus > li")).toHaveCount(NB_RETENUS);
    await expect(page.getByRole("link", { name: "Vérifier mon inscription" })).toHaveAttribute("href", /service-public\.fr/);
    await auditAccessibilite(page, "résultats");

    // L'adresse ne contient jamais de réponse ni de résultat.
    expect(new URL(page.url()).search).toBe("");
    expect(problemes).toEqual([]);
  });

  test("recommencer efface tout", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name: "C'est parti" }).click();
    await classerTout(page);
    await page.getByRole("button", { name: /place aux questions/ }).click();
    await page.getByRole("button", { name: /Version rapide/ }).click();
    await repondreTout(page, 20);
    await page.getByRole("button", { name: "Faire partir les bus" }).click();
    await allerAuRecap(page);
    await page.getByRole("button", { name: "Recommencer" }).click();
    await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
    await page.getByRole("button", { name: "C'est parti" }).click();
    await expect(page.getByText(`Candidat 1 sur ${NB_RETENUS}`)).toBeVisible();
  });
});

test("la peinture se gratte vraiment : frotter la carte révèle les bus", async ({ page }) => {
  const problemes = surveiller(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  const carte = page.locator(".a-gratter canvas").first();
  const c = (await carte.boundingBox())!;
  // Un petit coup ne suffit pas…
  await page.mouse.move(c.x + 5, c.y + c.height / 2);
  await page.mouse.down();
  await page.mouse.move(c.x + 30, c.y + c.height / 2);
  await expect(page.getByRole("button", { name: "Gratter la peinture" })).toBeVisible();
  // … il faut frotter une bonne partie de la carte.
  for (const y of [0.2, 0.45, 0.7, 0.9]) {
    await page.mouse.move(c.x + c.width - 5, c.y + c.height * y, { steps: 8 });
    await page.mouse.move(c.x + 5, c.y + c.height * y, { steps: 8 });
  }
  await page.mouse.up();
  await expect(page.locator(".grattage .arrets")).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Au bus suivant|Voir toutes les arrivées)$/ })).toBeVisible();
  await auditAccessibilite(page, "bus gratté");
  expect(problemes).toEqual([]);
});

test("le grattage animé va au bout, au clavier, et Échap mène au récap", async ({ page }) => {
  const problemes = surveiller(page);
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await page.getByRole("button", { name: "Passer l'animation" }).click();
  const son = page.getByRole("button", { name: "Mettre le son" });
  await son.press("Enter");
  await expect(page.getByRole("button", { name: "Couper le son" })).toBeFocused();
  await page.getByRole("button", { name: "Gratter la peinture" }).press("Enter");
  await expect(page.getByRole("button", { name: /^(Au bus suivant|Voir toutes les arrivées)$/ })).toBeVisible();
  await expect(page.locator(".grattage [aria-live]")).toContainText(/arrêt|porte/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Ton récap" })).toBeFocused();
  await expect(page.locator("dialog.grattage")).toHaveCount(0);
  // Rejouée depuis le récap, sur un téléphone qui se fige juste après l'appui : la peinture part quand même.
  await page.getByRole("button", { name: "Revoir la révélation" }).click();
  await page.getByRole("button", { name: "Gratter la peinture" }).evaluate((bouton: HTMLButtonElement) => {
    bouton.click();
    for (const fin = performance.now() + 1200; performance.now() < fin;);
  });
  await expect(page.getByRole("button", { name: /^(Au bus suivant|Voir toutes les arrivées)$/ })).toBeVisible();
  expect(problemes).toEqual([]);
});

test("les deux départs : le voile passe une seule fois, même sur un double appui, et rend l'écran", async ({ page }) => {
  const problemes = surveiller(page);
  const ecrans = () => page.evaluate(() => (history.state as { rang: number }).rang);
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).dblclick();
  await expect(page.locator(".rideau")).toHaveCount(1);
  await expect(page.locator(".rideau")).toHaveCount(0);
  await expect(page.getByText(`Candidat 1 sur ${NB_RETENUS}`)).toBeVisible();
  expect(await ecrans()).toBe(1);
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).dblclick();
  await expect(page.locator(".rideau")).toHaveCount(1);
  await expect(page.locator(".rideau")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Le grand départ" })).toBeFocused();
  expect(await ecrans()).toBe(3);
  expect(problemes).toEqual([]);
});

test("un candidat se modifie depuis la gare routière", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  const premier = page.locator(".gare button").first();
  const nom = (await premier.locator("span:not(.photo):not(.visually-hidden)").first().textContent())!;
  await premier.click();
  await expect(page.getByRole("heading", { name: nom })).toBeVisible();
  await page.getByRole("button", { name: "Jamais" }).click();
  await expect(page.getByRole("heading", { name: "Ta gare routière" })).toBeVisible();
  await expect(page.getByRole("button", { name: new RegExp(`^${nom}\\s*, bac «\\sJamais\\s»\\s: modifier$`) })).toBeVisible();
});

test("il faut au moins 10 réponses", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  for (let i = 0; i < 20; i++) await page.getByRole("button", { name: "Passer" }).click();
  await expect(page.getByText(/Il en faut au moins 10/)).toBeVisible();
  await page.getByRole("button", { name: "Revoir les questions passées" }).click();
  await expect(page.getByText(/Question 1 sur 20/)).toBeVisible();
});

test("le classement se fait entièrement au clavier", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(`Candidat 1 sur ${NB_RETENUS}`)).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText(`Candidat 2 sur ${NB_RETENUS}`)).toBeVisible();
});

test("les pages annexes s'ouvrent et rendent la main au parcours", async ({ page }) => {
  test.slow();   // quatre audits d'accessibilité à la suite
  const problemes = surveiller(page);
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await page.getByRole("button", { name: "Bof" }).click();
  for (const [lien, titre] of [["Comment ça marche", "Comment ça marche"], ["Confidentialité", "Confidentialité"], ["Mentions légales", "Mentions légales"], ["À propos", "À propos"]]) {
    await page.getByRole("link", { name: lien, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
    await expect(page).toHaveTitle(`${titre} · LeBonBus2027`);
    await auditAccessibilite(page, titre);
    await page.getByRole("link", { name: "Revenir au site" }).click();
    await expect(page).toHaveTitle("LeBonBus2027 · Quel bus te ramène chez toi ?");
    await expect(page.getByText(`Candidat 2 sur ${NB_RETENUS}`)).toBeVisible();
  }
  expect(problemes).toEqual([]);
});

test("les en-têtes de sécurité sont servis", async ({ request }) => {
  const r = await request.get("/");
  const h = r.headers();
  expect(h["content-security-policy"]).toContain("default-src 'none'");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("require-trusted-types-for 'script'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("no-referrer");
  expect(h["cross-origin-opener-policy"]).toBe("same-origin");
});

test("on peut ajouter plusieurs candidats non retenus au départ, d'un coup", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByText(`Ajouter des candidats (${NB_AUTRES} autres)`).click();
  const ajouter = page.locator(".ajouter .principal");
  await expect(ajouter).toBeDisabled();
  const cases = page.locator(".ajout input[type=checkbox]");
  const noms = [];
  for (const k of [0, 3, 5]) {
    await cases.nth(k).check();
    noms.push(await page.locator(".ajout label .nom").nth(k).evaluate(e => e.firstChild!.textContent!.trim()));
  }
  await expect(ajouter).toHaveText("Ajouter ces 3 candidats");
  await auditAccessibilite(page, "ajout de candidats");
  await ajouter.click();
  // Ils passent ensuite un par un dans les bacs, dans l'ordre de la liste.
  for (const [i, nom] of noms.entries()) {
    await expect(page.getByRole("heading", { name: nom })).toBeVisible();
    await expect(page.getByText(`Candidat ${NB_RETENUS + 1 + i} sur ${NB_RETENUS + 3}`)).toBeVisible();
    await page.getByRole("button", { name: "Bof" }).click();
  }
  await expect(page.getByRole("heading", { name: "Ta gare routière" })).toBeVisible();
  await expect(page.getByText(`Ajouter des candidats (${NB_AUTRES - 3} autres)`)).toBeVisible();
});

test("chaque bus explique sa position, depuis le tableau ou la carte", async ({ page }) => {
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
  await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();

  // Depuis le tableau.
  await page.getByRole("button", { name: /^Pourquoi \?/ }).first().click();
  await expect(page.getByRole("heading", { name: /^Pourquoi .+ s'arrête/ })).toBeVisible();
  await expect(page.getByText(/Sur tes 20 réponses/)).toBeVisible();
  await auditAccessibilite(page, "explication");
  await page.getByRole("button", { name: "Fermer l'explication" }).click();
  await expect(page.getByRole("heading", { name: /^Pourquoi .+ s'arrête/ })).toHaveCount(0);

  // Depuis la carte : toucher une étiquette.
  await page.locator(".etiquette").first().click();
  await expect(page.getByRole("heading", { name: /^Pourquoi .+ s'arrête/ })).toBeVisible();

  // Zoom et recentrage ne cassent rien.
  await page.getByRole("button", { name: "Zoomer", exact: true }).click();
  await page.getByRole("button", { name: "Recentrer sur chez toi" }).click();
  expect(problemes).toEqual([]);
});

// Mode sombre réglé sur le navigateur de test lui-même (plus fiable que emulateMedia avant le chargement, notamment sous Firefox).
test.describe("mode sombre", () => {
  test.use({ colorScheme: "dark", reducedMotion: "reduce" });
  test("le mode sombre reste lisible (contrastes WCAG AA)", async ({ page, browserName }) => {
    // Sous Firefox (CI), l'émulation du mode sombre de Playwright n'atteint pas la page : le fond reste blanc
    // même avec colorScheme réglé sur le navigateur de test. Le CSS est standard ; Chrome, Safari et mobile le vérifient.
    test.skip(browserName === "firefox", "émulation du mode sombre non fiable sous Firefox dans Playwright");
    await page.goto("/");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(12, 23, 41)");
    await auditAccessibilite(page, "accueil sombre");
    await page.getByRole("button", { name: "C'est parti" }).click();
    await auditAccessibilite(page, "classement sombre");
    await classerTout(page);
    await auditAccessibilite(page, "gare sombre");
    await page.getByRole("button", { name: /place aux questions/ }).click();
    await page.getByRole("button", { name: /Version rapide/ }).click();
    await auditAccessibilite(page, "question sombre");
    await repondreTout(page, 20);
    await page.getByRole("button", { name: "Faire partir les bus" }).click();
    await allerAuRecap(page);
    await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();
    await auditAccessibilite(page, "résultats sombres");
  });
});

test("le bouton de l'accueil force le mode sombre ou clair", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const fond = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  // Le bouton annonce toujours l'autre mode.
  expect(await fond()).toBe("rgb(237, 244, 249)");
  await page.getByRole("button", { name: "Mode sombre" }).click();
  await expect(page.getByRole("button", { name: "Mode clair" })).toBeVisible();
  expect(await fond()).toBe("rgb(12, 23, 41)");
  await auditAccessibilite(page, "accueil sombre forcé");
  // Le choix tient pour tout le parcours…
  await page.getByRole("button", { name: "C'est parti" }).click();
  expect(await fond()).toBe("rgb(12, 23, 41)");
  // … et l'emporte sur le réglage du système dans les deux sens.
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByRole("button", { name: "Mode clair" }).click();
  await expect(page.getByRole("button", { name: "Mode sombre" })).toBeVisible();
  expect(await fond()).toBe("rgb(237, 244, 249)");
});

test("le ticket de bus à partager s'affiche en aperçu, avec ou sans noms", async ({ page }) => {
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
  // Dans le récap, le partage est affiché d'emblée, juste sous le verdict, avec un gros bouton et les réseaux visibles.
  await expect(page.getByRole("heading", { name: "Partage ton ticket" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Partager mon ticket" })).toBeVisible();
  await expect(page.getByRole("link", { name: "WhatsApp" })).toBeVisible();
  const apercu = page.getByRole("img", { name: /Aperçu de ton ticket/ });
  await expect(apercu).toBeVisible();
  const taille = await apercu.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  expect(taille).toEqual([1080, 1350]);
  const avant = await apercu.getAttribute("src");
  await page.getByLabel("Afficher les noms des candidats").check();
  await expect(apercu).not.toHaveAttribute("src", avant!);
  expect(problemes).toEqual([]);
});

test("mode duo : deux trajets sur le même téléphone, puis « Ensemble »", async ({ page }) => {
  const problemes = surveiller(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "À deux" }).click();
  // Le formulaire s'ouvre sous l'illustration : l'écran y descend tout seul.
  await expect(page.getByLabel("Premier prénom")).toBeFocused();
  await expect(page.getByLabel("Premier prénom")).toBeInViewport();
  await page.getByLabel("Premier prénom").fill("Léa");
  await page.getByLabel("Second prénom").fill("Papa");
  await page.getByRole("button", { name: "Commencer à deux" }).click();

  await expect(page.getByText("Au tour de Léa")).toBeVisible();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  // Au-dessus des questions, le nom de la personne reste entièrement visible (la rue passait par-dessus, sur téléphone).
  const badge = page.getByText("Au tour de Léa");
  expect(await badge.evaluate(el => { const r = el.getBoundingClientRect(); return [r.top + 3, r.bottom - 3].every(y => el.contains(document.elementFromPoint(r.left + r.width / 2, y))); })).toBe(true);
  await repondreTout(page, 20);
  await expect(page.getByText("C'est au tour de Papa")).toBeVisible();
  await page.getByRole("button", { name: "Passer la main à Papa" }).click();

  await expect(page.getByRole("heading", { name: "Passe la main à Papa" })).toBeVisible();
  await auditAccessibilite(page, "relais");
  await page.getByRole("button", { name: "C'est moi, j'y vais" }).click();
  await expect(page.getByText("Au tour de Papa")).toBeVisible();
  await expect(page.getByText(`Candidat 1 sur ${NB_RETENUS}`)).toBeVisible();   // le classement de Léa n'est pas montré
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  // Même format que Léa : directement aux questions.
  const reponses = ["Pas du tout d'accord", "Plutôt pas d'accord", "Neutre"];
  for (let i = 0; i < 20; i++) await page.getByRole("group", { name: "Ta réponse" }).getByRole("button", { name: reponses[i % 3], exact: true }).click();
  await page.getByRole("button", { name: "Comparer nos trajets" }).click();

  await expect(page.getByRole("heading", { name: "Léa et Papa" })).toBeVisible();
  await expect(page.getByText("Entre vos deux maisons")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Le bus qui vous rapproche ensemble|Le meilleur compromis/ })).toBeVisible();
  await expect(page.locator(".duo-bus > li")).toHaveCount(NB_RETENUS);
  await expect(page.locator(".ticket .jauge-personne")).toHaveCount(2);
  // Le compromis : le bus qui laisse la personne la plus éloignée de vous deux le moins loin possible.
  const pire = await page.locator(".duo-bus > li").evaluateAll(lis => lis.map(li =>
    Math.max(...[...li.querySelectorAll(".arrets")].map(e => /porte/.test(e.textContent!) ? 0 : Number(e.textContent!.match(/\d+/)![0])))));
  const compromis = await page.locator(".ticket .arrets").evaluateAll(l => Math.max(...l.map(e => /porte/.test(e.textContent!) ? 0 : Number(e.textContent!.match(/\d+/)![0]))));
  expect(compromis).toBe(Math.min(...pire));
  expect(pire[0]).toBe(compromis);
  // Le ticket à deux : pas de prénom dans l'image ni dans le texte tant qu'on ne le demande pas.
  const ticket = page.getByRole("img", { name: /Aperçu de votre ticket/ });
  await expect(ticket).toBeVisible();
  await expect(ticket).not.toHaveAttribute("alt", /Léa|Papa/);
  const versWhatsApp = page.getByRole("link", { name: "WhatsApp" });
  expect(decodeURIComponent((await versWhatsApp.getAttribute("href"))!)).not.toMatch(/Léa|Papa/);
  await page.getByLabel("Afficher nos prénoms").check();
  await expect(ticket).toHaveAttribute("alt", /la maison de Léa et celle de Papa/);
  expect(decodeURIComponent((await versWhatsApp.getAttribute("href"))!)).toContain("la maison de Léa et celle de Papa");
  await auditAccessibilite(page, "ensemble");

  await page.getByRole("tab", { name: "Trajet de Papa" }).click();
  await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();
  await allerAuRecap(page);
  await page.getByRole("tab", { name: "Ensemble" }).click();
  await expect(page.getByRole("heading", { name: "Léa et Papa" })).toBeFocused();
  // Déjà regardé : le récap est là tout de suite, sans rejouer le trajet ni le grattage.
  await page.getByRole("tab", { name: "Trajet de Papa" }).click();
  await expect(page.getByRole("heading", { name: "Ton récap" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeFocused();
  await page.waitForTimeout(1200);
  await expect(page.locator("dialog.grattage")).toHaveCount(0);
  await page.getByRole("tab", { name: "Ensemble" }).click();
  await page.getByRole("button", { name: "Recommencer" }).click();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  expect(problemes).toEqual([]);
});

test("le rétroviseur rejoue le trajet étape par étape", async ({ page }) => {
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
  await page.getByText("Revoir le trajet question par question").click();
  const curseur = page.getByLabel("Rétroviseur : rejoue le trajet");
  await expect(curseur).toHaveValue("20");
  await curseur.fill("0");
  await expect(page.getByText("Départ : tous les bus attendent à la gare.")).toBeVisible();
  await expect(page.locator(".etiquette")).toHaveCount(0);           // pas d'étiquettes pendant le rejeu
  // Même en recadrant en plein rejeu, tous les bus restent à l'écran.
  await page.getByRole("button", { name: "Recentrer sur chez toi" }).click();
  expect(await page.locator(".carte svg[role=img]").evaluate(svg => {
    const c = svg.getBoundingClientRect();
    return [...svg.querySelectorAll<SVGGElement>(".bus")].filter(b => { const m = b.getScreenCTM()!; return m.e < c.left || m.e > c.right || m.f < c.top || m.f > c.bottom; }).length;
  })).toBe(0);
  await page.getByRole("button", { name: "Étape suivante" }).click();
  await expect(page.getByText(/^Étape 1 sur 20/)).toBeVisible();
  await expect(page.getByText(/Ta réponse/)).toBeVisible();
  await curseur.fill("20");
  await expect(page.locator(".etiquette").first()).toBeVisible();     // retour à l'arrivée
  await auditAccessibilite(page, "rétroviseur");
  expect(problemes).toEqual([]);
});

test("« Ce qui compte pour toi » : jusqu'à 3 thèmes qui comptent double", async ({ page }) => {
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
  await page.getByText("Certains sujets comptent plus pour toi ?").click();
  const groupe = page.getByRole("group", { name: "Ce qui compte pour toi" });
  const themes = groupe.getByRole("button");
  await expect(themes.first()).toBeVisible();
  expect(await themes.count()).toBeGreaterThan(3);
  for (let i = 0; i < 3; i++) await themes.nth(i).click();
  for (let i = 0; i < 3; i++) await expect(themes.nth(i)).toHaveAttribute("aria-pressed", "true");
  await expect(themes.nth(3)).toBeDisabled();
  await expect(page.getByText(/Ces sujets comptent double/)).toBeVisible();
  await auditAccessibilite(page, "priorités");
  await page.getByRole("button", { name: "Tout remettre à égalité" }).click();
  await expect(groupe.locator("[aria-pressed=true]")).toHaveCount(0);
  expect(problemes).toEqual([]);
});

test("« Affine ton résultat » : 10 questions ciblées de plus après la version rapide", async ({ page }) => {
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
  await expect(page.getByRole("heading", { name: "Affine ton résultat" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Les 80 restantes" })).toBeVisible();
  await page.getByRole("button", { name: "10 questions ciblées" }).click();
  await expect(page.getByText(/Question 21 sur 30/)).toBeVisible();
  await repondreTout(page, 10);
  await expect(page.getByText("30 réponses sur 30")).toBeVisible();
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await allerAuRecap(page);
  await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();
  // Le rétroviseur rejoue maintenant thème par thème (plus de 20 questions).
  await page.getByText("Revoir le trajet question par question").click();
  await expect(page.getByLabel("Rétroviseur : rejoue le trajet")).not.toHaveValue("30");
  expect(problemes).toEqual([]);
});

test("« Affine ton résultat » : répondre à toutes les questions restantes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await repondreTout(page, 20);
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await allerAuRecap(page);
  await page.getByRole("button", { name: "Les 80 restantes" }).click();
  await expect(page.getByText(/Question 21 sur 100/)).toBeVisible();
  await repondreTout(page, 80);
  await expect(page.getByText("100 réponses sur 100")).toBeVisible();
  await page.getByRole("button", { name: "Faire partir les bus" }).click();
  await allerAuRecap(page);
  await expect(page.getByRole("heading", { name: "Arrivée !" })).toBeVisible();
  // Plus aucune question à ajouter : le bloc disparaît.
  await expect(page.getByRole("heading", { name: "Affine ton résultat" })).toHaveCount(0);
});

test("le logo LeBonBus2027 ramène à l'accueil, après confirmation si un parcours est en cours", async ({ page }) => {
  const problemes = surveiller(page);
  await page.goto("/");
  const logo = page.getByRole("link", { name: /^LeBonBus2027\s*, retour à l'accueil$/ });
  await expect(logo).toBeVisible();
  await page.getByRole("button", { name: "C'est parti" }).click();
  await page.getByRole("group", { name: /Ton ressenti sur/ }).getByRole("button", { name: "Bof" }).click();
  // Refus : on reste où on était, rien n'est perdu.
  page.once("dialog", d => d.dismiss());
  await logo.click();
  await expect(page.getByText(`Candidat 2 sur ${NB_RETENUS}`)).toBeVisible();
  // Accord : retour à l'accueil, parcours effacé.
  page.once("dialog", d => d.accept());
  await logo.click();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  await page.getByRole("button", { name: "C'est parti" }).click();
  await expect(page.getByText(`Candidat 1 sur ${NB_RETENUS}`)).toBeVisible();
  // Depuis une page annexe aussi.
  await page.goto("/#methode");
  await page.getByRole("link", { name: /^LeBonBus2027\s*, retour à l'accueil$/ }).click();
  await expect(page.getByRole("heading", { name: "Quel bus te ramène chez toi ?" })).toBeVisible();
  expect(problemes).toEqual([]);
});

test("onglet resté ouvert pendant une mise à jour : on propose de recharger au lieu d'une page vide", async ({ page }) => {
  await page.goto("/");
  // Simule un ancien onglet : le fichier de la page n'existe plus sur le serveur.
  await page.route(/\/(assets\/Methode[^/]*\.js|src\/pages\/Methode\.svelte)/, r => r.abort());
  await page.getByRole("link", { name: "Comment ça marche", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Une nouvelle version du site est en ligne");
  await expect(page.getByRole("button", { name: "Recharger la page" })).toBeVisible();
});

test("« De quoi parle-t-on ? » : bouton bien visible, quatre volets au clavier, sources, reste déplié d'une question à l'autre", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  const bouton = page.getByRole("button", { name: /De quoi parle-t-on/ });
  await expect(bouton).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("tab")).toHaveCount(0);
  await bouton.click();
  await expect(bouton).toHaveAttribute("aria-expanded", "true");
  const encart = page.getByRole("region", { name: /De quoi parle-t-on/ });
  const onglets = encart.getByRole("tab");
  await expect(onglets.first()).toHaveAttribute("aria-selected", "true");
  await expect(encart.getByRole("tabpanel")).not.toBeEmpty();
  // Flèche droite : volet suivant ; Fin : dernier volet (« Ce qui reste un choix »).
  await onglets.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(onglets.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(onglets.last()).toHaveAttribute("aria-selected", "true");
  await expect(onglets.last()).toContainText("Ce qui reste un choix");
  await encart.getByText(/^Sources \(\d+\)$/).click();
  await expect(encart.locator(".sources a").first()).toHaveAttribute("href", /^https:\/\//);
  await auditAccessibilite(page, "explication dépliée");
  // Question suivante : toujours déplié, revenu au premier volet.
  await page.getByRole("button", { name: "Passer", exact: true }).click();
  await expect(bouton).toHaveAttribute("aria-expanded", "true");
  await expect(encart.getByRole("tab").first()).toHaveAttribute("aria-selected", "true");
  await auditAccessibilite(page, "question suivante, explication toujours dépliée");
});

test("le récap ne répète pas le diaporama, mais permet de revoir toute la révélation", async ({ page }) => {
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
  await expect(page.locator(".afficheur")).toBeVisible();
  await expect(page.locator(".avant-apres, .girouette")).toHaveCount(0);
  await page.getByRole("button", { name: "Revoir la révélation" }).click();
  await expect(page.locator("dialog.grattage h2")).toBeFocused();
  await gratterTout(page);
  await page.getByRole("button", { name: "Passer au récap" }).click();
  await expect(page.getByRole("heading", { name: "Ton récap" })).toBeVisible();
  expect(problemes).toEqual([]);
});

test("la question reste visible en haut de l'écran pendant qu'on lit « De quoi parle-t-on ? »", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await classerTout(page);
  await page.getByRole("button", { name: /place aux questions/ }).click();
  await page.getByRole("button", { name: /Version rapide/ }).click();
  await page.getByRole("button", { name: /De quoi parle-t-on/ }).click();
  await page.getByRole("button", { name: "Passer", exact: true }).scrollIntoViewIfNeeded();
  const haut = await page.locator("h1.question").evaluate(e => e.getBoundingClientRect().top);
  expect(haut).toBeGreaterThanOrEqual(-1);
  expect(haut).toBeLessThan(5);
  await auditAccessibilite(page, "question collée en haut");
});

test.describe("bande-annonce de l'accueil", () => {
  test("se joue, se met en pause et se passe", async ({ page }) => {
    const problemes = surveiller(page);
    await page.goto("/");
    const bande = page.getByRole("region", { name: /Comment ça marche/ });
    const ecran = bande.locator(".ecran");
    await expect(ecran).toBeVisible();
    // Les étapes sont lisibles en texte par les lecteurs d'écran ; le décor animé leur est caché.
    await expect(bande.getByRole("listitem")).toHaveCount(6);
    await expect(ecran.locator(".scene")).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("button", { name: "C'est parti" })).toBeVisible();

    // Elle démarre dès qu'elle est à l'écran, puis avance toute seule…
    await ecran.scrollIntoViewIfNeeded();
    await ecran.evaluate(e => e.scrollIntoView({ block: "center" }));
    await expect.poll(async () => Number(await ecran.getAttribute("data-temps"))).toBeGreaterThan(10);
    await auditAccessibilite(page, "bande-annonce");

    // … et s'arrête avec le bouton pause.
    await bande.getByRole("button", { name: "Pause" }).click();
    await expect(bande.getByRole("button", { name: "Reprendre" })).toBeVisible();
    const fige = await ecran.getAttribute("data-temps");
    await page.waitForTimeout(1200);
    await expect(ecran).toHaveAttribute("data-temps", fige!);
    await bande.getByRole("button", { name: "Reprendre" }).click();
    await expect.poll(async () => ecran.getAttribute("data-temps")).not.toBe(fige);

    // « Passer » va droit au bouton pour commencer, la bande-annonce reste sur sa morale.
    await bande.getByRole("button", { name: "Passer" }).click();
    await expect(page.getByRole("button", { name: "C'est parti" })).toBeFocused();
    await expect(ecran).toHaveAttribute("data-scene", "5");
    await expect(bande.getByRole("button", { name: "Rejouer" })).toBeVisible();
    await bande.getByRole("button", { name: "Rejouer" }).click();
    await expect(ecran).toHaveAttribute("data-scene", "0");
    expect(problemes).toEqual([]);
  });

  test("en mouvement réduit, les étapes s'affichent en vignettes fixes", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const bande = page.getByRole("region", { name: /Comment ça marche/ });
    await expect(bande.locator(".vignettes > li")).toHaveCount(5);
    await expect(bande.locator(".ecran")).toHaveCount(0);
    await expect(bande.getByRole("button", { name: "Pause" })).toHaveCount(0);
    await expect(bande.getByText("Prends celui qui te rapproche le plus.")).toBeVisible();
    await auditAccessibilite(page, "vignettes");
  });
});

test("silence des sondages : la veille et le jour du vote, plus aucun sondage et tous les candidats proposés", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-04-17T12:00:00+02:00"));   // samedi, veille du premier tour
  await page.goto("/");
  await expect(page.locator("footer")).not.toContainText(/sondage|Pouls/i);
  await page.getByRole("button", { name: "C'est parti" }).click();
  await expect(page.getByText(/candidats recensés par MonVote2027/)).toBeVisible();
  await expect(page.getByText(`Candidat 1 sur ${NB_CANDIDATS}`)).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/sondage/i);
  for (const ecran of ["#methode", "#a-propos", "#mentions-legales"]) {
    await page.goto("/" + ecran);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/Pouls|moyenne des sondages/i);
  }
});

test("hors silence, la moyenne des sondages reste citée", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-04-25T12:00:00+02:00"));   // entre les deux tours
  await page.goto("/");
  await expect(page.locator("footer")).toContainText("Pouls");
});
