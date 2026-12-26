# Rayons crépusculaires sous les nuages

[Comparer les trois rendus dans le navigateur](comparer.html) · [Prototype WebGL](../../../scripts/perf/sky-shafts/shafts.js) · [Mesures](summary.json)

## Calcul automatique dans le lecteur et l’éditeur

[SceneRenderer](../../../src/render3d/SceneRenderer.ts) recherche les couches visibles au-dessus de l’observateur, y compris celles déduites de l’ancienne météo. Les nuages volumétriques gardent leur géométrie, leur évolution, leur densité et leurs masses individuelles. Le cas d’une seule surface dispose toujours de sa carte de transmission translatable. Le paramètre historique `lightShafts: true` sélectionne encore la géométrie mince d’une couche d’eau isolée. Aucun paramètre ni aucune trouée explicite ne sont nécessaires pour activer le calcul.

### Trajet et échantillonnage

[Les directions du disque solaire](../../../src/render3d/DiscTransmission.ts) déterminent neuf directions sur le disque. Pour chacune, [SolarField](../../../src/render3d/SolarField.ts) projette les points de l’air sur un plan perpendiculaire au rayon. Sous toutes les bases, les points d’une même droite ont le même trajet solaire dans les nuages. On intersecte les sphères de base et de sommet et on intègre l’extinction du volume avec les mêmes 48 échantillons que pour le disque. Les neuf cartes de 161 × 161 points emploient des coordonnées en sinus hyperbolique pour privilégier la proximité de l’œil tout en atteignant l’horizon. Les transmissions de toutes les couches se multiplient **direction par direction**, avant la moyenne sur le disque.

[SolarShafts](../../../src/render3d/SolarShafts.ts) intègre ensuite 48 intervalles dans l’air, dans 512 × 128 directions, avec les 15 longueurs d’onde et la diffusion multiple du ciel. Seule la composante solaire de diffusion simple est amputée de sa part occultée. La composition des volumes retire d’abord l’atténuation approchée sur le trajet commun afin de ne pas y compter deux fois la brume. La carte d’ombres du sol conserve sa projection locale et sa résolution. Les calculs de production restent sur le GPU.

L’intégration des rayons s’arrête à la **base la plus basse**. Les intervalles entre couches, l’intérieur des volumes et l’air devant les objets opaques du relief ne font pas l’objet de cette correction. Le calcul demande un observateur sous la couche, le disque solaire entièrement levé et le ciel spectral WebGL avec filtrage linéaire des textures flottantes. Il ne fonctionne pas de nuit, pendant les éclipses ou lorsque l’observateur se trouve dans la tranche d’altitude d’un volume visible. Une trouée peut laisser voir le Soleil sans créer de contraste perceptible dans l’air.

### Contrôle numérique

Dans Chrome à 2 s, [checkNative](../../../scripts/perf/sky-shafts/quality.js) compare l’ombre atmosphérique à une intégration directe indépendante des cartes, sur 59 × 15 directions intermédiaires et 96 intervalles pour les volumes, 113 × 29 et 384 intervalles pour la surface. Chaque rayon de référence repart du point de diffusion. La marche à travers le nuage lui-même conserve le modèle d’extinction du moteur. L’écart L2 est la norme de la différence divisée par celle de la lumière du trajet clair. Le maximum est calculé point par point et par composante. Ce contrôle mesure la discrétisation du modèle.

| Scène | Écart L2 | Maximum | Variation L2 de la référence quand on double les intervalles |
|---|---:|---:|---:|
| Cumulus avec masse individuelle (`sky-test-clouds`) | 0,26 % | 1,58 % | 0,20 % |
| Deux couches (`observer-maffliers`) | 0,27 % | 0,61 % | 0,004 % |
| Royan en volume, Soleil bas | 0,46 % | 3,63 % | 0,08 % |
| Royan, couche mince de la démo | 0,78 % | 3,48 % | 0,016 % |

Pour reproduire la variante volumétrique de Royan, retirer `lightShafts` de la démo et fixer la couverture de la couche à 0,52, sa base à 1 450 m, son épaisseur à 470 m, sa taille à 1 600 m et sa densité à 1. Le fichier du catalogue reste inchangé.

