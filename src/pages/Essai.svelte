<script lang="ts">
  import { pas, type Valeur } from "../lib/calcul";
  import Bus from "../lib/Bus.svelte";
  import Icone from "../lib/Icone.svelte";

  /** « Essaie » : une réponse, une position, et le bus fait le pas que donne la vraie règle du site (lib/calcul.ts). */
  const TOI: Record<Valeur, string> = { 2: "Tout à fait d'accord", 1: "Plutôt d'accord", 0: "Neutre", [-1]: "Plutôt pas d'accord", [-2]: "Pas du tout d'accord" };
  const LUI: Record<Valeur, string> = { 2: "Tout à fait pour", 1: "Plutôt pour", 0: "Neutre ou nuancé", [-1]: "Plutôt contre", [-2]: "Tout à fait contre" };
  const REGLES: { pas: Valeur; quand: string; effet: string }[] = [
    { pas: 2, quand: "Même camp, même intensité", effet: "il avance de 2 pas" },
    { pas: 1, quand: "Même camp, intensité différente", effet: "il avance de 1 pas" },
    { pas: 0, quand: "Ta réponse ou sa position est neutre", effet: "il ne bouge pas" },
    { pas: -1, quand: "Camps opposés", effet: "il recule de 1 pas" },
    { pas: -2, quand: "« Tout à fait » face à « pas du tout »", effet: "il recule de 2 pas" },
  ];
  let toi = $state<Valeur>(2);
  let lui = $state<Valeur>(1);
  const k = $derived(pas(toi, lui));
  const signe = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
</script>

<div class="essai">
  <div class="route" aria-hidden="true">
    <span class="bus" style:left="{50 + k * 14}%"><svg viewBox="-34 -8 240 112"><Bus niveau="inconnu" /></svg></span>
    <span class="chaussee"></span>
    <span class="reperes"><span>terminus</span><span>gare</span><span>chez toi <Icone nom="maison" taille={18} /></span></span>
  </div>

  <div class="curseurs">
    <label>
      <span class="quoi">Ta réponse</span> <strong>{TOI[toi]}</strong>
      <input type="range" min="-2" max="2" step="1" bind:value={toi} aria-valuetext={TOI[toi]} />
    </label>
    <label>
      <span class="quoi">La position du candidat</span> <strong>{LUI[lui]}</strong>
      <input type="range" min="-2" max="2" step="1" bind:value={lui} aria-valuetext={LUI[lui]} />
    </label>
  </div>

  <ul class="regles">
    {#each REGLES as r (r.pas)}
      <li class:actif={r.pas === k}>
        <span class="pas" class:plus={r.pas > 0} class:moins={r.pas < 0}>{signe(r.pas)}</span>
        <span>{r.quand} : <strong>{r.effet}</strong></span>
      </li>
    {/each}
  </ul>
  <p class="visually-hidden" aria-live="polite">Le bus : {REGLES.find(r => r.pas === k)!.effet}.</p>
</div>

<style>
  .essai { background: var(--carte); border-radius: 18px; padding: 18px; box-shadow: var(--ombre); margin: 18px 0; }
  .route { position: relative; padding-top: 74px; }
  .bus { position: absolute; top: 8px; width: 128px; margin-left: -64px; transition: left 0.5s var(--traverse); }
  .bus svg { display: block; width: 100%; height: auto; }
  .chaussee { display: block; height: 22px; border-radius: 6px; background: linear-gradient(90deg, transparent 0 40%, var(--ligne-route) 40% 60%, transparent 60%) 0 50% / 34px 3px repeat-x, var(--bitume); }
  .reperes { position: relative; display: flex; justify-content: space-between; margin-top: 6px; font-size: 15px; font-weight: 700; color: var(--discret); }
  .reperes span:nth-child(2) { position: absolute; left: 50%; transform: translateX(-50%); }
  .curseurs { display: grid; gap: 14px 32px; margin: 22px 0 18px; }
  label { display: grid; gap: 0; }
  .quoi { font-size: 16px; color: var(--discret); }
  label strong { font-size: 20px; line-height: 1.3; }
  input { width: 100%; height: 44px; margin: 0; cursor: pointer; }
  .regles { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .regles li { display: grid; grid-template-columns: 46px 1fr; gap: 12px; align-items: center; padding: 7px 10px 7px 7px; border-radius: 12px; font-size: 17px; line-height: 1.35; transition: background-color 0.2s ease; }
  .regles li.actif { background: var(--creux); }
  .pas { display: grid; place-items: center; height: 34px; border-radius: 9px; font-weight: 850; background: var(--creux); }
  .actif .pas { box-shadow: 0 0 0 2px var(--encre); }
  .pas.plus { background: var(--jaune); color: var(--marque); }
  .pas.moins { background: var(--marque); color: #fff; }
  @media (min-width: 640px) { .essai { padding: 26px; } .curseurs { grid-template-columns: 1fr 1fr; } }
</style>
