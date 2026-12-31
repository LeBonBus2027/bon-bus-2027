<script lang="ts">
  import { untrack } from "svelte";
  import { tirerQuestions } from "../lib/tirage";
  import { MIN_REPONSES, type Reponse } from "../lib/calcul";
  import { grandTheme, questions } from "../lib/donnees";
  import Icone from "../lib/Icone.svelte";
  import Rue from "../lib/Rue.svelte";
  import PlusLoin, { type Explication } from "../lib/PlusLoin.svelte";

  let { reponses = $bindable(), ordre = $bindable(), format = $bindable(), debut = 0, onFini }: {
    reponses: Record<string, Reponse>;
    ordre: string[];
    format: 20 | 100 | null;
    /** Question où reprendre (après « Affine ton résultat », on reprend après les questions déjà posées). */
    debut?: number;
    onFini: () => void;
  } = $props();

  const CHOIX: { valeur: Reponse; libelle: string }[] = [
    { valeur: 2, libelle: "Tout à fait d'accord" },
    { valeur: 1, libelle: "Plutôt d'accord" },
    { valeur: 0, libelle: "Neutre" },
    { valeur: -1, libelle: "Plutôt pas d'accord" },
    { valeur: -2, libelle: "Pas du tout d'accord" },
  ];

  let index = $state(untrack(() => debut));
  let titre: HTMLHeadingElement | undefined = $state();
  const parId = new Map(questions.map(q => [q.id, q]));
  const courante = $derived(parId.get(ordre[index] ?? ""));
  const nbReponses = $derived(ordre.filter(id => (reponses[id] ?? null) !== null).length);
  const progression = $derived(ordre.length ? index / ordre.length : 0);

  // « De quoi parle-t-on ? » : 100 textes (≈ 100 ko compressés), chargés à part pour ne pas alourdir l'accueil.
  let explications: Record<string, Explication> | null = $state(null);
  // « De quoi parle-t-on ? » replié au départ ; si tu le déplies, il reste déplié aux questions suivantes.
  let explicationOuverte = $state(false);
  $effect(() => { if (format && !explications) import("../../data/explications.json").then(m => (explications = m.default as Record<string, Explication>)); });

  function lancer(f: 20 | 100) {
    format = f;
    // Nouveau tirage à chaque parcours : 20 questions au hasard (2 par grand thème) ou les 100, toujours dans un ordre différent.
    ordre = tirerQuestions(questions, f);
    index = 0;
  }

  function repondre(valeur: Reponse) {
    if (!courante) return;
    reponses[courante.id] = valeur;
    index += 1;
    titre?.focus();
  }

  function revoirPassees() {
    const i = ordre.findIndex(id => (reponses[id] ?? null) === null);
    index = i === -1 ? 0 : i;
  }
</script>

