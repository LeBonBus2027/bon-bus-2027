<script lang="ts">
  import Bus from "../lib/Bus.svelte";
  import { NIVEAUX, type Niveau } from "../lib/niveaux";
  import type { Revelation } from "../lib/revelation";
  import { lignesPartage, lignesTicket } from "../lib/partage";
  import { imageSvg } from "../lib/image";
  import { dessinerTicket } from "../lib/ticket";

  let { revelation, bacs, titre = true, vedette = false }: {
    revelation: Revelation; bacs: Record<string, Niveau>;
    /** false quand le titre est déjà donné autour (diaporama). */
    titre?: boolean;
    /** Récap : sur fond bleu nuit, gros bouton jaune et réseaux visibles d'emblée (on veut que ça circule). */
    vedette?: boolean;
  } = $props();

  let avecNoms = $state(false);
  let enCours = $state(false);
  let message = $state("");
  // Un dessin caché de chaque bus, sérialisé en image pour le ticket.
  let dessins = $state<Partial<Record<Niveau, SVGSVGElement>>>({});
  let apercu = $state<string | null>(null);
  /** L'image de l'aperçu, prête à partir : le partage s'ouvre tout de suite. Vide tant qu'elle ne correspond pas à la case « noms ». */
  let pret: File | null = null;
  // On partage l'accueil, jamais un résultat : ni réponse ni classement dans l'adresse.
  const lien = `${location.origin}${location.pathname}`;
  const APPEL = "Et toi, quel bus te ramène chez toi ?";

  // Le hashtag permet de suivre ce qui se dit du site sur les réseaux (aucune mesure d'audience sur le site lui-même).
  const HASHTAG = "#LeBonBus2027";
  const texte = $derived(`${lignesPartage(revelation, bacs, avecNoms).join(" ")} ${APPEL} ${HASHTAG}`);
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

  async function imageBus(niveau: Niveau): Promise<HTMLImageElement | null> {
    const svg = dessins[niveau];
    if (!svg) return null;
    return imageSvg(svg);
  }

  async function creerImage(): Promise<File> {
    const blob = await dessinerTicket(lignesTicket(revelation, bacs, avecNoms), imageBus, location.host);
    return new File([blob], "mon-ticket-2027.png", { type: "image/png" });
  }

  // Aperçu du ticket, refait quand on coche ou décoche les noms.
  $effect(() => {
    void avecNoms;
    if (NIVEAUX.some(n => !dessins[n.cle])) return;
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

  /** Menu de partage du téléphone (HTTPS uniquement) ; sinon on renvoie vers les boutons. */
  async function partager() {
    enCours = true;
    message = "";
    try {
      if (!navigator.share) { message = "Ton navigateur ne propose pas le partage direct : choisis un réseau ci-dessous."; return; }
      const fichier = pret ?? await creerImage().catch(() => null);
      if (fichier && navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier], text: texte, url: lien });
      else await navigator.share({ text: texte, url: lien });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) message = "Le partage n'a pas abouti : choisis un réseau ci-dessous.";
    } finally {
      enCours = false;
    }
  }

  /** Avant d'ouvrir Facebook ou LinkedIn : copie du texte (le lien, lui, est transmis au réseau). */
  async function copierAvant(r: { copie?: boolean }) {
    if (!r.copie) return;
    try {
      await navigator.clipboard.writeText(texte);
      message = "Ton texte est copié : colle-le dans ta publication.";
    } catch { /* presse-papiers indisponible (page non sécurisée) : le lien est partagé sans texte */ }
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(`${texte} ${lien}`);
      message = "Texte et lien copiés : tu n'as plus qu'à les coller.";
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
      message = "L'image n'a pas pu être créée. Fais plutôt une capture d'écran.";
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

<div class="boite partage" class:nu={!titre} class:vedette>
  {#if titre}<h2>Partage ton trajet</h2>{/if}
  {#if apercu}<img class="apercu" src={apercu} alt="Aperçu de ton ticket de bus à partager : {lignesTicket(revelation, bacs, avecNoms).map(l => `${l.titre.toLowerCase()}, ${l.arrets === 0 ? "devant chez moi" : `${l.arrets} arrêt${l.arrets > 1 ? "s" : ""}`}`).join(" ; ")}." />{/if}
  <p><button class="principal" class:geant={vedette} onclick={partager} disabled={enCours}>
    {#if vedette}<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>{/if}
    {enCours ? "Préparation…" : vedette ? "Partager mon ticket" : "Partager"}
  </button></p>
  {#if vedette}{@render listeReseaux()}{/if}
  <label><input type="checkbox" bind:checked={avecNoms} /> Afficher les noms des candidats</label>
  <p class="discret petit">Sans les noms, ton partage ne dévoile pas tes préférences : il donne juste envie d'essayer. Le lien mène à l'accueil, jamais à ton résultat.</p>
  {#if !vedette}
    <details>
      <summary>Choisir un réseau, copier le texte ou télécharger l'image</summary>
      {@render listeReseaux()}
    </details>
  {/if}
  {#if message}<p role="status">{message}</p>{/if}
  <div class="cache" aria-hidden="true">
    {#each NIVEAUX as n (n.cle)}
      <svg bind:this={dessins[n.cle]} viewBox="-20 -6 230 107" xmlns="http://www.w3.org/2000/svg"><Bus niveau={n.cle} /></svg>
    {/each}
  </div>
</div>

<style>
  .partage { margin: 16px 0; }
  /* Dans le diaporama : pas de boîte autour. */
  .nu { margin: 0; padding: 0; background: none; }
  h2 { margin-top: 0; }
  .reseaux { list-style: none; padding: 0; margin: 4px 0 12px; display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 8px; }
  .reseau { display: flex; width: 100%; align-items: center; justify-content: center; min-height: 48px; padding: 6px 10px; border-radius: 10px; border: 0; background: var(--creux); color: var(--encre); text-decoration: none; font-size: 16px; font-weight: 700; line-height: 1.15; text-align: center; }
  label { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; font-weight: 650; }
  input { width: 24px; height: 24px; margin: 0; flex: none; }
  .partage p:last-of-type { margin-bottom: 0; }
  summary { min-height: 48px; padding: 12px 0; font-weight: 700; color: var(--lien); }
  .principal { width: 100%; }
  .cache { position: absolute; width: 1px; height: 1px; overflow: hidden; left: -9999px; }
  .apercu { display: block; width: 100%; max-width: 270px; height: auto; margin: 0 auto 18px; border-radius: 12px; box-shadow: var(--ombre); transform: rotate(-1.5deg); }
  .geant { display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 62px; font-size: 21px; }
  .icone { width: 24px; height: 24px; flex: none; }
  /* Récap : posé sur le bleu nuit de la page. */
  .vedette { color: #fff; }
  .vedette .reseau { background: #1c3558; color: #fff; }
  .vedette .discret { color: #c9d4e3; }
  .vedette [role="status"] { color: var(--jaune); font-weight: 700; }
  @media (hover: hover) and (pointer: fine) { .reseau:hover { text-decoration: underline; } }
</style>
