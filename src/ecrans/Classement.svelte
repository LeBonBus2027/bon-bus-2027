<script lang="ts">
  import { untrack } from "svelte";
  import Bus from "../lib/Bus.svelte";
  import Icone from "../lib/Icone.svelte";
  import Photo, { urlPhoto } from "../lib/Photo.svelte";
  import { candidats, enSilence, selection, type Candidat } from "../lib/candidats";
  import { NIVEAUX, BAC, type Niveau } from "../lib/niveaux";

  let { ordre = $bindable(), bacs = $bindable(), onFini }: {
    /** Candidats retenus (sondages ≥ seuil), puis ceux ajoutés à la main. */
    ordre: Candidat[];
    bacs: Record<string, Niveau>;
    onFini: () => void;
  } = $props();

  // Retour en arrière : on reprend au premier candidat pas encore rangé, ou au récapitulatif si tout l'est.
  const aRanger = () => { const i = ordre.findIndex(c => !(c.id in bacs)); return i === -1 ? ordre.length : i; };
  let index = $state(untrack(aRanger));
  const courant = $derived(ordre[index]);
  // Comparaison par identifiant : les objets de `ordre` sont des proxys réactifs, pas les objets d'origine.
  const presents = $derived(new Set(ordre.map(c => c.id)));
  const autres = $derived(candidats.filter(c => !presents.has(c.id)).sort((a, b) => a.nom.localeCompare(b.nom, "fr")));
  let titre: HTMLHeadingElement | undefined = $state();
  /** D'où arrive le candidat : de la droite en avançant, de la gauche en revenant (rien au premier affichage : l'écran entier arrive déjà). */
  let sens = $state<"" | "avance" | "recule">("");
  function revenir(vers: number) { sens = "recule"; index = vers; }

  // Le portrait suivant est prêt avant qu'on y arrive.
  $effect(() => { const url = urlPhoto(ordre[index + 1]?.id ?? ""); if (url) new Image().src = url; });

  function choisir(niveau: Niveau, ev: MouseEvent) {
    // Second appui d'un double appui : il rangerait le candidat suivant sans qu'on l'ait vu.
    if (!courant || ev.detail > 1) return;
    bacs[courant.id] = niveau;
    sens = "avance";
    // Après une modification depuis le récapitulatif, on y retourne directement.
    const suivant = ordre.findIndex((c, i) => i > index && !(c.id in bacs));
    index = suivant === -1 ? ordre.length : suivant;
    titre?.focus();
  }

  // « Ajouter des candidats » : on coche ceux qu'on veut, puis on les ajoute d'un coup ; ils passent ensuite un par un dans les bacs.
  let coches = $state<string[]>([]);
  function ajouter() {
    const nouveaux = autres.filter(c => coches.includes(c.id));
    if (!nouveaux.length) return;
    sens = "avance";
    index = ordre.length;
    ordre.push(...nouveaux);
    coches = [];
    titre?.focus();
  }
</script>