<div class="chantier" class:grand={!format || !courante}>
  <div class="scene"><Rue progression={!format ? 0 : courante ? progression : 1} anime proche={!!courante} bus={!courante && format ? "inconnu" : null} /></div>
  <div class="texte">
{#if !format}
  <h1 tabindex="-1">Maintenant, tes idées</h1>
  <p class="chapo">On va construire ta maison : chaque réponse en pose une brique. Ensuite, on verra quel bus s'arrête le plus près.</p>
  <div class="formats">
    <button onclick={() => lancer(20)}><strong>Version rapide</strong><span>20 questions tirées au hasard parmi 100 · 2 à 3 minutes</span></button>
    <button onclick={() => lancer(100)}><strong>Version complète</strong><span>100 questions · 10 minutes, plus précis</span></button>
  </div>
  <p class="discret petit">Les questions et les positions des candidats viennent de <a href="https://monvote2027.fr/donnees" target="_blank" rel="noopener noreferrer">MonVote2027</a>.</p>
{:else if courante}
  <div class="barre" aria-hidden="true"><div style:transform="scaleX({progression})"></div></div>
  <p class="compteur" aria-live="polite">Question {index + 1} sur {ordre.length} · <span class="discret">{grandTheme(courante)}</span></p>

  <h1 tabindex="-1" bind:this={titre} class="question">{courante.texte}</h1>
  {#if explications?.[courante.id]}
    <PlusLoin id={courante.id} texte={explications[courante.id]!} bind:ouvert={explicationOuverte} />
  {:else if !explications}
    <div class="attente" aria-hidden="true"></div>
  {/if}

  <div class="choix" role="group" aria-label="Ta réponse">
    {#each CHOIX as c (c.valeur)}
      <button class:actif={reponses[courante.id] === c.valeur} aria-pressed={reponses[courante.id] === c.valeur} onclick={() => repondre(c.valeur)}>{c.libelle}</button>
    {/each}
  </div>
  <p class="rangee navigation">
    {#if index > 0}<button class="discret" onclick={() => (index -= 1)}><Icone nom="retour" /> Précédente</button>{/if}
    <button class="discret passer" onclick={() => repondre(null)}>Passer</button>
  </p>
{:else}
  <h1 tabindex="-1">Ta maison est construite</h1>
  {#if nbReponses < MIN_REPONSES}
    <p class="chapo">Tu as répondu à {nbReponses} question{nbReponses > 1 ? "s" : ""}. Il en faut au moins {MIN_REPONSES} pour que les bus sachent où aller.</p>
    <p><button class="principal" onclick={revoirPassees}>Revoir les questions passées</button></p>
  {:else}
    <p class="chapo">{nbReponses} réponses sur {ordre.length}. Tous les bus attendent à la gare. On regarde lequel te rapproche le plus de chez toi&nbsp;?</p>
    <p class="rangee">
      <button class="principal" onclick={onFini}>Faire partir les bus</button>
      <button class="discret" onclick={() => (index = ordre.length - 1)}>Revenir aux questions</button>
    </p>
  {/if}
{/if}
  </div>
</div>

<style>
  /* Le chantier : ta maison grandit à chaque réponse, au-dessus des questions (téléphone) ou à côté (grand écran). */
  .scene { position: relative; overflow: hidden; margin: -20px -16px 0; height: clamp(112px, 19svh, 190px); }
  .grand .scene { height: clamp(220px, 40svh, 380px); }
  .chapo { font-size: 19px; line-height: 1.4; }
  .compteur { font-weight: 750; margin: 12px 0 0; font-size: 16.5px; line-height: 1.3; }
  .barre { height: 7px; margin: 0 -16px; background: var(--trait); overflow: hidden; }
  .barre div { height: 100%; background: var(--jaune); transform-origin: left; transition: transform 0.4s var(--sortie); }
  .grand h1 { margin-top: 22px; }

  .formats { display: grid; gap: 12px; margin: 18px 0; }
  .formats button { display: grid; gap: 2px; text-align: left; border-radius: 16px; padding: 16px 20px; border-color: transparent; box-shadow: var(--ombre); }
  .formats strong { font-family: var(--titre); font-size: 30px; font-weight: 850; line-height: 1; }
  .formats span { color: var(--discret); font-size: 16px; font-weight: 550; line-height: 1.35; }

  /* La question reste visible en haut de l'écran pendant qu'on lit « De quoi parle-t-on ? » et les réponses. */
  .question { font-family: var(--texte); font-size: clamp(22px, 5.6vw, 28px); font-weight: 800; line-height: 1.2; letter-spacing: 0; position: sticky; top: 0; z-index: 2; margin: 0 -16px; padding: 8px 16px 12px; background: var(--fond); }
  .attente { height: 60px; margin: 6px 0 14px; border-radius: 14px; background: var(--carte); }
  .choix { display: grid; gap: 8px; margin: 14px 0 8px; }
  .choix button { text-align: left; min-height: 54px; padding-inline: 20px; font-size: 18.5px; border-color: transparent; box-shadow: 0 1px 2px rgb(11 31 58 / 0.12); }
  .choix button.actif { background: var(--encre); color: var(--fond); }
  .navigation { justify-content: space-between; }
  .navigation button { display: inline-flex; align-items: center; gap: 8px; }
  .passer { margin-left: auto; }

  @media (min-width: 860px) {
    .chantier { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: start; }
    .scene, .grand .scene { order: 2; margin: 0; height: min(74svh, 640px); border-radius: 22px; position: sticky; top: 20px; }
    .grand .texte { align-self: center; }
    .barre { margin: 0; border-radius: 4px; }
    .question { font-size: 32px; margin-inline: -8px; padding-inline: 8px; }
    .choix { margin-top: 18px; }
  }
</style>
