<script lang="ts">
  import Icone from "./Icone.svelte";
  import { dateLongue, redaction } from "./candidats";
  import { chargerExplication, minutesDeLecture, type Bloc, type Explication } from "./explications";

  /**
   * « De quoi parle-t-on ? » sous chaque question : un grand bouton qui déplie l'explication (le même texte quelle que
   * soit la réponse). Quatre volets en onglets (le contexte, les preuves, à savoir aussi, ce qui reste un choix), le premier ouvert
   * d'office, et les sources en bas. Le texte vient d'un fichier de données : il est affiché comme du texte, jamais
   * comme du HTML ; seul le gras (**…**) est mis en forme.
   */
  let { id, suivante, ouvert = $bindable(false) }: {
    id: string;
    /** Question d'après : si le volet est déplié, son texte est préparé d'avance. */
    suivante?: string;
    /** Déplié ou non ; gardé d'une question à l'autre par la page des questions. */
    ouvert?: boolean;
  } = $props();

  // Le texte n'est téléchargé que si on le déplie.
  let recu = $state.raw<{ id: string; texte: Explication } | null>(null);
  let echec = $state(false);
  let essai = $state(0);
  const texte = $derived(recu?.id === id ? recu.texte : null);
  $effect(() => {
    void essai;
    if (!ouvert) return;
    const q = id;
    let annule = false;
    echec = false;
    chargerExplication(q).then(t => { if (!annule) recu = { id: q, texte: t }; }, () => { if (!annule) echec = true; });
    if (suivante) chargerExplication(suivante).catch(() => undefined);
    return () => { annule = true; };
  });

  type Volet = { cle: string; libelle: string; blocs: Bloc[] };
  const volets = $derived<Volet[]>(!texte ? [] : [
    ...(texte.contexte ? [{ cle: "contexte", libelle: "Le contexte", blocs: [texte.contexte] }] : []),
    ...(texte.preuves.length ? [{ cle: "preuves", libelle: "Les preuves", blocs: texte.preuves }] : []),
    { cle: "aussi", libelle: "À savoir aussi", blocs: [{ titre: "Ce qu'il faut savoir aussi", elements: texte.aussi }] },
    { cle: "choix", libelle: "Ce qui reste un choix", blocs: [{ titre: "Ce qui reste un choix", elements: texte.choix }] },
  ]);

  let actif = $state(0);
  // Nouvelle question : on revient au premier volet.
  $effect(() => { void id; actif = 0; });
  const volet = $derived(volets[Math.min(actif, volets.length - 1)]);
  const minutes = $derived(minutesDeLecture(id) ?? 1);

  const boutons: HTMLButtonElement[] = [];
  function clavier(e: KeyboardEvent, i: number) {
    const n = volets.length;
    const cible = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (cible < 0) return;
    e.preventDefault();
    actif = cible;
    boutons[cible]?.focus();
  }

  /** « **gras** texte » → morceaux à afficher. */
  const morceaux = (s: string) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(m => m.startsWith("**") && m.endsWith("**") ? { g: true, t: m.slice(2, -2) } : { g: false, t: m });
  const estPuce = (s: string) => s.startsWith("- ");
  /** Regroupe les puces consécutives en listes. */
  function groupes(elements: string[]) {
    const out: ({ liste: false; t: string } | { liste: true; items: string[] })[] = [];
    for (const e of elements) {
      const der = out.at(-1);
      if (estPuce(e)) { if (der?.liste) der.items.push(e.slice(2)); else out.push({ liste: true, items: [e.slice(2)] }); }
      else out.push({ liste: false, t: e });
    }
    return out;
  }
  const domaine = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
</script>

