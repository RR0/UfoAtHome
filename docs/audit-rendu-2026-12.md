# UFO@home 0.246.1 — audit du rendu du 16 décembre 2026

## Priorité 1 — réduire les blocages à la première utilisation des shaders

Sur Socorro, une première capture commencée alors que le compteur du lecteur était encore à zéro attribue
9,30 s sur 11,67 s à `getProgramInfoLog`. Les piles passent par `onFirstUse`, notamment dans le rendu
principal, les ombres et la sonde de réflexion. Ce temps peut inclure une attente du pilote. Il ne chiffre
ni le coût du texte du journal ni celui de chaque shader. En lecture établie, il reste 346 ms dans cet appel
et un intervalle de 407 ms entre deux rendus. La coïncidence exacte reste à vérifier par une trace.

`SceneRenderer.compileOffThread` prépare déjà le canevas et une cible hors écran et attend au plus 1 500 ms.
Instrumenter les sorties sur délai, la passe et les programmes réellement nouveaux après cette préparation.
Comparer leurs variantes avec celles du premier rendu, puis préparer uniquement les variantes manquantes
les plus coûteuses avec les lumières et ombres définitives. Vérifier aussi les arrivées tardives du relief.
Mesurer séparément le délai du clic à la première image animée et les pauses pendant les 15 premières secondes.
Une attente déplacée derrière le chargement reste perceptible.

## Priorité 2 — préserver la définition à la reprise

La file du chronomètre GPU pouvait conserver huit mesures de la vue précédente. Le test ajouté reproduit
un passage de 2 à 1,75 à cause d'une ancienne mesure de 30 ms. La remise à zéro supprime désormais les
requêtes en attente. Le test vérifie aussi qu'une nouvelle mesure lente entraîne toujours la baisse attendue.
Ce correctif vise la fidélité de la décision. Aucun gain de débit ne lui est attribué.

## Priorité 3 — réduire le coût de la carte ouverte

Sur Socorro, `ObserverMapRenderer.paintMarkers` prend 290 ms de temps propre cumulé, environ 0,64 ms
par rendu. Comparer carte ouverte et fermée. Si le coût se confirme, mettre en cache les pastilles avec
leur texte et conserver les positions et zones cliquables à jour. Vérifier les jalons superposés, le zoom,
le changement de jalon actif et la sélection. La carte fermée est déjà ignorée par `paintObserverMap`.

## Mesures et limites

Chrome sans interface, Apple M3 Pro via ANGLE Metal, sources Vite, scène 1 000 × 600 pixels CSS,
DPR 2, terrain chargé, aucune erreur de page, lecteur actif de 6 à 14 s environ. Un passage par scène.
Les tests Vitest ont tourné en parallèle pendant une partie de la campagne. Ces chiffres sont indicatifs.
Les intervalles mesurent les débuts de `renderOnce`, pas les présentations à l'écran.

| Scène | Rendus/s | Médiane | 95e centile | Maximum | Intervalles > 50 ms | Ratio effectif |
|---|---:|---:|---:|---:|---:|---|
| Socorro | 55,4 | 16,6 ms | 21,1 ms | 406,8 ms | 2 | 295 à 2, 160 à 1,75 |
| Valensole | 58,8 | 16,7 ms | 21,2 ms | 22,8 ms | 0 | 482 à 1,5 |

Valensole reste au plancher adaptatif, soit 56 % des pixels du DPR 2. Avant de modifier ce seuil,
mesurer les passes avec `gpu-breakdown.mjs` à ratio fixe et contrôler visuellement le relief et les petits
objets. Les ancrages totalisent 77 ms sur 8,19 s à Valensole et 45 ms sur 8,22 s à Socorro.

