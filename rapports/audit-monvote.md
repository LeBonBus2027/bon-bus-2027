# Audit des données MonVote2027

Données importées le 2026-12-31 depuis https://monvote2027.fr/donnees : 100 questions, 20 candidats.
Cet audit ne vérifie pas chaque position une par une contre les déclarations des candidats : MonVote2027 ne publie pas de source par position dans ses données. Il cherche les déséquilibres visibles dans les données elles-mêmes.

## En bref

- **Formulation des questions** : répondre « d'accord » rapproche du pôle Jean-Luc Mélenchon sur 62 questions, du pôle Bruno Retailleau sur 26, et ne pousse franchement d'aucun côté sur 12.
- **Électeurs qui répondent toujours la même chose** : toujours « Tout à fait d'accord » → Raphaël Glucksmann ; toujours « Plutôt d'accord » → Juan Branco ; toujours « Plutôt pas d'accord » → Gabriel Attal ; toujours « Pas du tout d'accord » → Éric Zemmour.
- **Électeurs qui répondent au hasard** (règle actuelle) : le candidat le plus souvent premier l'est 13 % du temps, le moins souvent 1 %. Corrélation entre « positions tranchées » et « premier pour un électeur au hasard » : -0,8.
- **Électeurs réalistes** (le clone d'un candidat, avec un tiers de réponses au hasard) : leur candidat arrive premier 100 % du temps.
- **Électeurs qui approuvent trop facilement** (section 3) : quand ils ne retrouvent pas leur candidat, ils partent surtout vers le pôle Jean-Luc Mélenchon, conséquence de la formulation des questions.

## 1. Profil des positions

Une position « tranchée » vaut ±2 (tout à fait d'accord ou pas du tout), une position « nuancée » ±1. « Tranchant » = moyenne des valeurs absolues (0 à 2). « D'accord » = part des questions où le candidat est d'accord avec l'affirmation.

| Candidat | −2 | −1 | 0 | +1 | +2 | Inconnues | Tranchant | D'accord |
|---|---|---|---|---|---|---|---|---|
| Jean-Luc Mélenchon | 29 | 4 | 2 | 8 | 57 | 0 | 1,8 | 65 % |
| Anasse Kazib | 32 | 7 | 2 | 8 | 45 | 6 | 1,8 | 56 % |
| Éric Zemmour | 41 | 22 | 4 | 8 | 21 | 4 | 1,6 | 30 % |
| Florian Philippot | 21 | 14 | 3 | 15 | 27 | 20 | 1,6 | 53 % |
| Bruno Retailleau | 33 | 25 | 6 | 5 | 24 | 7 | 1,5 | 31 % |
| Delphine Batho | 14 | 10 | 3 | 24 | 37 | 12 | 1,5 | 69 % |
| Marine Le Pen | 30 | 26 | 2 | 13 | 22 | 7 | 1,5 | 38 % |
| David Lisnard | 29 | 26 | 4 | 9 | 20 | 12 | 1,5 | 33 % |
| Fabien Roussel | 14 | 20 | 6 | 18 | 39 | 3 | 1,5 | 59 % |
| Nathalie Arthaud | 26 | 6 | 10 | 20 | 24 | 14 | 1,5 | 51 % |
| Nicolas Dupont-Aignan | 23 | 20 | 8 | 19 | 25 | 5 | 1,4 | 46 % |
| Raphaël Glucksmann | 8 | 11 | 7 | 28 | 32 | 14 | 1,4 | 70 % |
| Juan Branco | 6 | 8 | 5 | 26 | 16 | 39 | 1,3 | 69 % |
| Xavier Bertrand | 12 | 24 | 6 | 20 | 14 | 24 | 1,3 | 45 % |
| Gabriel Attal | 9 | 41 | 3 | 21 | 14 | 12 | 1,2 | 40 % |
| François Asselineau | 8 | 13 | 17 | 24 | 21 | 17 | 1,1 | 54 % |
| Édouard Philippe | 10 | 38 | 10 | 22 | 11 | 9 | 1,1 | 36 % |
| Antoine Mikolajczak | 5 | 14 | 9 | 33 | 11 | 28 | 1,1 | 61 % |
| Dominique de Villepin | 4 | 26 | 6 | 36 | 6 | 22 | 1,1 | 54 % |
| Natacha Polony | 3 | 27 | 10 | 27 | 9 | 24 | 1,0 | 47 % |

## 2. L'axe principal des positions

Une analyse en composantes principales résume les 100 positions de chaque candidat. Le premier axe explique 57 % des différences entre candidats, le second 13 %. L'axe est simplement orienté de Jean-Luc Mélenchon à Bruno Retailleau, sans étiquette.

| Candidat | Axe 1 | Axe 2 |
|---|---|---|
| Jean-Luc Mélenchon | -17,2 | 0,5 |
| Anasse Kazib | -15,9 | 2,4 |
| Delphine Batho | -12,8 | -2,5 |
| Nathalie Arthaud | -12,0 | 0,9 |
| Fabien Roussel | -11,6 | 1,1 |
| Raphaël Glucksmann | -8,5 | -6,5 |
| Antoine Mikolajczak | -4,5 | -4,7 |
| Dominique de Villepin | -3,2 | -2,5 |
| Juan Branco | -3,1 | 2,2 |
| François Asselineau | -0,3 | 7,2 |
| Natacha Polony | 1,9 | 1,8 |
| Florian Philippot | 3,6 | 9,6 |
| Gabriel Attal | 7,4 | -7,7 |
| Édouard Philippe | 7,6 | -7,6 |
| Nicolas Dupont-Aignan | 7,8 | 7,9 |
| Xavier Bertrand | 8,2 | -3,6 |
| Marine Le Pen | 11,0 | 4,1 |
| David Lisnard | 13,2 | -2,7 |
| Éric Zemmour | 13,8 | 3,1 |
| Bruno Retailleau | 14,6 | -3,0 |

Lecture : si cet ordre paraît plausible au regard des programmes connus, les positions codées par MonVote2027 sont cohérentes entre elles. C'est une vérification de vraisemblance, pas une preuve d'exactitude.

## 3. Formulation des questions

Pour chaque question, on regarde vers quel pôle de l'axe 1 pousse une réponse « d'accord » (corrélation entre les positions sur la question et l'axe, au-delà de ±0,4). Si une large majorité des affirmations allait dans le même sens, un électeur qui a tendance à approuver (biais d'acquiescement, bien documenté dans les sondages) serait poussé vers ce camp.

| | Vers Jean-Luc Mélenchon | Vers Bruno Retailleau | Sans direction nette |
|---|---|---|---|
| Toutes les questions | 62 | 26 | 12 |
| Quiz rapide de MonVote (20) | 12 | 6 | 2 |
| Thème agriculture | 2 | 0 | 0 |
| Thème consommation | 1 | 0 | 1 |
| Thème defense | 1 | 1 | 0 |
| Thème democratie | 3 | 0 | 1 |
| Thème economie | 7 | 2 | 0 |
| Thème education | 1 | 2 | 0 |
| Thème energie | 1 | 1 | 0 |
| Thème environnement | 6 | 0 | 1 |
| Thème europe | 1 | 1 | 2 |
| Thème fiscal | 1 | 0 | 0 |
| Thème immigration | 2 | 7 | 1 |
| Thème institutions | 4 | 0 | 0 |
| Thème international | 5 | 0 | 2 |
| Thème jeunesse | 1 | 0 | 1 |
| Thème justice | 1 | 0 | 0 |
| Thème laicite | 0 | 1 | 0 |
| Thème logement | 3 | 2 | 0 |
| Thème medias | 2 | 0 | 0 |
| Thème numerique | 1 | 0 | 2 |
| Thème outremer | 1 | 0 | 0 |
| Thème sante | 4 | 0 | 0 |
| Thème securite | 1 | 4 | 0 |
| Thème social | 4 | 2 | 0 |
| Thème societe | 6 | 0 | 1 |
| Thème transport | 3 | 0 | 0 |
| Thème travail | 0 | 3 | 0 |

### Électeurs qui répondent toujours la même chose

Avec la règle actuelle. Un électeur qui approuve tout ne devrait pas tomber systématiquement sur un camp.

| Électeur | 1er | 2e | 3e | Dernier |
|---|---|---|---|---|
| toujours « Tout à fait d'accord » | Raphaël Glucksmann (6,2) | Delphine Batho (6,6) | Juan Branco (6,9) | Éric Zemmour (12,8) |
| toujours « Plutôt d'accord » | Juan Branco (5,6) | Antoine Mikolajczak (6,0) | Raphaël Glucksmann (6,0) | Éric Zemmour (11,4) |
| toujours « Plutôt pas d'accord » | Gabriel Attal (6,8) | David Lisnard (7,0) | Éric Zemmour (7,1) | Raphaël Glucksmann (11,7) |
| toujours « Pas du tout d'accord » | Éric Zemmour (7,2) | Bruno Retailleau (8,0) | David Lisnard (8,0) | Raphaël Glucksmann (13,8) |

### Clones « complaisants »

Un électeur qui pense comme le candidat, mais qui glisse d'un cran vers « d'accord » sur la moitié des questions, en version rapide (20 questions au hasard, 300 essais). Sur les 100 questions avec 30 % de glissement, tous retrouvent leur candidat. Quand il ne retrouve pas son candidat en premier, vers quel pôle part-il ?

| Candidat | Retrouve son candidat | Part vers Jean-Luc Mélenchon | Part vers Bruno Retailleau |
|---|---|---|---|
| Jean-Luc Mélenchon | 97 % | 0 % | 3 % |
| Anasse Kazib | 91 % | 5 % | 4 % |
| Delphine Batho | 89 % | 7 % | 3 % |
| Nathalie Arthaud | 57 % | 38 % | 5 % |
| Fabien Roussel | 88 % | 12 % | 0 % |
| Raphaël Glucksmann | 88 % | 10 % | 2 % |
| Antoine Mikolajczak | 75 % | 16 % | 9 % |
| Dominique de Villepin | 84 % | 12 % | 4 % |
| Juan Branco | 91 % | 6 % | 3 % |
| François Asselineau | 84 % | 3 % | 13 % |
| Natacha Polony | 75 % | 15 % | 9 % |
| Florian Philippot | 91 % | 8 % | 1 % |
| Gabriel Attal | 93 % | 0 % | 7 % |
| Édouard Philippe | 73 % | 10 % | 17 % |
| Nicolas Dupont-Aignan | 85 % | 12 % | 2 % |
| Xavier Bertrand | 81 % | 10 % | 9 % |
| Marine Le Pen | 89 % | 7 % | 4 % |
| David Lisnard | 61 % | 11 % | 27 % |
| Éric Zemmour | 88 % | 9 % | 3 % |
| Bruno Retailleau | 68 % | 32 % | 0 % |

## 4. Contrôles de cohérence

- Questions où tous les candidats ont la même position (elles ne départagent personne) : aucune.
- Questions où au moins la moitié des candidats sont neutres : aucune.
- Paires de candidats qui diffèrent sur 10 questions ou moins : aucune.

## 5. Trois règles de déplacement comparées

- **MonVote** : +2 même camp et même intensité, +1 même camp, 0 si l'un des deux est neutre, −1 camps opposés, −2 extrêmes opposés.
- **Neutre = accord** : pareil, mais neutre face à neutre compte +2.
- **Écart pur** : le pas vaut 2 − |réponse − position|. Un candidat plus tranché que toi dans ton sens « te dépasse » : il est compté aussi loin qu'un candidat moins tranché que toi.

| | MonVote (règle actuelle) | MonVote + neutre face à neutre = accord | Écart pur (le bus peut dépasser chez toi) |
|---|---|---|---|
| Clones pile devant la maison (sur 21) | 8 | 20 | 20 |
| Clone le plus loin de chez lui (arrêts) | 2,0 | 0,0 | 0,0 |
| Clones « modérés » qui retrouvent leur candidat en 1er | 18 | 19 | 17 |
| Anti-clone : arrêts (min) | 15,1 | 13,7 | 10,3 |
| Électeurs réalistes qui retrouvent leur candidat | 100 % | 100 % | 100 % |
| Électeurs au hasard : premier le plus fréquent | Dominique de Villepin 13 % | Natacha Polony 12 % | Dominique de Villepin 24 % |
| Électeurs au hasard : premier le plus rare | Jean-Luc Mélenchon 1 % | Jean-Luc Mélenchon 0 % | Anasse Kazib 0 % |
| « Toujours plutôt d'accord » → 1er | Juan Branco | Juan Branco | Antoine Mikolajczak |
