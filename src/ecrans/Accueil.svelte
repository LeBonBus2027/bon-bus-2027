<script lang="ts">
  import Icone from "../lib/Icone.svelte";
  import { mouvementReduit } from "../lib/animation";
  import Rue from "../lib/Rue.svelte";
  import { choisirTheme, themeActuel } from "../lib/theme";

  /** noms = null : parcours solo ; deux prénoms : mode duo (chacun son tour sur le même téléphone). */
  let { onCommencer }: { onCommencer: (noms: [string, string] | null) => void } = $props();

  let duo = $state(false);
  let nom1 = $state("");
  let nom2 = $state("");
  let theme = $state(themeActuel());
  // Tant qu'on n'a rien forcé, le bouton suit le réglage du système, même s'il change pendant la visite.
  $effect(() => {
    const systeme = matchMedia("(prefers-color-scheme: dark)");
    const suivre = () => { theme = themeActuel(); };
    systeme.addEventListener("change", suivre);
    return () => systeme.removeEventListener("change", suivre);
  });
  function basculerTheme() {
    theme = themeActuel() === "sombre" ? "clair" : "sombre";
    choisirTheme(theme);
  }
  /** Le formulaire à deux s'ouvre sous la rue, souvent hors de l'écran : on y descend et on se place sur le premier prénom. */
  function montrer(formulaire: HTMLFormElement) {
    formulaire.scrollIntoView({ block: "center", behavior: mouvementReduit() ? "auto" : "smooth" });
    formulaire.querySelector("input")?.focus({ preventScroll: true });
  }
  const propre = (n: string, defaut: string) => n.trim().slice(0, 24) || defaut;

  // La bande-annonce (carte, bus animés) arrive à part : le bouton « C'est parti » ne l'attend pas.
  const bandeAnnonce = import("./BandeAnnonce.svelte");
  let partir: HTMLButtonElement | undefined = $state();
  /** On est parti : le bus démarre. */
  let depart = $state(false);
  function commencer(noms: [string, string] | null) { depart = true; onCommencer(noms); }
</script>

<div class="hero">
  <Rue bus="adore" voyage {depart} cadre="droite" />
  <div class="titre">
    <div class="haut">
      <p>Présidentielle 2027</p>
      <!-- Le bouton annonce le mode vers lequel il bascule. -->
      <button class="theme" onclick={basculerTheme}><Icone nom={theme === "sombre" ? "soleil" : "lune"} /> {theme === "sombre" ? "Mode clair" : "Mode sombre"}</button>
    </div>
    <h1 tabindex="-1">Quel bus te ramène chez toi&nbsp;?</h1>
    <p class="chapo">Range les candidats, réponds aux questions, et regarde quel bus s'arrête vraiment le plus près de ta porte.</p>
    <div class="actions">
      <button class="principal" bind:this={partir} onclick={() => commencer(null)}>C'est parti</button>
      <button class="second" onclick={() => (duo = !duo)} aria-expanded={duo}>À deux</button>
      <span class="duree">5 minutes environ</span>
    </div>
  </div>
</div>