Pour reproduire, suivre [le protocole](performance.md) avec `DPR=2` et les enregistrements
`observer-socorro` et `observer-valensole`. Pour valider une optimisation, répéter cinq fois sans charge
concurrente, puis vérifier sur mobile et sur une scène nocturne. Viser zéro intervalle supérieur à 50 ms
en régime établi sans abaisser le ratio ni perdre d'étoiles au test de rendu.

## Fonctions utiles à l'enquête

- Ajouter au lecteur un diagnostic facultatif exportable avec version, instant, ratio, retards et disponibilité
  du terrain. Un signalement de disparition d'un point lumineux serait alors plus facile à reproduire.
- Proposer deux vues synchronisées au même instant et au même champ pour comparer deux hypothèses
  d'identification. Commencer par une paire d'images fixes, avec les paramètres divergents et leurs sources,
  pour éviter de doubler le coût de la lecture.

## Continuité du terrain en déplacement

Les mesures ci-dessus précèdent la correction de continuité. Sur Socorro, le choix de la zone la plus proche
changeait de grille de relief et de photographie lors du passage à mi-distance entre deux centres.
Parmi les huit zones archivées de 900 m de rayon, une zone maintient toutes les positions clés à moins
de 562 m de son centre. Le lecteur choisit désormais celle qui minimise la distance maximale au trajet,
à condition de rester dans les deux tiers du rayon. Le choix est mémorisé par trajet. Le relief et les
réseaux se déplacent ensemble par rapport à l'observateur. La couverture lointaine reste centrée sur la
zone choisie et sa portée varie donc selon la direction du regard.

Vérification Chrome par sauts à 0, 3,8, 4,2, 10,8, 11,2, 45, 77, 120 puis 4 s. Même maillage aux neuf
positions, aucun fondu observé.

### Trajets traversant plusieurs zones

`RollingTerrain` recale la nouvelle grille sur la précédente par translations entières de cellules.
Les sommets communs gardent leur altitude absolue et les triangles leur diagonale. Les bandes entrantes
sont échantillonnées sur le nouveau relief. Les coordonnées de la photographie sont recalculées selon
son emprise Mercator. Le bord lointain suit le regard en translation sur les longs trajets, avec une
marge pour le déplacement entre deux constructions. Les routes sont de nouveau posées sur ce relief.
Le mécanisme s'applique aux sources en direct et aux archives. Il reste une construction et un chargement
par zone. Une photo différente ou une modification du réseau routier entre deux sources peut rester visible.

Sur Silly-le-Long, Chrome a enregistré 22 changements de maillage sans fondu en parcourant les 204 s
par pas de 6 s. Une seconde vérification en lecture continue sur les 20 premières secondes a comparé
les hauteurs juste avant et après remplacement du terrain à pose constante. Contrôle avec puis sans
`RollingTerrain.join` (désactivé dans le navigateur), un passage par configuration, cinq raccords vers
2,1 / 6,1 / 10,1 / 14,4 / 19,1 s. Les instants exacts dépendent de la livraison des données.

| Écart absolu maximal aux raccords | Grille indépendante | Grille commune |
|---|---:|---:|
| Hauteur caméra | 18,39 mm | 0,021 mm |
| Relief sur six points | 173,15 mm | 0,091 mm |
| Nombre de fondus | 5 | 0 |

Les points contrôlés en mètres (x, z) sont (0, 0), (1, 1), (−1, −1), (0, −30), (50, −100) et (100, −200).
Ces valeurs mesurent la continuité numérique du relief, sans préjuger de la précision géographique des
relevés ni de la cadence des images. Les tests automatisés couvrent aussi 4,8 km de déplacement,
un retour en arrière, un virage et des altitudes de référence différentes.

Le fondu de secours demeure pour les grilles incompatibles, les vols et certains grands sauts de lecture.
Un déplacement sans recouvrement réinitialise le terrain. Le prochain travail de performance serait
de réutiliser les données de texture et de préparer les bandes entrantes avant la limite de reconstruction.

## Contrôle après optimisation des shaders et de la carte