{#snippet riche(s: string)}{#each morceaux(s) as m, i (i)}{#if m.g}<strong>{m.t}</strong>{:else}{m.t}{/if}{/each}{/snippet}

<section class="plus-loin" class:ouvert aria-labelledby="titre-plus-loin-{id}">
  <h2 class="titre">
    <button class="declencheur" id="titre-plus-loin-{id}" aria-expanded={ouvert} aria-controls="corps-plus-loin-{id}" onclick={() => (ouvert = !ouvert)}>
      <span class="pastille" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.2 9.2a2.9 2.9 0 1 1 4 2.7c-.8.4-1.2 1-1.2 1.9v.4" /><path d="M12 17.6v.1" /></svg>
      </span>
      <span class="libelles">
        <span class="principal-texte">De quoi parle-t-on ?</span>
        <span class="sous-texte">Contexte, preuves, sources · {minutes} min</span>
      </span>
      <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
    </button>
  </h2>

  {#if ouvert}
  <div class="corps" id="corps-plus-loin-{id}">
  {#if texte && volet}

  <div class="onglets" role="tablist" aria-label="Volets de l'explication">
    {#each volets as v, i (v.cle)}
      <button
        bind:this={boutons[i]}
        role="tab"
        id="onglet-{id}-{v.cle}"
        aria-selected={actif === i}
        aria-controls="volet-{id}"
        tabindex={actif === i ? 0 : -1}
        onclick={() => (actif = i)}
        onkeydown={e => clavier(e, i)}
      ><span class="num" aria-hidden="true">{i + 1}</span>{v.libelle}</button>
    {/each}
  </div>

  <div class="volet" role="tabpanel" id="volet-{id}" aria-labelledby="onglet-{id}-{volet.cle}" tabindex="0">
    {#key `${id}-${volet.cle}`}
      <div class="contenu" class:choix={volet.cle === "choix"}>
        {#each volet.blocs as b, k (k)}
          {#if volet.blocs.length > 1 || (volet.cle !== "aussi" && volet.cle !== "choix" && b.titre !== volet.libelle)}<h3>{b.titre}</h3>{/if}
          {#each groupes(b.elements) as g, j (j)}
            {#if g.liste}
              <ul>{#each g.items as it, n (n)}<li>{@render riche(it)}</li>{/each}</ul>
            {:else}
              <p>{@render riche(g.t)}</p>
            {/if}
          {/each}
        {/each}
      </div>
    {/key}
    {#if actif < volets.length - 1}
      <button class="suite discret" onclick={() => { actif += 1; boutons[actif]?.focus(); }}>Suite : {volets[actif + 1]!.libelle.toLowerCase()} <Icone nom="fleche" taille={18} /></button>
    {/if}
  </div>

  <details class="sources">
    <summary>Sources ({texte.sources.length})</summary>
    <ol>
      {#each texte.sources as s, i (i)}
        <li><a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.titre}</a> <span class="domaine">{domaine(s.url)}</span></li>
      {/each}
    </ol>
    <p class="verifie">Texte rédigé par {redaction.auteur}, vérifié le {dateLongue(redaction.date)}.</p>
  </details>
  {:else if echec}
    <p class="chargement" role="alert">Le texte n'a pas pu être chargé. <button onclick={() => (essai += 1)}>Réessayer</button></p>
  {:else}
    <p class="chargement discret" role="status">Chargement…</p>
  {/if}
  </div>
  {/if}
</section>

<style>
  .plus-loin { margin: 6px 0 14px; background: var(--carte); border-radius: 14px; overflow: hidden; }
  /* Le bouton : une bande jaune bien visible, qui reste l'en-tête de l'encart une fois déplié. */
  .titre { margin: 0; }
  .declencheur { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 58px; padding: 8px 16px 8px 12px; border: 0; border-radius: 14px; background: var(--jaune); color: var(--marque); font-family: var(--texte); text-align: left; }
  .ouvert .declencheur { border-radius: 14px 14px 0 0; }
  .declencheur:active:not(:disabled) { transform: none; }
  @media (hover: hover) and (pointer: fine) { .declencheur:hover:not(:disabled) { background: #ffd935; } }
  .declencheur:focus-visible { outline-offset: -3px; }
  .pastille { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--marque); color: var(--jaune); flex: none; }
  .pastille svg { width: 23px; height: 23px; }
  .libelles { display: grid; flex: 1; }
  .principal-texte { font-size: 18px; font-weight: 850; line-height: 1.2; }
  .sous-texte { font-size: 14.5px; font-weight: 600; line-height: 1.3; }
  .chevron { width: 24px; height: 24px; flex: none; transition: transform 0.25s var(--sortie); }
  .ouvert .chevron { transform: rotate(180deg); }
  .corps { animation: deplier 0.25s var(--sortie); }
  @keyframes deplier { from { opacity: 0; transform: translateY(-6px); } }

  /* Onglets : une rangée sur grand écran, deux colonnes sur téléphone (tout reste visible). */
  .onglets { display: flex; flex-wrap: wrap; gap: 6px; padding: 14px 14px 0; }
  [role="tab"] { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 6px 14px 6px 8px; text-align: left; border-radius: 10px; border: 0; background: var(--creux); color: var(--encre); font-size: 15.5px; font-weight: 700; line-height: 1.15; }
  [role="tab"][aria-selected="true"] { background: var(--marque); color: #fff; box-shadow: inset 0 0 0 2px var(--marque); }
  .num { display: grid; place-items: center; width: 24px; height: 24px; flex: none; border-radius: 50%; background: var(--carte); color: var(--encre); font-size: 13.5px; font-weight: 800; }
  [role="tab"][aria-selected="true"] .num { background: var(--jaune); color: var(--marque); }
  @media (max-width: 560px) { .onglets { display: grid; grid-template-columns: 1fr 1fr; } }

  .volet { padding: 4px 18px 10px; }
  .volet:focus-visible { outline: 3px solid var(--bleu); outline-offset: -3px; border-radius: 10px; }
  .contenu { animation: entree 0.22s var(--sortie); }
  @keyframes entree { from { opacity: 0; transform: translateY(4px); } }
  h3 { margin: 18px 0 4px; font-size: 18px; line-height: 1.25; }
  p, li { font-size: 17px; line-height: 1.55; font-weight: 450; }
  p { margin: 10px 0; }
  ul { margin: 10px 0; padding-left: 20px; display: grid; gap: 10px; }
  ul li::marker { color: var(--discret); }
  li :global(strong), p :global(strong) { font-weight: 750; }
  /* « Ce qui reste un choix » : mis en valeur comme une conclusion ouverte. */
  .choix p { padding: 14px 16px; background: var(--creux); border-radius: 12px; }
  .suite { display: flex; align-items: center; gap: 8px; margin: 4px -8px 0 auto; min-height: 44px; padding: 6px 8px; font-size: 16px; }

  .sources { margin: 0 18px 12px; color: var(--discret); }
  .sources summary { font-weight: 700; font-size: 16px; min-height: 44px; display: flex; align-items: center; }
  .sources ol { margin: 4px 0 8px; padding-left: 22px; display: grid; gap: 6px; }
  .sources li { font-size: 15.5px; line-height: 1.4; }
  .verifie { margin: 0 0 6px; font-size: 15px; }
  .domaine { font-size: 14.5px; }
  @media (prefers-reduced-motion: reduce) { .contenu, .corps { animation: none; } }
  .chargement { min-height: 220px; margin: 0; padding: 16px; }
</style>