{#if duo}
  <form class="boite duo" {@attach montrer} onsubmit={ev => { ev.preventDefault(); commencer([propre(nom1, "Personne 1"), propre(nom2, "Personne 2")]); }}>
    <p><strong>Idéal en famille ou entre amis.</strong> Chaque personne range les candidats et répond à son tour, sur cet appareil, puis on compare vos deux trajets.</p>
    <label>Premier prénom <input bind:value={nom1} maxlength="24" placeholder="Personne 1" autocomplete="off" /></label>
    <label>Second prénom <input bind:value={nom2} maxlength="24" placeholder="Personne 2" autocomplete="off" /></label>
    <p class="discret petit">Les prénoms restent sur cet appareil et disparaissent à la fermeture de la page.</p>
    <button class="principal" type="submit">Commencer à deux</button>
  </form>
{/if}

{#await bandeAnnonce}
  <div class="attente" aria-hidden="true"></div>
{:then { default: BandeAnnonce }}
  <BandeAnnonce onPasser={() => partir?.focus()} />
{:catch}
  <!-- Pas de bande-annonce : le jeu se comprend sans. -->
{/await}

<p class="prive"><Icone nom="cadenas" taille={26} /> <span>Rien n'est enregistré : tout se passe dans ton navigateur et disparaît quand tu fermes la page. Pas de compte, pas de cookie, pas de pub.</span></p>

<style>
  /* La ville occupe tout le premier écran, d'un bord à l'autre ; le titre est posé dans le ciel. */
  .hero { position: relative; isolation: isolate; margin: -20px calc(50% - 50vw) 0; height: calc(100svh - 64px); min-height: 590px; max-height: 860px; overflow: hidden; }
  .hero > :global(.rue) { z-index: -1; --h: min(70 * var(--ph), 104 * var(--pl), 580px); }
  /* Téléphone : les toits s'arrêtent sous le texte (375 px de haut), et le soleil se pose sur la colline. */
  @media (max-width: 700px) and (min-height: 501px) {
    .hero > :global(.rue) { --h: min(104 * var(--pl), (100 * var(--ph) - 375px) * 1.54, 580px); }
    .hero > :global(.rue .astre) { top: auto; bottom: calc(var(--h) * 0.6); right: calc(9 * var(--pl)); }
  }
  .titre { max-width: 1080px; margin: 0 auto; padding: 16px 16px 0; }
  .haut { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .haut p { margin: 0; font-weight: 750; }
  .theme { display: inline-flex; flex: none; align-items: center; gap: 8px; min-height: 44px; padding: 6px 16px; font-size: 16px; border-radius: 999px; background: var(--carte); border-color: var(--carte); }
  h1 { font-size: clamp(44px, 15.5vw, 118px); line-height: 0.84; margin: clamp(10px, 2.5svh, 28px) 0 12px; max-width: 5.8em; font-weight: 900; }
  .chapo { max-width: 32em; font-size: clamp(17px, 2vw, 20px); line-height: 1.35; font-weight: 600; margin-bottom: 16px; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .actions .principal { font-size: 22px; min-height: 60px; padding-inline: 34px; }
  .second { min-height: 60px; padding-inline: 24px; background: var(--carte); border-color: var(--carte); font-size: 20px; }
  .duree { font-weight: 650; margin-left: 4px; }
  @media (max-width: 480px) { .duree { flex-basis: 100%; margin: 0; } }
  /* Tout petit écran, ou affichage agrandi : les deux boutons tiennent côte à côte. */
  @media (max-width: 350px) { .actions .principal { padding-inline: 26px; } .second { padding-inline: 20px; } }
  @media (min-width: 860px) { .chapo { max-width: 26em; } }
  /* Téléphone couché : la ville tient presque dans l'écran. */
  @media (min-width: 600px) and (max-height: 500px) { .hero { min-height: 430px; } }
  /* Écran large et bas (petit portable, téléphone couché) : titre plus petit et rue plus basse, pour que le texte reste dans le ciel. */
  @media (min-width: 860px) and (max-height: 820px), (min-width: 600px) and (max-height: 500px) {
    .hero > :global(.rue) { --h: calc(60 * var(--ph)); }
    h1 { font-size: max(11.5svh, 44px); margin: 4px 0 10px; }
    .chapo { max-width: none; margin-bottom: 12px; }
  }
  /* Place réservée à la bande-annonce le temps qu'elle arrive : la page ne saute pas. */
  .attente { max-width: 760px; margin: 56px auto 40px; aspect-ratio: 3 / 2.5; border-radius: 20px; background: var(--creux); }
  .duo { display: grid; gap: 12px; margin: 20px auto; max-width: 560px; box-shadow: var(--ombre); }
  .duo p { margin: 0; }
  .duo label { display: grid; gap: 4px; font-weight: 700; }
  .duo input { font: inherit; min-height: 50px; padding: 8px 14px; border: 2px solid var(--discret); border-radius: 12px; background: var(--fond); color: var(--encre); }
  .prive { display: flex; gap: 14px; align-items: flex-start; max-width: 760px; margin: 0 auto; }
</style>