Le README demandait déjà une mesure avant et après chaque modification du rendu. La règle est reprise
dans [AGENTS.md](../AGENTS.md). Le nouveau [script de lecture](../scripts/perf/playback.mjs) compare
plusieurs versions à ratio imposé. Le [protocole](performance.md) précise les variables, les mesures et leurs limites.

### Blocage de Socorro à 11,6 s

La trace des clés de compilation de Three.js montre 28 nouveaux programmes à 11,64 s. Sur les matériaux
Lambert et physiques, le nombre de lumières directionnelles passe de deux à quatre et celui des ombres
directionnelles de une à deux. Le premier météore utilise la réserve de lumières lointaines. Sa création
en pleine lecture force de nouvelles variantes des programmes de la scène. Lorsque la liste des météores
est non vide, le moteur réserve désormais ces lumières à intensité nulle avant le premier rendu, puis
n'actualise leur ombre que lorsqu'elles servent après l'initialisation de la texture.

Sur deux passages de 15 s par configuration en ordre inversé, après correction du terrain, les plus
longs intervalles de Socorro passent de 384 et 354 ms à 49 et 25 ms. Un premier lancement avec
réservation a pris 10,05 s, suivi de 2,26 s sur le second passage. Les chronos de démarrage dépendent
fortement du cache du pilote et doivent rester dans le contrôle.

### Matériaux du terrain et jalons de la carte

Après le premier rendu, une mise à jour du terrain ou de ses réseaux prépare les matériaux des groupes
modifiés pour la cible hors écran. L'éclairage vient de la scène entière. Une demande de préparation
complète reste prioritaire. Sur Silly-le-Long, le cumul des quatre attentes de préparation en lecture
passe de 237 à 123 ms dans la série comparative. Ce temps inclut les attentes asynchrones.

La carte garde une couche transparente des jalons et leurs zones cliquables. Elle est recalculée après
un déplacement de la carte, un changement de dimensions, de texte, de coordonnées, de temps ou de jalon
actif. À Socorro, sur deux versions différant par ce cache, le temps moyen de soumission du dessin des
jalons passe de 0,645 à 0,010 ms par appel. Il ne comprend pas le travail différé de la carte graphique.

### Diagnostic facultatif du lecteur

Dans « À propos », choisir « Mesurer la fluidité », lire le passage, puis « Arrêter et télécharger le
diagnostic ». L'export est local et limité aux 3 600 derniers relevés. Un premier export de 691 images a
montré un intervalle de 411 ms dans la trace du moteur pendant les manipulations du panneau.
Sur une nouvelle série de 13 s à Socorro, l'enregistrement seul atteint 59,9 rendus/s avec un maximum de
34 ms. L'ouverture du panneau sans diagnostic sur la version précédente atteint 74 ms, contre 62 ms
avec diagnostic sur la nouvelle. Le premier blocage n'a pas été reproduit. Ces essais ne permettent
pas de l'attribuer au diagnostic.

### Comparaison finale avec la révision 1a1ff6ff

Chrome sans interface relancé séparément pour chaque version sur Apple M3 Pro, Socorro puis Silly,
15 premières secondes, scène 1 000 × 600 CSS, DPR 2, ratio de rendu imposé à 1,5. Aucun test ni build
simultané. Terrain chargé dans les quatre cas, aucune erreur de page relevée. Les captures à 12 s
montrent les mêmes éléments de la scène et la carte, avec des différences de relief attendues après
le recalage. Un passage final par configuration, en complément des séries intermédiaires.

| Scène et version | Premier rendu animé | Rendus/s | 95e centile | Maximum | Intervalles > 50 ms |
|---|---:|---:|---:|---:|---:|
| Socorro avant | 2 945 ms | 56,89 | 21,4 ms | 482,5 ms | 3 |
| Socorro après | 2 455 ms | 60,04 | 21,6 ms | 24,5 ms | 0 |
| Silly avant | 2 213 ms | 28,57 | 50,2 ms | 245,2 ms | 22 |
| Silly après | 2 160 ms | 28,46 | 48,2 ms | 223,8 ms | 17 |