En lecture, le champ volumétrique admet au plus 2 m de variation par coordonnée, réduits pour les couches basses et selon le pas central. Le calcul au sol admet 1/16 du pas central, soit 0,59 m. La comparaison porte sur le dernier calcul effectif. Un arrêt restitue les valeurs courantes. Sur les cumulus et Royan en volume, en avançant de 16, 34, 65, 108, 155 et 200 ms depuis 2 s, l’écart L2 supplémentaire par rapport à un recalcul immédiat reste inférieur à 0,06 % du trajet clair. L’écart quadratique moyen de transmission au sol reste inférieur à 0,0015 sur une échelle de 0 à 1, avec un écart local maximal de 0,0182. Ces échantillons ne constituent pas une borne générale.

### Coût du calcul automatique

Même poste, Chrome de test, même scène, même cadrage, même GPU et terrain chargé. Comparaison avec `c908d2fc`, sur 2,1 s à partir de la seconde 2, en ordre alterné ABBA. Les deux séries les plus variables, Maffliers et les halos, ont aussi été rejouées en ordre BAAB. Largeur de la cible de rendu de 1 500 pixels pour les cumulus et Maffliers, de 1 125 pour les autres, identique avant et après. Les colonnes de temps donnent les médianes des mesures par passage, avant puis après. Le nombre d’intervalles est cumulé sur tous les passages de chaque version.

| Scène | Démarrage local (ms) | Intervalle médian (ms) | Intervalle au 95ᵉ centile (ms) | Intervalles mesurés |
|---|---:|---:|---:|---:|
| Cumulus avec masse individuelle | 1 067 → 1 156 | 9,05 → 9,45 | 20,70 → 21,20 | 346 → 337 |
| Royan en volume | 1 134 → 1 106 | 8,30 → 8,30 | 18,35 → 18,25 | 448 → 457 |
| Maffliers | 2 459 → 2 517 | 8,95 → 9,25 | 18,10 → 16,30 | 827 → 796 |
| Halos et cirrus | 1 616 → 1 679 | 8,30 → 8,35 | 9,55 → 11,00 | 1 003 → 958 |
| Royan en couche mince | 993 → 952 | 8,30 → 8,30 | 9,50 → 9,40 | 503 → 500 |

Un intervalle dépasse 50 ms avant la généralisation, aucun après. La variation du nombre d’images sur ces courts extraits va de −4,5 % à +2 %. Le démarrage de la scène des halos a atteint 3 133 ms une fois, puis 1 629 à 1 729 ms lors des répétitions. La fréquence et le temps de calcul ne sont pas garantis sur un autre GPU ou avec des changements plus rapides de météo.

## Démo du catalogue

[Rayons crépusculaires](../../../public/demo-data/sky-test-crepuscular-rays.json) se trouve dans « Ce que contient le ciel », à `/demos/sky/#crepuscular-rays`. À Royan le 29 octobre 2026 à 8 h 48 (UTC+1), le Soleil est à environ 10° de hauteur vers l’est-sud-est. Le vent de 8 m/s déplace une couche synthétique de stratocumulus à 2 250 m. Les variations de densité de cette couche suffisent à produire les faisceaux. La scène ne définit aucune ouverture dans `openings`. Le premier plan reste largement à l’ombre. Le relief et le décor sont ceux de la démo des halos.

La démo conserve `lightShafts: true` pour retrouver le même ciel en couche mince dans le lecteur et l’éditeur. Les scènes en volume bénéficient automatiquement du même calcul de diffusion sous les nuages.

### Mouvement du regard

Les huit images clés utilisent l’interpolation du lecteur. À 8 h 48 min 07 s, le regard porte à 121,9° d’azimut et 2,8° de hauteur. Il remonte le long des faisceaux jusqu’à 15,7° de hauteur vers 22,5 s, puis redescend vers l’horizon. L’observateur reste au même endroit et le champ vertical reste à 25,2°. La vidéo de secours reprend les mêmes 42 s du moteur à 24 images par seconde.

### Fluidité de la scène du matin

Comparaison avec la démo précédente de 15 h 30 (`27cd4f00`) dans Chrome sur un seul poste, terrain chargé, rayons actifs, à 1 125 × 844 pixels et au ratio 1,5. Deux passages par scène en ordre inversé, sur deux extraits de 2,1 s à partir de 8,4 et 30 s.

