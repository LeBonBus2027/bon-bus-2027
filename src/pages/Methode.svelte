<script lang="ts">
  import { COUVERTURE_MIN, MIN_REPONSES, R0 } from "../lib/calcul";
  import { candidats, dateCourte, dateLongue, enSilence, meta, questions, redaction, retenusParDefaut, selection } from "../lib/donnees";
  import Bus from "../lib/Bus.svelte";
  import { NIVEAUX } from "../lib/niveaux";
  import Entete from "./Entete.svelte";
  import Essai from "./Essai.svelte";
</script>

<Entete titre="Comment ça marche" bus="adore">
  <p>Tes réponses sont comparées aux positions publiques des candidats. Plus vous êtes d'accord, plus leur bus s'arrête près de chez toi.</p>
  <p class="discret petit">Le site ne donne aucune consigne de vote.</p>
</Entete>

<div class="ligne">
<section class="arret">
<h2>Comment les bus avancent</h2>
<p>Tous les bus partent de la gare, à {R0} arrêts de chez toi. À chaque question, chaque bus avance vers toi, recule ou reste sur place. Fais glisser les curseurs pour essayer.</p>
<Essai />
<p>Les questions passées ne comptent pas. Il faut au moins {MIN_REPONSES} réponses pour faire partir les bus.</p>
<details>
<summary>Le calcul exact</summary>
<p>À la fin, la distance vaut {R0} × (1 − somme des pas ÷ 2n), où n est le nombre de questions répondues. Un bus d'accord avec toi sur tout, à la même intensité, arrive devant ta porte ; un bus opposé sur tout, à pleine intensité, finit au terminus, à {2 * R0} arrêts de chez toi.</p>
<p>Si la position d'un candidat est inconnue sur plus de {Math.round((1 - COUVERTURE_MIN) * 100)} % des questions auxquelles tu as répondu, son résultat porte la mention « position incomplète ».</p>
</details>
</section>