{#if courant}
  <div class="tri">
    <div class="face">
      <p class="compteur" aria-live="polite">Candidat {index + 1} sur {ordre.length}</p>
      <div class="arrets" aria-hidden="true">{#each ordre as c, i (c.id)}<span class:fait={i < index} class:ici={i === index}></span>{/each}</div>
      {#key courant.id}
      <div class="identite {sens}">
        <Photo id={courant.id} taille={208} />
        <div>
          <h1 tabindex="-1" bind:this={titre}>{courant.nom}</h1>
          <p class="discret">{courant.parti}</p>
        </div>
      </div>
      {/key}
    </div>

    <div class="choix">
      <p class="consigne">Spontanément, sans réfléchir, ça te fait quel effet&nbsp;?</p>
      <div class="bacs" role="group" aria-label="Ton ressenti sur {courant.nom}">
        {#each NIVEAUX as n (n.cle)}
          <button class:actif={bacs[courant.id] === n.cle} aria-pressed={bacs[courant.id] === n.cle} onclick={ev => choisir(n.cle, ev)}>
            <svg viewBox="-20 -8 230 104" aria-hidden="true"><Bus niveau={n.cle} /></svg>
            <span>{n.bac}</span>
          </button>
        {/each}
      </div>
      {#if index > 0}
        <p><button class="discret precedent" onclick={() => revenir(index - 1)}><Icone nom="retour" /> Revenir au précédent</button></p>
      {/if}
      {#if index === 0 && Object.keys(bacs).length === 0}
        {#if enSilence}
          <p class="discret petit">On te propose les {ordre.length} candidats recensés par MonVote2027.</p>
        {:else}
          <p class="discret petit">On te propose les {ordre.length} candidats à {selection.seuil} % ou plus dans la moyenne des sondages. Tu pourras en ajouter d'autres juste après.</p>
        {/if}
      {/if}
    </div>
  </div>
{:else}
  <h1 tabindex="-1" bind:this={titre}>Ta gare routière</h1>
  <p class="consigne">Voilà tes bus, rangés selon ton ressenti. Touche un candidat pour le changer de bac.</p>
  <div class="quais">
  {#each NIVEAUX as n (n.cle)}
    {@const dedans = ordre.filter(c => bacs[c.id] === n.cle)}
    {#if dedans.length}
      <section class="quai" class:large={dedans.length > 2}>
      <h2>{n.bac}</h2>
      <p class="discret petit">{n.bus}</p>
      <ul class="gare">
        {#each dedans as c (c.id)}
          <li>
            <button onclick={() => revenir(ordre.indexOf(c))}>
              <Photo id={c.id} taille={52} />
              <span>{c.nom}</span><span class="visually-hidden">, bac « {BAC[n.cle]} » : modifier</span>
              <svg viewBox="-20 -8 230 104" aria-hidden="true"><Bus niveau={n.cle} /></svg>
            </button>
          </li>
        {/each}
      </ul>
      </section>
    {/if}
  {/each}
  </div>

  {#if autres.length}
    <details class="boite ajout">
      <summary>Ajouter des candidats ({autres.length}&nbsp;autre{autres.length > 1 ? "s" : ""})</summary>
      <p class="discret petit">{#if !enSilence}Ces candidats sont sous {selection.seuil} % dans la moyenne des sondages, ou n'y figurent pas.{" "}{/if}Coche ceux que tu veux voir partir de la gare, puis ajoute-les.</p>
      <ul>
        {#each autres as c (c.id)}
          <li>
            <label class:coche={coches.includes(c.id)}>
              <input type="checkbox" value={c.id} bind:group={coches} />
              <Photo id={c.id} taille={44} /> <span class="nom">{c.nom}<span class="parti">{c.parti}</span></span>
            </label>
          </li>
        {/each}
      </ul>
      <p class="ajouter">
        <button class="principal" onclick={ajouter} disabled={!coches.length}>
          {coches.length ? `Ajouter ${coches.length === 1 ? "ce candidat" : `ces ${coches.length} candidats`}` : "Coche au moins un candidat"}
        </button>
        {#if coches.length}<button class="discret" onclick={() => (coches = [])}>Tout décocher</button>{/if}
      </p>
    </details>
  {/if}

  <p class="suite"><button class="principal" onclick={onFini}>Les bus sont prêts, place aux questions</button></p>
{/if}

<style>
  .compteur { font-weight: 750; margin: 0 0 8px; }
  /* La ligne de bus des candidats : un arrêt par personne, celui en cours en jaune. */
  .arrets { display: flex; align-items: center; margin-bottom: 18px; }
  .arrets span { position: relative; flex: 1; height: 16px; }
  .arrets span:last-child { flex: none; width: 16px; }
  .arrets span::before { content: ""; position: absolute; left: 8px; right: -8px; top: 6px; height: 4px; background: var(--trait); }
  .arrets span:last-child::before { display: none; }
  .arrets span::after { content: ""; position: absolute; left: 0; top: 0; width: 16px; height: 16px; border-radius: 50%; background: var(--fond); border: 4px solid var(--trait); transition: transform 0.25s var(--sortie), background-color 0.25s ease; }
  .arrets .fait::before { background: var(--encre); }
  .arrets .fait::after { background: var(--encre); border-color: var(--encre); }
  .arrets .ici::after { background: var(--jaune); border-color: var(--encre); transform: scale(1.3); }

  .identite { display: flex; align-items: center; gap: 18px; margin-bottom: 14px; }
  .identite.avance { animation: avance 0.38s var(--sortie); }
  .identite.recule { animation: recule 0.38s var(--sortie); }
  .identite :global(.photo) { max-width: 27vw; max-height: 27vw; }
  .identite h1 { margin: 0 0 6px; font-size: clamp(40px, 11vw, 64px); line-height: 0.9; }
  .identite p { margin: 0; line-height: 1.3; }
  .consigne { font-size: 19px; font-weight: 600; line-height: 1.35; }
  /* Chaque bac : son bus, garé sur la chaussée. */
  .bacs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0; }
  .bacs button {
    display: grid; justify-items: center; gap: 0; padding: 0; overflow: hidden; border-radius: 16px; border: 2px solid transparent;
    background: var(--panneau); color: var(--panneau-encre); font-size: 17px; font-weight: 800; line-height: 1.2; box-shadow: var(--ombre);
  }
  .bacs svg { width: 100%; padding: 8px 14px 4px; height: auto; background: linear-gradient(var(--creux) 86%, var(--bitume) 86%); transition: transform 0.25s var(--sortie); }
  .bacs span { padding: 9px 6px 10px; min-height: 40px; display: grid; place-items: center; }
  .bacs button.actif { background: var(--jaune); color: var(--marque); border-color: var(--contour); }
  @media (hover: hover) and (pointer: fine) { .bacs button:hover, .gare button:hover { border-color: var(--contour); } }
  .precedent { display: inline-flex; align-items: center; gap: 8px; padding-left: 6px; }
  @media (min-width: 860px) {
    .tri { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); gap: 56px; align-items: center; min-height: 600px; }
    .identite { flex-direction: column; align-items: flex-start; }
    .bacs { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 18px 0; }
    .consigne { font-size: 22px; }
  }

  /* La gare : un quai par bac. */
  .quais { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr)); gap: 14px; margin: 18px 0; }
  .quai { background: var(--carte); border-radius: 18px; padding: 16px; box-shadow: var(--ombre); }
  .quai h2 { margin: 0; }
  .quai > p { margin: 0 0 12px; }
  @media (min-width: 720px) { .quai.large { grid-column: span 2; } }
  .gare { list-style: none; padding: 0; margin: 0; text-wrap: balance; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 8px; }
  .gare button { width: 100%; display: grid; grid-template-columns: auto minmax(0, 1fr) 92px; align-items: center; gap: 12px; padding: 8px 10px 8px 8px; border: 2px solid transparent; background: var(--creux); border-radius: 12px; text-align: left; line-height: 1.15; }
  .gare svg { width: 100%; height: auto; }
  /* Tout petit écran, ou affichage agrandi : le nom garde sa place. */
  @media (max-width: 350px) { .quai { padding: 12px; } .gare button { grid-template-columns: auto minmax(0, 1fr) 70px; gap: 8px; font-size: 16px; } }

  .ajout { margin-top: 14px; }
  .ajout summary { font-weight: 700; min-height: 32px; }
  .ajout ul { list-style: none; padding: 0; margin: 8px 0 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 8px; }
  .ajout label { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 6px 12px; border: 2px solid var(--trait); border-radius: 12px; cursor: pointer; }
  .ajout label.coche { border-color: var(--contour); background: var(--creux); }
  .ajout .nom { display: grid; font-weight: 700; line-height: 1.25; }
  .ajout .parti { color: var(--discret); font-size: 15px; font-weight: 500; }
  .ajout input { width: 24px; height: 24px; margin: 0; flex: none; }
  .ajouter { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; }
  .suite { margin-top: 24px; }
  @media (prefers-reduced-motion: reduce) { .identite.avance, .identite.recule { animation: none; } }
</style>