| Mesure | 15 h 30 | 8 h 48 |
|---|---:|---:|
| Démarrage local | 1 047–1 406 ms | 699–721 ms |
| Intervalle médian | 8,3 ms | 8,3 ms |
| Intervalle au 95ᵉ centile | 9,2–9,3 ms | 9,1–9,4 ms |
| Intervalles de plus de 50 ms | 0 | 0 |

L’orientation et le décor visible changent aussi. Ces mesures courtes comparent la lecture des deux scènes et ne permettent pas d’isoler le coût des ouvertures ni de conclure à un gain au démarrage.

### Mesures sur l’ancienne scène de 15 h 30

Les comparaisons de mouvement et les contrôles en plan fixe ci-dessous portent sur la version qui utilisait huit ouvertures elliptiques dans la couche nuageuse.

Comparaison sur le même poste dans Chrome, à 1 125 × 844 pixels, ratio 1,5, terrain et rayons actifs. Deux lectures par variante en ordre inversé, sur deux extraits de 2,1 s à partir de 8,4 et 30 s. L’intervalle médian vaut 8,3 ms dans les deux cas. Le 95ᵉ centile passe de 9,2–9,3 ms en plan fixe à 9,2–9,4 ms avec le mouvement, sans intervalle supérieur à 50 ms. Le démarrage local a pris 1,08 à 1,25 s en plan fixe et 1,03 à 1,08 s en mouvement. Ces mesures courtes ne permettent pas de conclure à un gain au démarrage.

### Contrôles du rendu sur la version initiale en plan fixe

Sur le lecteur local dans Chrome avec ANGLE Metal, terrain chargé, cible de 1 125 × 844 pixels, ratio 1,5. Deux passages de 2,1 s par variante, en ordre alterné, avec les mêmes trouées et ombres au sol. Le témoin coupe le calcul supplémentaire dans l’air. Le démarrage inclut le chargement du module et de la scène depuis le serveur de développement. Une image sur trois est chronométrée sur le GPU.

| Mesure | Témoin | Avec rayons |
|---|---:|---:|
| Démarrage | 944–979 ms | 995–1 052 ms |
| Intervalle médian | 8,3 ms | 8,3 ms |
| Intervalle au 95ᵉ centile | 9,2 ms | 9,4 ms |
| GPU médian | 4,46–4,47 ms | 4,50–4,63 ms |
| GPU au 95ᵉ centile | 4,78–4,95 ms | 8,47–8,67 ms |

Aucun intervalle de plus de 50 ms pendant ces lectures. Sur la démo des halos, l’intervalle médian reste à 8,3 ms avant et après intégration. Ces séries courtes sur une seule machine ne garantissent pas la cadence ailleurs.

La fonction `checkNative` de [quality.js](../../../scripts/perf/sky-shafts/quality.js) compare les textures du lecteur à la quadrature directe décrite plus bas, en incluant la dépression de l’horizon. À 0, 14, 34 et 41,99 s, l’erreur L2 de l’ombre D rapportée à la lumière du trajet clair P est respectivement de 1,09 %, 1,27 %, 1,10 % et 1,35 %. Le maximum ponctuel sur cet échantillon atteint 5,39 %. Le premier calcul de référence en une passe a perdu le contexte Metal. La référence hors ligne est donc calculée par bandes de quatre lignes. Cette comparaison mesure une approximation numérique du modèle, sans valider le réalisme de la météo.

## Banc expérimental initial

Les mesures et images ci-dessous concernent le prototype sur UfoAtHome b4877941. Le code de mesure branche les shaders sur les matériaux du lecteur. Les captures montrent la page autour du canvas, avec ses éventuelles incrustations.

## Ce que l’on voit

Le cas **lab454** sert à rendre les faisceaux visibles. Sur le décor et avec le Soleil de Royan, on regarde à 17° de hauteur avec l’œil. Une couche de surface à 3 500 m couvre 80 % du ciel. La visibilité est fixée à 16 km. La graine 454 a été choisie pour obtenir un Soleil presque caché et des ouvertures proches. La taille caractéristique est de 4 000 m, la densité de 2 et le paramètre de noirceur du matériau de 0,85. Ces choix de météo et de cadrage sont synthétiques. Identiques pour les trois variantes, ils ne décrivent aucune observation historique. Le faisceau clair sous le Soleil, légèrement à gauche, est bordé de zones d’ombre. Aucun multiplicateur de contraste des rayons.

