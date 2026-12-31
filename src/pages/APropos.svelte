<script lang="ts">
  import { candidats, dateCourte, enSilence, selection } from "../lib/candidats";
  import photos from "../../data/photos.json";

  interface Credit { licence: string; auteur: string; date: string; page: string }
  const PHOTOS = photos as Record<string, Credit>;
  import Bus from "../lib/Bus.svelte";
  import Icone from "../lib/Icone.svelte";
  import Photo from "../lib/Photo.svelte";
  import Entete from "./Entete.svelte";
</script>

<Entete titre="À propos" bus="bien">
  <p>L'idée vient d'une <a href="https://www.tiktok.com/@4deux_93/video/7688815863260024097" target="_blank" rel="noopener noreferrer">vidéo de @4deux_93</a> : les partis sont des bus, tes idées sont ta maison. Aucun bus ne te dépose pile devant chez toi, mais certains te rapprochent plus que d'autres.</p>
</Entete>

<p class="girouette">Si tu attends le bus parfait, tu attends toute ta vie.</p>
<p class="apres">Ce site reprend la métaphore, pas les opinions de l'auteur de la vidéo. Il ne soutient aucun candidat.</p>

<section class="pourquoi">
  <div>
    <h2>Pourquoi des bus beaux et des bus moches ?</h2>
    <p>C'est <strong>ton</strong> ressenti de départ qui habille les bus. Le site ne juge aucun candidat : il montre l'écart entre ce que tu penses d'un candidat et la distance entre ses positions et tes réponses.</p>
  </div>
  <p class="duo" aria-hidden="true"><svg viewBox="-34 -8 240 112"><Bus niveau="jamais" /></svg><Icone nom="fleche" taille={34} /><svg viewBox="-34 -8 240 112"><Bus niveau="adore" /></svg></p>
</section>

<section>
<h2>Merci</h2>
<ul class="merci">
  <li><a href="https://monvote2027.fr" target="_blank" rel="noopener noreferrer">MonVote2027</a>, pour son travail de recensement et de sourçage des positions.</li>
  <li><a href="https://www.tiktok.com/@4deux_93" target="_blank" rel="noopener noreferrer">@4deux_93</a>, pour la métaphore.</li>
  {#if !enSilence}<li><a href={selection.url} target="_blank" rel="noopener noreferrer">{selection.source}</a>, pour la moyenne des sondages qui détermine les candidats proposés d'office (au {dateCourte(selection.date)}).</li>{/if}
  <li>Les chercheuses et chercheurs, les services de statistique publique et les institutions dont les travaux sont cités sous chaque explication « De quoi parle-t-on ? ».</li>
</ul>
</section>

<section>
<h2>Crédits photos</h2>
<p>Portraits issus de Wikimedia Commons, choisis selon les mêmes critères pour tous : licence libre, portrait de face, au repos, le plus récent possible. Recadrage rond identique pour tous.</p>
<ul class="credits">
  {#each candidats.filter(c => PHOTOS[c.id]) as c (c.id)}
    {@const p = PHOTOS[c.id]!}
    {@const annee = p.date?.match(/\d{4}/)?.[0]}
    <li><Photo id={c.id} taille={60} /><span class="credit"><strong>{c.nom}</strong><a href={p.page} target="_blank" rel="noopener noreferrer">{p.auteur || "auteur inconnu"}</a><span class="licence">{p.licence}{annee ? `, ${annee}` : ""}</span></span></li>
  {/each}
</ul>
{#if candidats.some(c => !PHOTOS[c.id])}
  <p class="petit">Pas encore de portrait sous licence libre pour : {candidats.filter(c => !PHOTOS[c.id]).map(c => c.nom).join(", ")}. Les initiales le remplacent, avec le même cadre que les autres. Ce n'est pas un choix éditorial : le portrait sera ajouté dès qu'il en existe un.</p>
{/if}
</section>

<section class="signaler">
<h2>Une position te semble fausse ?</h2>
<p>Signale-la à <a href="https://monvote2027.fr/contact" target="_blank" rel="noopener noreferrer">MonVote2027</a>, qui la vérifiera. La correction arrivera ici à l'import suivant.</p>
</section>

<style>
  section { margin-top: 56px; }
  h2 { margin-top: 0; }
  .girouette { font-size: clamp(24px, 5.4vw, 44px); padding: clamp(20px, 4vw, 36px); line-height: 1.15; text-wrap: balance; }
  .apres { max-width: 40em; }
  .duo { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 0; }
  .duo svg:not([width]) { width: 42%; max-width: 230px; height: auto; }
  .merci { list-style: none; margin: 0; padding: 0; }
  .merci :global(li) { padding: 14px 0; border-top: 2px solid var(--trait); }
  .credits { list-style: none; margin: 22px 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 20px 24px; }
  .credits li { display: flex; gap: 14px; align-items: center; min-width: 0; }
  .credit { display: grid; min-width: 0; line-height: 1.3; font-size: 16px; overflow-wrap: anywhere; }
  .credit strong { font-size: 18px; }
  .credit a { min-height: 24px; }
  .licence { color: var(--discret); }
  .signaler { background: var(--creux); border-radius: 18px; padding: 26px; }
  .signaler p { margin: 0; }
  @media (min-width: 800px) { .pourquoi { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center; } }
</style>