La cadence moyenne de Silly varie de −0,4 % sur ce passage. Dans la série précédente, sur le même
navigateur, les valeurs étaient de 28,95 avant et 28,93 après. Pas de baisse importante observée
sur ces configurations. Les pauses de Silly restent perceptibles. Pour les expliquer, mesurer séparément
la préparation du relief, le tracé des routes et le transfert de la photographie au GPU à chaque raccord.
Ces mesures ne couvrent ni les appareils mobiles ni les autres pilotes, et les lancements séparés ne
garantissent pas que le cache du pilote soit vide.

### Rectification concernant les bandes blanches de Silly

La comparaison précédente a manqué une anomalie commune aux deux versions. À 12 s, sur la RN2,
les lignes continues et les pointillés étaient absents des deux captures. Les chiffres précédents pour
Silly portent donc sur une route visible dans la photographie mais privée du réseau routier 3D.

La modification `e16d8212` a remplacé la demande du carré de terrain par celle du terrain visible
depuis l'œil. Une archive indexée sur le carré ne répond pas si la zone demandée en déborde.
Le décalage atteignait seulement quelques millimètres au départ. Le lecteur recevait zéro voie
à 0, 4, 12 et 20 s. Pour les archives routières, le lecteur demande désormais le carré enregistré et
applique la sélection des voies visibles au dessin. Les fournisseurs en direct gardent la requête
restreinte. Les quatre captures de contrôle montrent la ligne discontinue entre voies et les lignes
continues latérales. Ce marquage est reconstitué selon la largeur et le nombre de voies du relevé,
sans prétendre documenter la peinture exacte en 2015.

Deux passages par version sur les 15 premières secondes de Silly, ordre inversé, même protocole
à ratio 1,5. Avec le réseau rétabli, 29,27 et 28,50 rendus/s contre 28,12 et 30,64 sans le réseau.
Le maximum passe de 226 et 221 ms à 262 et 259 ms. La cadence moyenne varie peu, mais le surcoût
de 36 à 38 ms sur la plus longue pause se retrouve dans les deux essais. À profiler lors du prochain
travail sur le chargement des routes. Le test ajouté dans SceneRendererRoads vérifie la lecture de
l'archive en présence d'un décalage entre la voiture et le centre du terrain.

### Anticipation du prochain terrain

Le trajet enregistré donne une position prévue deux secondes plus tard. En lecture, au plus
une fois toutes les 200 ms du trajet, le moteur cherche le carré archivé qui couvre cette
position. Il prépare un seul remplacement à la fois, uniquement sur un relief de même rayon
et assez proche pour raccorder les maillages. Une zone couvrant déjà tout le trajet reste en
place. Le chargement à la demande continue de fonctionner pour les relevés sans index.

La préparation se fait hors de la scène affichée, sur le fil principal. Le moteur raccorde
le relief, pose les routes archivées et leurs marquages, construit les voies ferrées, charge la
texture et prépare les programmes WebGL. Entre rues, tronçons ou lots de géométrie, le moteur
rend la main après environ 5 ms. Cette durée reste indicative, une opération individuelle
peut la dépasser. La scène ne reprend que les groupes terminés au moment du raccord. La
position, le rayon et le maillage de départ doivent correspondre. Les données périmées
sont libérées, y compris si le décodage se termine après un saut dans la chronologie.

Sur Silly, le contrôle des cinq premiers raccords avec les voies ferrées fractionnées a
observé cinq installations de routes et cinq de rails préparés, sans fondu. Le saut de hauteur
de caméra maximal mesuré au remplacement est de 0,021 mm, celui du relief aux six points
échantillonnés de 0,119 mm. Cette mesure porte sur les hauteurs aux raccords. Elle ne
garantit pas la continuité de chaque détail de texture dans l'image.