Les deux autres scènes actives gardent leur météo de catalogue. Le voile de Royan à 1 s produit peu de contraste. À Silly-le-Long à 79 s, la Lune et 5 % de cirrus donnent un effet très faible. À Maffliers à 8 s et Meudon à 45 s, les couches volumétriques excluent le prototype. Les deux images HDR y restent identiques au bit près. Ces deux cas contrôlent le repli uniquement.

Le comparateur propose deux témoins. **Isoler les ombres** garde le partage de l’air, l’atténuation de la lumière du nuage et désactive seulement l’occultation du faisceau dans l’air. **Comparer au moteur actuel** désactive le prototype entier. Ce second témoin sert à mesurer le coût.

## Calcul

Pour la source principale qui éclaire la scène, on arrête l’intégration de l’air à l’intersection sphérique du regard et de la couche. À chaque échantillon, on intersecte à nouveau la sphère depuis ce point vers les neuf directions de DiscTransmission. Le point touché est lu dans les coordonnées du champ de bruit natif du nuage. La moyenne pondérée des transmissions fournit la visibilité du disque. Le trajet clair, les 15 longueurs d’onde, les phases de Rayleigh et des aérosols, la diffusion multiple et les poids XYZ et scotopiques reprennent les formules et tables du moteur. Seule la diffusion simple subit cette ombre. La phase et la transmission atmosphérique claire restent évaluées au centre du disque.

Pour une direction, on note S la lumière native du ciel, P la contribution claire de cette source jusqu’au nuage, D la part de diffusion simple que masque le nuage sur ce segment, et a l’opacité filtrée du nuage vers l’œil. Le résultat atmosphérique visé vaut

    (P − D) + (1 − a)(S − P) = S − D − a(S − P).

Le dôme affiche F(S − D), où F inclut la conversion de l’œil. Le mélange alpha existant en conserve (1 − a) F(S − D). Le shader du nuage complète cette valeur jusqu’à F(S − D − a(S − P)), avec F appliquée à la somme XYZ et scotopique. Il ajoute séparément la lumière du matériau nuageux atténuée par la transmission RGB de l’air, selon l’approximation d’AerialVolume. Une couche opaque laisse donc le préfixe P − D au premier plan. Une trouée conserve S − D. L’alpha intervient à pleine résolution. Le disque résolu et le halo gardent leurs passes natives.

### Ce qui rend le calcul réutilisable

- La transmission de la couche est échantillonnée dans une texture R16F de 1 024², déformée en sinus hyperbolique pour respecter le domaine de deckReach. Le vent translate la lecture dans les coordonnées du champ. On recentre la texture avant de sortir de son domaine.
- Trois textures RGBA32F de 512 × 128 stockent D, P et la transmission RGB sur tout l’hémisphère supérieur. Les 48 intervalles de distance se resserrent vers l’œil. L’ensemble occupe 5 Mio de pixels hors allocations du pilote. Le coût de rotation ne dépend pas du nombre de nouvelles directions visibles.
- À l’arrêt on recalcule dès qu’une entrée change. En lecture, une réutilisation demande une translation inférieure à 1/32 de la maille centrale de la carte et une variation de chaque vecteur du disque inférieure à 0,00005 en norme. Cela donne environ 0,94 m pour la couche de 3,5 km et 2,15 m à 8 km. Changement de hauteur, d’air ou de forme et déplacement au-delà des seuils déclenchent un recalcul. Ce sont des budgets géométriques empiriques. Ils ne bornent pas mathématiquement l’erreur radiométrique aux bords des nuages.

## Précision numérique

Référence interne de quadrature sur 113 × 29 directions réparties uniformément en azimut et élévation entre les nœuds de la grille, 384 intervalles et les neuf rayons évalués directement par surfaceBeam sans atlas. Même physique et mêmes tables atmosphériques que le candidat. Données XYZ et scotopiques réunies dans une norme L2, sans pondération d’angle solide. Les trois premières colonnes sont des rapports de normes. La dernière indique le plus grand rapport ponctuel observé, tous canaux confondus.

| Scène | Erreur P / P | Erreur D / D | Erreur D / P | Max. erreur D / P |
|---|---:|---:|---:|---:|
| Synthétique | 0,066 % | 0,68 % | 0,54 % | 3,16 % |
| Royan | 0,079 % | 0,35 % | 0,049 % | 0,24 % |
| Silly | 0,069 % | 11,46 % | 0,64 % | 2,71 % |

