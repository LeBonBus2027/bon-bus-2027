# Simulations de cohérence

Données MonVote2027, 100 questions, 22 candidats. Distance en arrêts : 0 = devant ta porte, 10 = la gare, 20 = le terminus opposé.

## 1. Un électeur qui pense exactement comme le candidat

- **Clone** : reprend toutes ses positions (100 questions). Il doit arriver premier, le plus près possible de la maison.
- **Rapide** : le même clone, sur 200 tirages de 20 questions.
- **Modéré** : mêmes camps, mais « plutôt » au lieu de « tout à fait ».
- **Distrait** : répond au hasard à un quart des questions (200 essais).
- **Anti** : prend le contre-pied de chaque position. Le bus doit partir vers le terminus opposé.

| Candidat | Positions (dont neutres) | Clone : arrêts, rang | Plus proche voisin | Rapide : 1er | Modéré : rang | Distrait : 1er / top 3 | Anti : arrêts, rang depuis la fin |
|---|---|---|---|---|---|---|---|
| Nathalie Arthaud | 85 (10) | 1, 1 | Anasse Kazib (3) | 100 % | 1 (4 arrêts) | 100 % / 100 % | 17, 1 |
| François Asselineau | 83 (17) | 2, 1 | Florian Philippot (5) | 100 % | 1 (4 arrêts) | 100 % / 100 % | 16, 1 |
| Gabriel Attal | 88 (3) | 0, 1 | Édouard Philippe (4) | 100 % | 1 (2 arrêts) | 100 % / 100 % | 16, 1 |
| Delphine Batho | 87 (3) | 0, 1 | Marine Tondelier (3) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 18, 1 |
| Xavier Bertrand | 76 (6) | 1, 1 | David Lisnard (4) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 16, 1 |
| Juan Branco | 74 (7) | 1, 1 | Jean-Luc Mélenchon (6) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 17, 1 |
| Bernard Cazeneuve | 75 (10) | 1, 1 | Dominique de Villepin (6) | 100 % | 1 (2 arrêts) | 100 % / 100 % | 15, 1 |
| Dominique de Villepin | 80 (5) | 1, 1 | Raphaël Glucksmann (6) | 100 % | 1 (1 arrêts) | 100 % / 100 % | 15, 1 |
| Nicolas Dupont-Aignan | 95 (8) | 1, 1 | Florian Philippot (5) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 17, 1 |
| Raphaël Glucksmann | 86 (7) | 1, 1 | Marine Tondelier (4) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 17, 1 |
| Anasse Kazib | 94 (2) | 0, 1 | Jean-Luc Mélenchon (2) | 100 % | 1 (4 arrêts) | 100 % / 100 % | 19, 1 |
| Marine Le Pen | 95 (2) | 0, 1 | Éric Zemmour (4) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 18, 1 |
| David Lisnard | 88 (4) | 0, 1 | Bruno Retailleau (2) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 18, 1 |
| Jean-Luc Mélenchon | 100 (2) | 0, 1 | Marine Tondelier (2) | 100 % | 1 (5 arrêts) | 100 % / 100 % | 19, 1 |
| Antoine Mikolajczak | 70 (8) | 1, 1 | Raphaël Glucksmann (6) | 100 % | 1 (2 arrêts) | 100 % / 100 % | 16, 1 |
| Édouard Philippe | 91 (12) | 1, 1 | Gabriel Attal (4) | 100 % | 1 (2 arrêts) | 100 % / 100 % | 15, 1 |
| Florian Philippot | 80 (3) | 0, 1 | Nicolas Dupont-Aignan (4) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 18, 1 |
| Natacha Polony | 76 (11) | 1, 1 | Nicolas Dupont-Aignan (6) | 100 % | 1 (2 arrêts) | 100 % / 100 % | 15, 1 |
| Bruno Retailleau | 93 (6) | 1, 1 | David Lisnard (3) | 100 % | 1 (4 arrêts) | 100 % / 100 % | 18, 1 |
| Fabien Roussel | 96 (6) | 1, 1 | Jean-Luc Mélenchon (4) | 100 % | 1 (3 arrêts) | 100 % / 100 % | 17, 1 |
| Marine Tondelier | 100 (4) | 0, 1 | Jean-Luc Mélenchon (2) | 100 % | 1 (4 arrêts) | 100 % / 100 % | 18, 1 |
| Éric Zemmour | 96 (4) | 0, 1 | Marine Le Pen (4) | 100 % | 1 (4 arrêts) | 100 % / 100 % | 18, 1 |

## 2. Électeurs qui répondent au hasard

Part des électeurs pour qui chaque candidat arrive premier (2 000 électeurs). Aucun candidat ne devrait dominer.

| Candidat | 100 questions | 20 questions |
|---|---|---|
| Gabriel Attal | 11 % | 9 % |
| Dominique de Villepin | 10 % | 5 % |
| Édouard Philippe | 9 % | 7 % |
| Bernard Cazeneuve | 7 % | 5 % |
| Marine Le Pen | 6 % | 7 % |
| Fabien Roussel | 5 % | 4 % |
| Natacha Polony | 5 % | 4 % |
| Éric Zemmour | 4 % | 5 % |
| Raphaël Glucksmann | 4 % | 4 % |
| Antoine Mikolajczak | 4 % | 4 % |
| Nicolas Dupont-Aignan | 4 % | 4 % |
| Delphine Batho | 4 % | 4 % |
| Florian Philippot | 3 % | 3 % |
| Marine Tondelier | 3 % | 4 % |
| Anasse Kazib | 3 % | 5 % |
| Juan Branco | 3 % | 3 % |
| Nathalie Arthaud | 3 % | 4 % |
| Xavier Bertrand | 3 % | 3 % |
| François Asselineau | 3 % | 2 % |
| David Lisnard | 2 % | 4 % |
| Bruno Retailleau | 2 % | 4 % |
| Jean-Luc Mélenchon | 2 % | 3 % |

## 3. « Ce qui compte pour toi »

3300 électeurs proches d'un candidat (20 questions, un tiers de réponses au hasard) choisissent 1 à 3 thèmes prioritaires au hasard.

- Le candidat qui pense comme eux perd la 1re place : 1,9 % des cas.
- … sans que le nouveau premier fasse mieux que lui sur les thèmes choisis : 0.
- Bus qui avancent alors que tu es en désaccord avec eux sur ces thèmes, ou qui reculent alors que tu es d'accord : 0.
- Clones parfaits qui ne retrouvent plus leur candidat en 1er : 0.
