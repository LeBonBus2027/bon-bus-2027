<script lang="ts">
  import Icone from "../lib/Icone.svelte";
  import Entete from "./Entete.svelte";
</script>

<Entete titre="Confidentialité" bus="inconnu">
  <p><strong>Nous ne collectons rien.</strong> Ni tes réponses, ni ton classement, ni ton résultat. Tout est calculé dans ton navigateur et disparaît quand tu fermes la page.</p>
</Entete>

<section aria-labelledby="titre-circule">
<h2 id="titre-circule">Ce qui circule, ce qui reste</h2>
<div class="schema">
  <div class="cote toi">
    <h3><Icone nom="maison" taille={26} /> Chez toi, dans ton navigateur</h3>
    <ul><li>Tes réponses</li><li>Ton classement</li><li>Ton résultat</li><li>Ton ticket</li><li>Vos prénoms, à deux</li></ul>
    <p>Rien ne part, sauf ton ticket si tu choisis de le partager.</p>
  </div>
  <div class="entre" aria-hidden="true">
    <span class="passe"><Icone nom="retour" taille={30} /> les pages du site</span>
    <span class="bloque"><Icone nom="cadenas" taille={26} /> tes réponses</span>
  </div>
  <div class="cote">
    <h3>Chez notre hébergeur</h3>
    <ul><li>Les pages, les images et les textes du site</li><li>Ton adresse IP, pour te les envoyer</li></ul>
    <p>Comme pour n'importe quel site.</p>
  </div>
</div>
</section>

<section aria-labelledby="titre-concret">
<h2 id="titre-concret">Concrètement</h2>
<ul class="garanties">
  <li><h3>Aucun compte</h3><p>Rien à créer, aucune base de données. À deux, les prénoms que tu saisis restent dans la page et disparaissent avec elle.</p></li>
  <li><h3>Aucun cookie</h3><p>Ni publicitaire, ni de mesure d'audience. C'est pour ça qu'il n'y a pas de bandeau.</p></li>
  <li><h3>Aucun service tiers</h3><p>Pas de police d'écriture externe, pas de statistiques, aucun script de réseau social. Ton navigateur ne contacte que notre hébergeur.</p></li>
  <li><h3>Un partage choisi</h3><p>L'image est fabriquée dans ton navigateur, sans nom de candidat ni prénom par défaut. Les boutons sont de simples liens : le réseau n'est contacté que si tu cliques.</p></li>
  <li><h3>Un lien neutre</h3><p>Le lien partagé mène à la page d'accueil, jamais à ton résultat.</p></li>
  <li><h3>Un historique discret</h3><p>Pour que le bouton « retour » fonctionne, ton onglet retient le nom de l'écran affiché, jamais tes réponses.</p></li>
</ul>
</section>

<div class="deux">
<section><h2>Les journaux de l'hébergeur</h2>
<p>Comme tout site, notre hébergeur, Cloudflare, traite techniquement l'adresse IP des visiteurs pour acheminer les pages et protéger le service contre les attaques. Nous n'avons activé aucun journal ni aucune statistique de visite. Ces traitements ne contiennent aucune réponse ni aucun résultat.</p></section>
<section><h2>Les liens vers d'autres sites</h2>
<p>Les liens vers d'autres sites (MonVote2027, service-public.fr, les sources des données et des explications…) ouvrent ces sites dans un nouvel onglet. Ils ont leurs propres règles de confidentialité.</p></section>
</div>

<style>
  h2 { margin-top: 0; }
  section { margin-bottom: 52px; }
  .schema { display: grid; gap: 14px; }
  .cote { background: var(--carte); border-radius: 18px; padding: 22px; box-shadow: var(--ombre); }
  .toi { background: var(--marque); color: #fff; box-shadow: none; }
  .cote h3 { margin: 0 0 12px; font-size: 21px; line-height: 1.2; display: flex; align-items: center; gap: 10px; }
  .toi h3 { color: var(--jaune); }
  .cote ul { margin: 0 0 12px; padding: 0; list-style: none; display: grid; gap: 4px; font-size: 19px; }
  .cote p { margin: 0; font-weight: 800; }
  .entre { display: flex; justify-content: space-around; gap: 16px; font-size: 16px; font-weight: 700; line-height: 1.25; text-align: center; }
  .entre span { display: grid; justify-items: center; gap: 4px; max-width: 9em; }
  .bloque { text-decoration: line-through; text-decoration-thickness: 2px; color: var(--discret); }
  .garanties { list-style: none; margin: 0; padding: 0; display: grid; gap: 26px 40px; }
  .garanties h3 { margin: 0 0 4px; font-family: var(--titre); font-size: 28px; font-weight: 850; line-height: 1.05; }
  .garanties p { margin: 0; }
  @media (max-width: 799px) { .passe :global(svg) { transform: rotate(90deg); } }
  @media (min-width: 640px) { .garanties { grid-template-columns: 1fr 1fr; } }
  @media (min-width: 800px) {
    .schema { grid-template-columns: 1fr 150px 1fr; align-items: stretch; }
    .entre { flex-direction: column; justify-content: center; align-items: center; gap: 28px; }
    .garanties { grid-template-columns: repeat(3, 1fr); }
    .deux { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
  }
</style>