En passant de 192 à 384 intervalles directs, la différence de D rapportée à P est au plus 0,022 % en L2 sur ces scènes. La faible ombre lunaire est la moins bien reconstruite. Ces pourcentages portent sur le modèle de couche mince. Ils ne quantifient ni l’exactitude physique globale du ciel ni l’erreur de l’image finale par rapport à une photographie.

La comparaison de la réutilisation temporelle avec un recalcul forcé au même instant porte sur quatre instants d’un déplacement uniforme de 4 m/s, à 14 pas de 1/60 s depuis le dernier recalcul imposé. L’écart L2 du tampon HDR complet atteint 0,131 % en synthétique et moins de 0,001 % sur les deux autres scènes. Le tampon contient le décor, l’alpha et les fortes lumières. Cet indicateur peut masquer des écarts locaux. Une fois le prototype retiré, le tampon HDR de départ est restauré exactement dans les cinq cas.

## Mesures sur Apple M3 Pro

Chrome for Testing, WebGL2 via ANGLE Metal, un rendu à la fois. Canvas visible, terrain chargé, poster caché et références désactivées. Ratio 1,5, HDR HalfFloat, 1 500 × 844 et MSAA 4, sauf Royan téléphone qui conserve son format d’origine 1 125 × 844 sans MSAA sur la cible mesurée. Les captures de page font 2 000 × 1 126. L’état de caméra, le décor, la cible et le ratio concordent avant et après. Les mesures se font hors capture et hors calcul de référence.

### Lecture du vrai lecteur

Chaque paire alterne l’ordre de deux lectures de 1,1 s à partir du même instant. Une requête GPU sur trois appels de rendu, après préchauffage de chaque mode. Le tableau donne les moyennes des lectures et l’écart-type des différences appariées, en ms. Les intervalles bootstrap à 95 % rééchantillonnent les paires, 5 000 tirages. Quatre paires ne donnent qu’une indication. Les temps d’appel ne mesurent pas la présentation à l’écran.

| Scène | Paires | GPU natif → essai | Δ GPU ± écart-type | Intervalle bootstrap | CPU natif → essai | Intervalle entre appels natif → essai |
|---|---:|---:|---:|---:|---:|---:|
| Synthétique | 4 | 5,742 → 5,886 | +0,143 ± 0,092 | +0,060 à +0,228 | 1,68 → 1,73 | 8,28 → 8,31 |
| Royan | 4 | 3,794 → 3,874 | +0,079 ± 0,195 | −0,095 à +0,257 | 1,64 → 1,60 | 8,26 → 8,22 |
| Silly | 4 | 20,484 → 22,061 | +1,577 ± 3,700 | −1,820 à +4,137 | 5,28 → 5,25 | 14,21 → 14,67 |
| Silly, répétition | 12 | 21,697 → 21,206 | −0,490 ± 2,217 | −1,683 à +0,732 | 5,16 → 5,18 | 15,05 → 15,13 |

Sur les lectures synthétiques, le 95e centile des mesures GPU monte de 6,16 à 7,90 ms. À Royan, il monte de 5,58 à 8,32 ms. Sur la répétition de Silly, il passe de 33,17 à 33,11 ms. Aucun intervalle entre appels au-delà de 50 ms dans ces courtes lectures à chaud. Sur la répétition, le maximum CPU atteint 33,2 ms contre 14,5 ms. Les compteurs GPU sont parfois plus longs que l’espacement des soumissions. Aucun débit d’images effectivement présentées ni garantie de 60 images/s n’en découle.

### Images fixes et déplacement contrôlé

