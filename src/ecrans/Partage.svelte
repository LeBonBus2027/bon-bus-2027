<script lang="ts">
  import Bus from "../lib/Bus.svelte";
  import { imageSvg } from "../lib/image";
  import type { Niveau } from "../lib/niveaux";
  import type { APartager } from "../lib/partage";

  /** Partager un ticket, celui d'un trajet ou celui d'un duo : l'aperçu, le menu du téléphone, les réseaux. */
  let { contenu, vedette = false }: {
    contenu: APartager;
    /** Un encadré bleu nuit à part, avec son titre et les réseaux visibles d'emblée (on veut que ça circule). */
    vedette?: boolean;
  } = $props();

  let avecNoms = $state(false);
  let enCours = $state(false);
  let message = $state("");
  // Un dessin caché de chaque bus du ticket, sérialisé en image.
  let dessins = $state<Partial<Record<Niveau, SVGSVGElement>>>({});
  let apercu = $state<string | null>(null);
  let sorti = $state(false);
  /** L'image de l'aperçu, prête à partir : le partage s'ouvre tout de suite. Vide tant qu'elle ne correspond pas à la case « noms ». */
  let pret: File | null = null;
  // On partage l'accueil, jamais un résultat : ni réponse ni classement dans l'adresse.
  const lien = `${location.origin}${location.pathname}`;

  // Le hashtag permet de suivre ce qui se dit du site sur les réseaux (aucune mesure d'audience sur le site lui-même).
  const texte = $derived(`${contenu.texte(avecNoms)} ${contenu.appel} #LeBonBus2027`);
  const e = encodeURIComponent;

  // Simples liens vers les pages de partage des réseaux : aucun de leurs scripts n'est chargé ici.
  const reseaux = $derived([
    { nom: "WhatsApp", url: `https://wa.me/?text=${e(`${texte} ${lien}`)}` },
    // Facebook et LinkedIn refusent tout texte prérempli : on le copie au clic, il n'y a plus qu'à le coller.
    { nom: "Facebook", url: `https://www.facebook.com/sharer/sharer.php?u=${e(lien)}`, copie: true },
    { nom: "X", url: `https://x.com/intent/post?text=${e(texte)}&url=${e(lien)}` },
    { nom: "Bluesky", url: `https://bsky.app/intent/compose?text=${e(`${texte} ${lien}`)}` },
    { nom: "LinkedIn", url: `https://www.linkedin.com/sharing/share-offsite/?url=${e(lien)}`, copie: true },
    { nom: "Telegram", url: `https://t.me/share/url?url=${e(lien)}&text=${e(texte)}` },
  ]);

  const imageBus = async (niveau: Niveau) => { const svg = dessins[niveau]; return svg ? imageSvg(svg) : null; };
  const creerImage = async () => new File([await contenu.dessiner(avecNoms, imageBus, location.host)], "ticket-lebonbus2027.png", { type: "image/png" });

  // Aperçu du ticket, refait quand on coche ou décoche les noms.
  $effect(() => {
    if (contenu.bus.some(n => !dessins[n])) return;
    pret = null;
    let annule = false;
    let url: string | null = null;
    creerImage().then(f => {
      if (annule) return;
      pret = f;
      url = URL.createObjectURL(f);
      apercu = url;
    }).catch(() => { apercu = null; });
    return () => { annule = true; if (url) URL.revokeObjectURL(url); };
  });

  /** Le ticket ne sort de la machine que lorsqu'on l'a sous les yeux. */
  function guetter(machine: HTMLElement) {
    const guet = new IntersectionObserver(([x]) => { if (x!.isIntersecting) { sorti = true; guet.disconnect(); } }, { rootMargin: "0px 0px -30% 0px" });
    guet.observe(machine);
    return () => guet.disconnect();
  }

  /** Menu de partage du téléphone (HTTPS uniquement) ; sinon on renvoie vers les boutons. */
  async function partager() {
    enCours = true;
    message = "";
    try {
      if (!navigator.share) { message = "Ce navigateur ne propose pas le partage direct : les réseaux sont juste au-dessous."; return; }
      const fichier = pret ?? await creerImage().catch(() => null);
      if (fichier && navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier], text: texte, url: lien });
      else await navigator.share({ text: texte, url: lien });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) message = "Le partage n'a pas abouti : les réseaux sont juste au-dessous.";
    } finally {
      enCours = false;
    }
  }

  /** Avant d'ouvrir Facebook ou LinkedIn : copie du texte (le lien, lui, est transmis au réseau). */
  async function copierAvant(r: { copie?: boolean }) {
    if (!r.copie) return;
    try {
      await navigator.clipboard.writeText(texte);
      message = "Texte copié : il n'y a plus qu'à le coller dans la publication.";
    } catch { /* presse-papiers indisponible (page non sécurisée) : le lien est partagé sans texte */ }
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(`${texte} ${lien}`);
      message = "Texte et lien copiés : il n'y a plus qu'à les coller.";
    } catch {
      message = `Copie impossible ici. Voici le lien : ${lien}`;
    }
  }

  async function telecharger() {
    try {
      const f = pret ?? await creerImage();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      message = "L'image n'a pas pu être créée. Une capture d'écran fera l'affaire.";
    }
  }