### Cas témoin avec faisceau et déplacement court

Le laser de Meudon reste sur un seul terrain pendant les 89 premières secondes contrôlées
sur 90. Aucune préparation de terrain. En Chrome sans interface sur Apple M3 Pro, vue de
1 000 × 600, DPR 2 et ratio de rendu 1,5, on observe 59,43 soumissions/s, p95 de 28 ms,
huit intervalles supérieurs à 50 ms, maximum de 161,5 ms entre 15 et 20 s et second pic
de 121 ms entre 60 et 65 s. La cadence moyenne masque donc des saccades. La première
soumission a pris 2,44 s sur ce passage. Lors du premier essai court, le démarrage a pris
9,19 s, avec 5,92 s cumulées dans les lectures de journaux WebGL supérieures à 5 ms,
notamment pendant les reflets. L'essai suivant a démarré en 1,89 s. L'état du cache des
programmes graphiques peut varier entre essais. On ne peut attribuer cet écart à l'anticipation.

Sur Socorro, les deux versions restent à 59,9 et 60,0 soumissions/s sur les 15 premières
secondes, p95 de 20,9 ms dans les deux cas, aucun intervalle supérieur à 50 ms.

### Coût du relief et résultat à qualité constante

À Silly, le profil CPU attribuait 1,35 s sur 223 rendus au calcul du contact des
objets avec le sol. Le moteur réutilise maintenant les limites de la grille jusqu'au
changement de tampon de positions ou de version. Il lit les trois sommets du triangle
touché et évite le calcul de courbure marine si le point est déjà au-dessus du
niveau maximal de la mer. Le nombre d'échantillons par objet est conservé.

Silly, 15 s, deux passages en ordre inversé, mêmes conditions que Meudon. La référence
inclut les marquages rétablis. L'ensemble des changements comprend l'anticipation, la
construction fractionnée et les lectures du relief optimisées.

| Version | Premier rendu en lecture (ms) | Rendus/s | p95 (ms) | Maximum (ms) | Intervalles > 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Avant 1 | 2 201 | 28,63 | 45,9 | 269,0 | 13 |
| Après 1 | 2 895 | 31,41 | 48,1 | 65,3 | 16 |
| Avant 2 | 2 204 | 28,95 | 47,9 | 290,3 | 13 |
| Après 2 | 2 194 | 32,89 | 47,4 | 66,3 | 16 |

Le premier démarrage de la série est plus lent. La cadence moyenne gagne environ
12 % et le maximum baisse de 76 %, mais trois intervalles de plus par passage dépassent
50 ms. Les marquages restent visibles à 12 s. La résolution par défaut est inchangée.
Avant la dernière optimisation de grille, l'essai de diagnostic à ratio 1 donnait
28,03 rendus/s contre 29,42 et 29,51 au ratio 1,5. La baisse de définition n'apporte
pas de gain mesurable ici. Pour progresser vers 60 FPS, le profil identifie aussi
les tests d'occultation des halos par le décor (0,91 s sur les 223 rendus profilés).

### Rotation du véhicule pendant le déplacement

Le cap du regard évoluait progressivement, mais l'habitacle conservait son cap initial
jusqu'au prochain point de la trajectoire. Le cap d'un véhicule routier suit désormais
l'arc court entre deux caps explicites, comme la composante linéaire du regard.
L'orientation du regard reste indépendante. On peut toujours suivre un objet du regard
pendant un virage. Les autres types de décor conservent leur mode d'interpolation.

Sur les 20 premières secondes de Socorro, on relève à chaque dessin la direction de la
caméra et la rotation du groupe de la voiture. Dans une fenêtre de ±500 ms autour de 12 s
puis de 18 s, le plus grand pas angulaire de l'habitacle passe respectivement de 30° à
0,126° et de 30° à 0,151°. Celui de la caméra reste inférieur à 0,14°. Le témoin et la
version corrigée soumettent respectivement 60,05 et 60,03 rendus/s, avec un p95 de
20,6 et 20,3 ms, un maximum de 24,7 et 22,7 ms et un démarrage de 2,29 et 1,95 s.
Un passage par version, même définition que les essais précédents.