<section class="arret">
<h2>La peinture grattée</h2>
<p>Au départ, c'est ton ressenti qui peint les bus. À l'arrivée, on gratte : chaque bus prend l'apparence de son rang parmi les tiens.</p>
<ol class="peintures">
  {#each NIVEAUX.filter(n => n.cle !== "inconnu") as n, i (n.cle)}
    <li><svg viewBox="-34 -8 240 112" aria-hidden="true"><Bus niveau={n.cle} /></svg><strong>{n.bus}</strong>{#if i === 0}<span>le plus proche de chez toi</span>{:else if i === 4}<span>le plus éloigné</span>{/if}</li>
  {/each}
</ol>
<p>Ces effets ne disent rien des candidats : ils comparent seulement ton ressenti de départ à tes réponses.</p>
<details>
<summary>Les ex-aequo et les effets</summary>
<p>Deux bus au même nombre d'arrêts ont la même peinture : tous de luxe s'ils sont en tête, tous épaves s'ils sont en queue, sinon celle du milieu de leur groupe. Si tous tes bus sont au même arrêt, rien ne les distingue : ils deviennent tous des bus corrects.</p>
<p>Tu grattes d'abord ton favori, s'il s'est arrêté plus loin, puis le bus qui s'arrête le plus près. La fête n'a lieu que s'il te rapproche vraiment de chez toi.</p>
<p>L'animation dépend seulement de l'écart entre ton ressenti et la peinture d'arrivée, avec les mêmes seuils pour tous. Un bus qui perd trois niveaux ou plus se couvre de boue et tombe en panne ; un ou deux, il cale dans la poussière. Un bus qui en gagne fait un bond, et un bus que tu adorais et qui arrive premier brille.</p>
</details>
</section>

<section class="arret">
<h2>Tes favoris</h2>
<p>Tes favoris sont les bus de ton plus beau bac, si c'est « J'adore » (tes coups de cœur) ou « Plutôt bien » (tes bus préférés), et si tu n'as pas rangé tous tes bus au même endroit. Quand un favori s'arrête plus loin que le bus qui te rapproche le plus, le plus éloigné est repris dans le verdict, la morale et le ticket. Ce choix dépend seulement de ton classement de départ et de tes réponses, jamais du candidat.</p>
</section>

<section class="arret">
<h2>Ce qui compte pour toi</h2>
<p>À l'arrivée, tu peux choisir jusqu'à 3 grands thèmes qui comptent double, pour tous les candidats de la même façon.</p>
<details>
<summary>Comment c'est calculé</summary>
<p>Les questions de ces thèmes donnent à chaque bus une poussée en plus : s'il est globalement d'accord avec toi sur ces thèmes, il avance ; s'il ne l'est pas, il recule. Jamais l'inverse, même si tu es un peu moins d'accord avec lui sur ces thèmes qu'ailleurs. Et un bus n'en dépasse un autre que s'il fait mieux que lui sur les thèmes choisis. Sans thème choisi, on retrouve exactement la règle de base.</p>
<p>MonVote2027 propose un réglage du même esprit sur sa page de résultats.</p>
</details>
</section>

<section class="arret">
<h2>Ce qui ne compte pas</h2>
<ul class="regles">
  <li><strong>Ton classement de départ</strong> ne change que l'apparence des bus. Il n'a aucun effet sur leur trajet.</li>
  <li><strong>Les rues empruntées</strong> par chaque bus sont tirées au hasard une fois pour toutes. Elles ne disent rien des candidats : seul compte le nombre d'arrêts.</li>
  <li><strong>L'ordre d'affichage</strong> des candidats et des questions est tiré au hasard à chaque visite. Les ex-aequo sont départagés au hasard, à deux aussi. En version rapide, les 20 questions sont elles-mêmes tirées au hasard parmi les 100 à chaque parcours, 2 dans chacun des 10 grands thèmes pour qu'aucun sujet ne soit oublié.</li>
</ul>
</section>

<section class="arret">
<h2>Quels candidats au départ</h2>
{#if enSilence}
<p>La loi interdit de publier ou de commenter des sondages la veille et le jour du vote. Pendant cette période, on te propose donc tous les candidats, sans présélection.</p>
{:else}
<p>Pour que le classement reste rapide, on te propose d'office les candidats à <strong>{selection.seuil} % ou plus</strong> dans la moyenne des sondages du premier tour ({retenusParDefaut.length} candidats). Source : <a href={selection.url} target="_blank" rel="noopener noreferrer">{selection.source}</a>, au {dateCourte(selection.date)}. Ce seuil est le même que celui du remboursement des frais de campagne. La veille et le jour de chaque tour, comme la loi l'impose, le site ne mentionne plus aucun sondage et propose tous les candidats.</p>
{/if}
<p>Tous les autres candidats référencés restent disponibles : tu peux les ajouter à ta gare en un geste. Le calcul est fait pour tous les candidats ; si le bus d'un candidat que tu n'as pas ajouté s'arrête plus près de chez toi que les tiens, on te le signale.</p>
</section>

<section class="arret">
<h2>D'où viennent les données</h2>
<p>Les {questions.length} questions et les positions des {candidats.length} candidats viennent de <a href="https://monvote2027.fr/donnees" target="_blank" rel="noopener noreferrer">MonVote2027</a>, un outil citoyen indépendant qui source chaque position (programmes, déclarations, votes). Nous n'en modifions aucune. Une erreur sur une position ? Signale-la directement à MonVote2027 : la correction arrivera ici à l'import suivant.</p>
<p>Les explications « De quoi parle-t-on ? » sous chaque question sont rédigées par LeBonBus2027, d'après les sources citées sous chacune. Textes et sources vérifiés le {dateLongue(redaction.date)}.</p>
<p>Les portraits des candidats viennent de Wikimedia Commons, sous licence libre, choisis selon les mêmes critères pour tous. Leurs auteurs sont crédités sur la page <a href="#a-propos">À propos</a>.</p>
<p class="petit discret">Version des données : explications vérifiées le {dateCourte(redaction.date)}, positions importées de MonVote2027 le {dateCourte(meta.date_import)}, empreinte <code>{meta.empreinte.slice(0, 16)}…</code></p>
</section>

<section class="arret">
<h2>Les explications sous chaque question</h2>
<p>Sous chaque question, un bouton « De quoi parle-t-on ? » déplie une explication en quatre volets : le contexte, ce que disent les preuves, ce qu'il faut savoir aussi, et ce qui reste un choix de valeurs. C'est le même texte pour tout le monde, quelle que soit ta réponse, et il ne cite aucun candidat ni aucun parti.</p>
<ul class="regles">
  <li><strong>Les preuves les plus solides comptent le plus :</strong> d'abord les revues de la recherche, puis les études évaluées, puis la statistique publique (INSEE, DARES, Cour des comptes…). Les rapports d'institutions, d'ONG ou de groupes de réflexion sont présentés comme tels. Un avis ou une déclaration ne pèse jamais autant qu'une étude.</li>
  <li><strong>La même règle pour tous les arguments,</strong> que la preuve arrange ou non un programme.</li>
  <li><strong>Les données les plus récentes d'abord.</strong></li>
  <li><strong>Les faits d'un côté, les choix de valeurs de l'autre.</strong> Les textes ne disent jamais quoi voter.</li>
</ul>
<p>Chaque explication liste ses sources. Ces textes résument des travaux publiés : ils peuvent contenir des erreurs ou vieillir.</p>
</section>

<section class="arret">
<h2>La différence avec MonVote2027</h2>
<p>MonVote2027 calcule un pourcentage avec une formule linéaire. Nous utilisons leur tableau de concordance qualitative, qui distingue mieux « plutôt pour » de « plutôt contre ». Le classement peut donc légèrement différer. Pour ne pas afficher deux chiffres contradictoires, nous affichons des arrêts plutôt que leur pourcentage.</p>
</section>

<section class="arret">
<h2>Les limites</h2>
<p>C'est un outil indicatif. Il ne tient compte ni de la crédibilité des candidats, ni de leur bilan. Sauf si tu choisis des thèmes qui comptent double, toutes les questions ont le même poids. La campagne n'est pas terminée : les programmes peuvent encore évoluer. Le vote final t'appartient.</p>
</section>
</div>

<style>
  /* La page est une ligne de bus : un trait continu, un arrêt par chapitre. */
  .ligne { max-width: 800px; margin-inline: auto; }
  .arret { position: relative; padding: 0 0 44px 40px; }
  .arret::before { content: ""; position: absolute; left: 9px; top: 14px; bottom: -14px; width: 6px; background: var(--jaune); }
  .arret::after { content: ""; position: absolute; left: 0; top: 4px; width: 24px; height: 24px; border-radius: 50%; background: var(--carte); border: 6px solid var(--encre); }
  .arret:last-child { padding-bottom: 8px; }
  .arret:last-child::before { display: none; }
  .arret:last-child::after { border-radius: 7px; background: var(--jaune); }
  h2 { margin: 0 0 12px; font-size: clamp(30px, 7vw, 42px); }
  details { background: var(--creux); border-radius: 12px; margin: 14px 0 0; padding: 0 16px; }
  details[open] { padding-bottom: 4px; }   /* retient la marge du dernier paragraphe, qui sinon sort du cadre */
  summary { min-height: 48px; display: flex; align-items: center; gap: 10px; font-weight: 750; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary::before { content: ""; width: 8px; height: 8px; border: solid currentColor; border-width: 0 2.5px 2.5px 0; transform: rotate(-45deg); transition: transform 0.2s var(--sortie); }
  details[open] summary::before { transform: translateY(-2px) rotate(45deg); }
  .peintures { list-style: none; margin: 18px 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 16px 12px; }
  .peintures li { display: grid; align-content: start; justify-items: center; text-align: center; line-height: 1.25; }
  .peintures svg { width: 100%; max-width: 150px; height: auto; }
  .peintures span { font-size: 16px; color: var(--discret); }
  @media (max-width: 560px) {
    .peintures { grid-template-columns: 1fr; gap: 8px; }
    .peintures li { grid-template-columns: 112px 1fr; column-gap: 14px; justify-items: start; text-align: left; }
    .peintures svg { grid-row: span 2; }
    .peintures strong { align-self: end; }
    .peintures strong:last-child { grid-row: span 2; align-self: center; }
  }
  .regles { list-style: none; padding: 0; margin: 14px 0; display: grid; gap: 14px; }
  @media (min-width: 640px) { .arret { padding-left: 60px; padding-bottom: 60px; } }
</style>