</script>

{#snippet listeReseaux()}
  <ul class="reseaux" aria-label="Partager sur un réseau">
    {#each reseaux as r (r.nom)}
      <li><a class="reseau" href={r.url} target="_blank" rel="noopener noreferrer" onclick={() => copierAvant(r)}>{r.nom}</a></li>
    {/each}
    <li><button class="reseau" onclick={copier}>Copier texte et lien</button></li>
    <li><button class="reseau" onclick={telecharger}>Télécharger l'image</button></li>
  </ul>
{/snippet}

{#snippet corps()}
  <div class="machine" {@attach guetter}>{#if apercu}<img class="apercu" class:sorti src={apercu} width="1080" height="1350" alt={contenu.description(avecNoms)} />{/if}</div>
  <p><button class="principal" class:geant={vedette} onclick={partager} disabled={enCours}>
    <svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
    {enCours ? "Préparation…" : contenu.bouton}
  </button></p>
  {#if message}<p class="message" role="status">{message}</p>{/if}
  {#if vedette}{@render listeReseaux()}{/if}
  <label><input type="checkbox" bind:checked={avecNoms} /> {contenu.choix}</label>
  <p class="discret petit">{contenu.discretion}</p>
  {#if !vedette}
    <details>
      <summary>Choisir un réseau, copier le texte ou télécharger l'image</summary>
      {@render listeReseaux()}
    </details>
  {/if}
  <div class="cache" aria-hidden="true">
    {#each contenu.bus as n (n)}
      <svg bind:this={dessins[n]} viewBox="-20 -6 230 107" xmlns="http://www.w3.org/2000/svg"><Bus niveau={n} /></svg>
    {/each}
  </div>
{/snippet}

{#if vedette}
  <section class="partage vedette" aria-labelledby="titre-partage">
    <h2 id="titre-partage">{contenu.titre}</h2>
    <p class="accroche">{contenu.invitation}</p>
    {@render corps()}
  </section>
{:else}
  <div class="partage">{@render corps()}</div>
{/if}

<style>
  /* La fente de la machine : le ticket en descend cran par cran, puis il y reste accroché. */
  .machine { position: relative; max-width: 320px; aspect-ratio: 4 / 5; margin: 0 auto 20px; clip-path: inset(0 -30px -40px); }
  .machine::before { content: ""; position: absolute; z-index: 1; inset: 0 -12px auto; height: 12px; border-radius: 99px; background: #050d18; box-shadow: inset 0 -3px 0 #2b3d58; }
  .apercu { display: block; width: 100%; height: auto; margin-top: 6px; border-radius: 0 0 12px 12px; box-shadow: var(--ombre); }
  .reseaux { list-style: none; padding: 0; margin: 4px 0 12px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .reseau { display: flex; width: 100%; align-items: center; justify-content: center; min-height: 48px; padding: 6px 10px; border-radius: 10px; border: 0; background: var(--creux); color: var(--encre); text-decoration: none; font-size: 16px; font-weight: 700; line-height: 1.15; text-align: center; }
  label { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; font-weight: 650; }
  input { width: 24px; height: 24px; margin: 0; flex: none; }
  .partage p:last-of-type { margin-bottom: 0; }
  summary { min-height: 48px; padding: 12px 0; font-weight: 700; color: var(--lien); }
  .principal { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; }
  .geant { min-height: 62px; font-size: 21px; }
  .icone { width: 24px; height: 24px; flex: none; }
  .message { font-weight: 700; }
  .cache { position: absolute; width: 1px; height: 1px; overflow: hidden; left: -9999px; }
  .vedette { padding: 24px 20px; border-radius: 20px; background: var(--marque); color: #fff; }
  .vedette h2 { margin: 0 0 6px; }
  .accroche { margin: 0 0 16px; line-height: 1.4; }
  .vedette .reseau { background: #1c3558; color: #fff; }
  .vedette .discret { color: #c9d4e3; }
  .vedette .message { color: var(--jaune); }
  @media (min-width: 860px) { .vedette .reseaux { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (hover: hover) and (pointer: fine) { .reseau:hover { text-decoration: underline; } }
  @media (prefers-reduced-motion: no-preference) {
    .apercu:not(.sorti) { transform: translateY(-104%); }
    .sorti { animation: imprime 1.1s steps(15) backwards; }
    @keyframes imprime { from { transform: translateY(-104%); } }
  }
</style>