### Comparaison du lecteur publié sur Meudon

Module public SightingElement-BazncBeN.js de la version 0.246.1 et sources locales via
Vite. Même banc Chrome, mêmes archives locales, vue de 1 000 × 600, DPR 2, ratio 1,5,
24 premières secondes, ordre alterné. Ces essais isolent le moteur de la page complète.

| Essai | Production (rendus/s) | Local (rendus/s) | Intervalles > 50 ms en production | En local |
| --- | ---: | ---: | ---: | ---: |
| 1 | 59,93 | 59,89 | 0 | 0 |
| 2 | 52,74 | 50,69 | 72 | 101 |
| 3 | 50,85 | 56,06 | 82 | 31 |
| 4 | 43,49 | 44,89 | 135 | 154 |

La dispersion entre essais dépasse l'écart entre moteurs. Le cumul des intervalles
supérieurs à 50 ms est proche (289 et 286). Le maximum atteint 124 ms en production
et 97 ms localement. Les premiers dessins en lecture arrivent après 1,88 à 2,05 s
en production et 1,66 à 2,23 s en local. Aucun changement de terrain pendant ces essais.
La cause des ralentissements communs reste à déterminer.

### Objets répétés, occultations et reflets

Les deux scènes sollicitent beaucoup les arbres modélisés. On peut dessiner ensemble
les morceaux opaques de même géométrie, même matériau, mêmes couches et mêmes options
d'ombre. Les instances sont temporaires. Les objets individuels conservent leurs
transformations et restent accessibles pour la sélection et les tests de visibilité.
Au dessin échantillonné autour de 8 s, les appels à `renderBufferDirect` pendant
`renderOnce` passent de 2 409 à 926 sur Silly et de 1 176 à 360 sur Meudon. Ces nombres
incluent les ombres et le masque du ciel, hors actualisation séparée des reflets.
Les captures de contrôle à 12 s conservent la végétation, les marquages et le faisceau.

Sur Silly, le profil initial attribue environ 4 ms par image aux occultations des halos.
On écarte désormais un groupe entier si le rayon manque la sphère qui contient celles
de toutes ses parties. Chaque série de rayons recalcule ces limites après le déplacement.
Les objets dotés de tests particuliers suivent le chemin complet. Le placement au sol
réutilise le même accès à la grille pour toute l'emprise de chaque objet, en conservant
tous les échantillons. Les six faces des reflets partagent un calcul des matrices de la
scène. Le masque des nuages réutilise également les matrices de la passe précédente.

Comparaison avec le code local après la correction des virages. Chrome sans interface
sur Apple M3 Pro, vue 1 000 × 600, DPR 2, ratio imposé 1,5, mêmes données. Les durées
sont des écarts entre débuts de dessin. Les essais longs ont commencé par la version
optimisée. Les essais courts suivants dans le tableau ont commencé par le témoin.

| Scène et durée | Démarrage avant → après (ms) | Soumissions/s avant → après | p95 (ms) | Max (ms) | > 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silly 30 s | 1 496 → 1 622 | 50,35 → 58,82 | 28,7 → 24,9 | 47,8 → 44,2 | 0 → 0 |
| Silly 13 s | 1 864 → 1 494 | 46,39 → 57,35 | 31,2 → 26,6 | 42,3 → 37,8 | 0 → 0 |
| Meudon 89 s | 1 460 → 1 533 | 60,01 → 60,01 | 24,5 → 23,6 | 30,5 → 29,7 | 0 → 0 |
| Meudon 13 s | 1 337 → 1 389 | 60,04 → 59,71 | 24,8 → 24,0 | 40,3 → 57,3 | 0 → 1 |

