#!/usr/bin/env node
/**
 * Image d'aperçu des liens partagés (Open Graph, 1200 × 630) : la rue de l'accueil, sans aucun résultat personnel.
 * Le site est photographié par Chromium (Playwright), boutons retirés, titre agrandi.
 *   node scripts/og-image.mjs   →  public/og.png
 */
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const sortie = fileURLToPath(new URL("../public/og.png", import.meta.url));
const site = await createServer({ server: { port: 5198 }, logLevel: "error" });
await site.listen();
const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light", reducedMotion: "reduce" });
await page.goto(site.resolvedUrls.local[0]);
await page.evaluate(async () => {
  const q = s => document.querySelector(s), hero = q(".hero");
  for (const e of [q("header"), q(".hero .nuages"), q(".haut"), q(".chapo"), q(".actions")]) e.style.display = "none";
  Object.assign(hero.style, { position: "fixed", inset: "0", margin: "0", height: "630px", zIndex: "9" });
  hero.querySelector(".rue").style.setProperty("--h", "455px");
  Object.assign(q("h1").style, { fontSize: "126px", margin: "22px 0 0 40px" });
  Object.assign(q(".titre").style, { maxWidth: "none", margin: "0" });
  // Bas de l'image : l'adresse et le hashtag, pour retrouver le site.
  const bas = document.createElement("div");
  Object.assign(bas.style, { position: "absolute", inset: "auto 0 0", height: "64px", padding: "0 56px", display: "flex", justifyContent: "space-between", alignItems: "center",
    background: "#0b1f3a", color: "#fff", font: "800 32px var(--texte)" });
  const adresse = document.createElement("span"), mot = document.createElement("span");
  adresse.textContent = "lebonbus2027.fr"; mot.textContent = "#LeBonBus2027"; mot.style.color = "#ffcd00";
  bas.append(adresse, mot); hero.append(bas);
  hero.querySelector(".rue").style.bottom = "64px";
  await document.fonts.ready;
});
await page.waitForTimeout(500);
await page.screenshot({ path: sortie });
await navigateur.close();
await site.close();
console.log(`Image écrite : ${sortie}`);