- 36 paires sur image fixe, ordre alterné. Les différences GPU moyennes avec leur écart-type valent +0,129 ± 0,194 ms en synthétique, +0,360 ± 0,503 ms à Royan et +1,029 ± 6,037 ms à Silly. Une première série de 24 paires est conservée dans initial/. Les témoins Maffliers et Meudon de cette première série sont aussi dans data/.
- **Alerte à Silly.** En répétant 48 paires fixes, 12,62 → 16,47 ms, soit +3,84 ± 5,22 ms, intervalle +2,33 à +5,31. Les mesures oscillent entre deux groupes proches de 8 et 17 ms. Ce résultat exclut une promesse de coût négligeable en toute situation. La lecture n’a pas confirmé le même écart, et son résultat ne permet pas de revendiquer une accélération.
- Quatre paires de 60 pas à positions identiques avec rotation et translation relative de 4 m/s donnent +0,152 ± 0,062 ms en synthétique, +0,118 ± 0,910 ms à Royan, +0,365 ± 0,249 ms à Silly (+0,326 ± 0,477 en répétition). La première série de 24 paires fixes incluait aussi cette épreuve de mouvement, avec +0,305 ms en synthétique. Le script de déplacement travaille par pas de simulation de 1/60 s, indépendamment de la fréquence du navigateur.
- Recalcul complet hors fabrication de la carte de transmission, mesuré séparément, environ 2,7 à 3,5 ms en moyenne. En lecture, l’essai synthétique en fait quatre supplémentaires par séquence de 1,1 s, Royan deux et Silly six à sept. Recalculer à chaque image annulerait l’essentiel du bénéfice du cache.
- Le lecteur atteint son état prêt en 1,07 à 1,89 s en local avant ajout de l’expérience. Le premier rendu avec activation prend 24 à 51 ms murales sur les séries actives retenues, dont 18 à 28 ms de soumission CPU. Cela inclut la détection de fin de requête et les caches du pilote peuvent être chauds. Lors du développement, une première compilation d’une variante a pris plus de 500 ms murales. Le démarrage à froid du code final reste à caractériser.
- Tous les contrôles de contexte et d’erreur WebGL sont passés. Le message préexistant de sphère englobante NaN sur Meudon est conservé dans le JSON. Un premier essai de mesure GPU à chaque image en lecture a expiré. Le protocole définitif sonde une image sur trois et répertorie les requêtes invalides, aucune dans les séries retenues.

## Portée

Cette approche convient surtout à une couche mince isolée, un observateur en dessous, un seul astre dominant au-dessus de l’horizon et un ciel à évolution lente. Elle ne modélise ni les ombres dans les volumes, ni la superposition de couches, ni les rayons devant le terrain. Le prototype limite sa correction à l’astre utilisé pour les ombres du moteur. Il laisse les autres sources et la diffusion multiple dans leur modèle natif. La contribution de premier plan de la source secondaire, la redistribution de la lumière par le nuage, le voisinage immédiat de l’horizon, le cas de deux astres visibles ensemble et les éclipses ne sont pas validés. L’adaptation moyenne des tables de ciel reste celle du moteur. Le recalcul du préfixe et l’intégrale native à l’infini emploient des quadratures distinctes. Les raccords et les bords fins méritent donc un contrôle local en plus des normes globales.

La correction est intéressante en plein jour avec des trouées. Son intérêt nocturne n’est pas établi. Avant une intégration générale il faudrait notamment une transmittance du regard au sein des volumes, une visibilité vers l’astre depuis ces mêmes positions et le remplacement cohérent de la compensation d’air existante des volumes. Le banc modifie temporairement des shaders et utilise des membres internes. Il reste séparé du code livré.

## Reproduction

Utiliser les dépendances existantes du projet et renseigner PLAYWRIGHT et CHROME avec les chemins du module Playwright et de l’exécutable Chrome de test locaux. Générer les schémas si nécessaire. Lancer le serveur, puis les campagnes successivement dans un autre terminal.

```sh
npm run build:schema
node_modules/.bin/vite --config scripts/perf/sky-shafts/vite.config.mjs
```

```sh
export OUT_DIR=/private/tmp/sky-shafts-results
N=24 FRAMES=60 node scripts/perf/sky-shafts/run.mjs observer-maffliers sky-test-laser-meudon
N=36 FRAMES=60 PLAY=1 node scripts/perf/sky-shafts/run.mjs lab454 observer-silly-le-long sky-test-halos
OUT_DIR=/private/tmp/sky-shafts-repeat N=48 FRAMES=60 PLAY=1 PAIRS=12 node scripts/perf/sky-shafts/run.mjs observer-silly-le-long
cp /private/tmp/sky-shafts-repeat/observer-silly-le-long.json "$OUT_DIR/silly-repeat.json"
python3 scripts/perf/sky-shafts/analyze.py "$OUT_DIR"
```