Sept terrains de remplacement sur les deux passages de 30 s à Silly. Sur Meudon,
les pointes précédemment observées ne se reproduisent pas systématiquement, même sur le
témoin. Les mesures instrumentées sur 89 s montrent des lectures WebGL via
`getBufferSubData` pouvant occuper le fil principal jusqu'à 20 ms avant et 14 ms après.
Elles restent à surveiller. Ce test ne permet pas de leur attribuer toutes les saccades.

### Saturation en grande définition et vérification finale

En agrandissant la fenêtre on reproduit les à-coups de Meudon. Sur un essai à 1 512 × 900
pixels CSS avec ratio 2, 175 ms sur un intervalle de 192 ms ont été passées dans
`getBufferSubData`. Le rendu de plusieurs images d'avance peut peser sur une opération
aussi petite que la lecture de la lumière. Une barrière WebGL par image limite à deux
les images soumises encore en attente pendant la lecture. Le test ne bloque pas le fil
principal. Si les deux images sont en cours, la scène reste à dessiner à la prochaine
occasion avec la position courante. Une seule image en vol ramenait Meudon à 18,8
soumissions/s et trois laissaient des pics de 123 ms. Les captures, la pause et
l'export ne passent pas par cette limitation.

La couche des étoiles garde les quatre échantillons par pixel. Les points et les
rubans ont déjà leur masque d'occultation et ne testent pas la profondeur dans cette
couche. Elle se dispense donc du tampon de profondeur et de la copie des pixels
vides juste après effacement. Le dessin qui suit immédiatement effectue déjà la copie
des échantillons vers la texture finale. La protection des couches qui peuvent rester
vides est conservée. Le cache astronomique de SceneElement est inchangé.

Dernier contrôle, 15 s par scène et par version. Même témoin local que ci-dessus.
Le premier format utilise un ratio fixe de 1,5, le second de 2. Ordre inversé pour
le second format. Les temps sont exprimés en ms et les dimensions en pixels CSS.

| Scène | Démarrage avant → après | Soumissions/s | p95 | Max | > 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silly 1 000 × 600 | 1 669 → 1 448 | 50,96 → 57,57 | 27,7 → 25,7 | 42,8 → 41,1 | 0 → 0 |
| Meudon 1 000 × 600 | 1 391 → 1 346 | 60,03 → 59,85 | 24,6 → 23,5 | 40,0 → 55,8 | 0 → 1 |
| Silly 1 512 × 900 | 1 536 → 1 585 | 32,61 → 32,78 | 75,1 → 53,7 | 106,9 → 70,3 | 67 → 43 |
| Meudon 1 512 × 900 | 1 411 → 1 520 | 26,98 → 27,48 | 148,0 → 69,8 | 162,8 → 81,7 | 79 → 49 |

À la plus grande taille, le maximum de la lecture WebGL passe de 150 à 61 ms sur
Meudon et de 60 à 30 ms sur Silly. Les deux versions atteignent des cadences moyennes
similaires à cette taille. Des variations persistent. Le rendu à 60 images par seconde
n'est pas acquis. Les captures de contrôle sur la vue de 1 000 × 600 à 12 s ne montrent
pas de perte de détail perceptible. Elles ne prouvent pas l'identité de chaque pixel.

Le relevé direct des dimensions WebGL donne 1 500 × 844 et 3 024 × 1 702 pixels utiles.
La vue 3D occupe la partie 16/9 de la fenêtre. Un contrôle du champ stellaire sur les
huit premières secondes de Silly compte dans les deux versions deux appels à
`buildStars` à l'ouverture, puis cinq en lecture, avec 862 étoiles dans chaque
reconstruction pendant la lecture. Le témoin a soumis 373 dessins et la version
optimisée 438. Les dessins supplémentaires réutilisent donc les données préparées.
