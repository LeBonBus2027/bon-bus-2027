<script lang="ts">
  import { dateCourte, dateLongue, enSilence, redaction, selection } from "../lib/candidats";
  /** Date de la dernière relecture de cette page (à changer à chaque modification). */
  const MAJ = "2026-12-31";
  import Entete from "./Entete.svelte";
</script>

<Entete titre="Mentions légales"><p>Qui édite ce site, qui l'héberge, et d'où vient ce qu'il contient.</p></Entete>

<div class="ticket">
<section>
<h2>Éditeur</h2>
<div>
<p>Site <strong>lebonbus2027.fr</strong>, édité à titre personnel et bénévole, sans but lucratif. Conformément à l'article 6, III, 2 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique, l'éditeur, personne physique non professionnelle, a choisi de préserver son anonymat ; son identité a été communiquée à l'hébergeur.</p>
</div>
</section>
<section>
<h2>Hébergeur</h2>
<div>
<p>Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, États-Unis. Téléphone : +1&nbsp;650&nbsp;319&nbsp;8930.</p>
</div>
</section>
<section>
<h2>Indépendance</h2>
<div>
<p>Ce site n'est financé par aucun parti, aucun candidat et aucune entreprise. Il ne contient aucune publicité. Il n'est affilié à aucune administration.</p>
</div>
</section>
<section>
<h2>Données et propriété intellectuelle</h2>
<div>
<p>Questions et positionnements des candidats : <a href="https://monvote2027.fr" target="_blank" rel="noopener noreferrer">MonVote2027</a>, d'après les données publiées sur <a href="https://monvote2027.fr/donnees" target="_blank" rel="noopener noreferrer">monvote2027.fr/donnees</a>. Les explications « De quoi parle-t-on ? » sont rédigées par {redaction.auteur} d'après les sources citées sous chacune, qui restent la propriété de leurs auteurs (textes et sources vérifiés le {dateLongue(redaction.date)}). Les illustrations et le code du site sont originaux.</p>
{#if !enSilence}<p>Candidats proposés d'office ({selection.seuil} % ou plus) : <a href={selection.url} target="_blank" rel="noopener noreferrer">{selection.source}</a>, au {dateCourte(selection.date)}.</p>{/if}
<p>Les portraits des candidats viennent de Wikimedia Commons, sous licences libres (CC0, CC BY, CC BY-SA ou domaine public). Ils sont recadrés, réduits et compressés, sans autre modification. Leurs auteurs sont crédités sur la page <a href="#a-propos">À propos</a>. Le site n'utilise aucun logo de parti.</p>
</div>
</section>
<section>
<h2>Données personnelles</h2>
<div>
<p>Le site ne collecte aucune donnée personnelle et ne dépose aucun cookie. Le détail est sur la page <a href="#confidentialite">Confidentialité</a>.</p>
</div>
</section>
</div>
<p class="petit discret">Mentions mises à jour le {dateLongue(MAJ)}.</p>

<style>
  /* Un grand ticket de transport : une rangée par mention, séparées par des perforations. */
  .ticket { background: var(--carte); border-radius: 18px; box-shadow: var(--ombre); overflow: hidden; }
  section { position: relative; display: grid; gap: 6px 32px; padding: 26px 26px 14px; }
  section + section { border-top: 3px dashed var(--trait); }
  section + section::before, section + section::after { content: ""; position: absolute; top: -13px; width: 24px; height: 24px; border-radius: 50%; background: var(--fond); }
  section + section::before { left: -13px; }
  section + section::after { right: -13px; }
  h2 { margin: 0 0 6px; }
  .discret { margin-top: 20px; }
  @media (min-width: 800px) { section { grid-template-columns: 270px 1fr; padding: 34px 40px 22px; } }
</style>
