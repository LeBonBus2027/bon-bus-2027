import { expect, test } from "@playwright/test";
import { auditAccessibilite } from "./outils";

const PAGES = ["methode", "confidentialite", "mentions-legales", "a-propos"];

for (const theme of ["light", "dark"] as const) {
  test(`pages annexes : lisibles, accessibles, sans débordement (${theme})`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    for (const id of PAGES) {
      await page.goto(`/#${id}`);
      await expect(page.locator("#page h1")).toBeVisible();
      for (const d of await page.locator("#page details").all()) {
        await d.locator("summary").click();
        const air = await d.evaluate(e => e.getBoundingClientRect().bottom - e.lastElementChild!.getBoundingClientRect().bottom);
        expect(air, `${id} : de l'air sous la dernière ligne du volet`).toBeGreaterThan(8);
      }
      await auditAccessibilite(page, `${id} ${theme}`);
      for (const largeur of [320, 390, 800, 1280]) {
        await page.setViewportSize({ width: largeur, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} à ${largeur} px`).toBeLessThanOrEqual(0);
      }
    }
  });
}

test("Comment ça marche : l'essai applique la vraie règle, au clavier aussi", async ({ page }) => {
  await page.goto("/#methode");
  const toi = page.getByRole("slider", { name: /Ta réponse/ }), lui = page.getByRole("slider", { name: /La position du candidat/ });
  const actif = page.locator(".regles .actif");
  await expect(actif).toContainText("il avance de 1 pas");
  await lui.press("End");
  await expect(actif).toContainText("il avance de 2 pas");
  await toi.press("Home");
  await expect(toi).toHaveAttribute("aria-valuetext", "Pas du tout d'accord");
  await expect(actif).toContainText("il recule de 2 pas");
  await lui.fill("0");
  await expect(actif).toContainText("il ne bouge pas");
});
