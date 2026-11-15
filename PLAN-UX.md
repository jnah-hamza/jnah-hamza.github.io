# Audit UX et plan de corrections

Audit fait en lisant le code et avec des mesures automatiques (Playwright, 1440 px et 390 px) :
zones tactiles, contrastes WCAG, ordre de tabulation, textes alternatifs, longueur de page, débordements.

Légende : **B** bloquant · **I** important · **F** finition. Tout ce qui est listé ici est corrigé sur la branche.

## Ce qui allait déjà bien
- Aucune image sans texte alternatif, aucun débordement horizontal, aucune erreur JavaScript.
- Hiérarchie de l'accueil : nom, statut et recherche de stage lisibles sans défiler.
- « Réduire les animations » déjà respecté dans les grandes lignes, lien d'évitement présent.

## Global
| | Problème | Correction |
|---|---|---|
| I | Six écouteurs de défilement séparés, chacun mesurant la page : risque de saccades | Un seul ordonnanceur par image (`HJ.onFrame`) : toutes les lectures, puis toutes les écritures |
| I | Animations qui repeignent (ombres animées, tailles animées) | Uniquement `transform` et `opacity` ; les halos passent par un pseudo-élément dont on anime l'opacité |
| I | Des dizaines de durées différentes (0,2 s à 2,4 s) | Jetons uniques : 200 ms (micro), 500 ms (apparition), 600 ms (lent), 3 courbes nommées, décalage de 60 ms |
| I | Feuille de style de 174 Ko dont environ 50 Ko de règles mortes | Purge automatique vérifiée contre le HTML et le JS |
| I | Menu : aucune indication de la section en cours (visibilité de l'état) | Section active soulignée + fine barre de progression |
| I | Page très longue (29 000 px sur téléphone) à cause des zones épinglées | Zones épinglées raccourcies (enveloppe, globe) |
| I | Zones tactiles sous 44 px : FR/EN (40), points du globe (31), « Copier » (40), liens de contact (28), pied de page (22) | Toutes portées à 44 px minimum |
| I | Contrastes insuffisants : pastille AIESEC (3,98), numéro de la carte Créativité (3,71) | Couleurs corrigées (≥ 4,5) |
| F | Bouton « retour » du téléphone : quitte le site au lieu de fermer la fenêtre ouverte | La pop-up projet et la visionneuse se ferment avec « retour » |
| F | Fonds des grandes ouvertures (1600 px) chargés dès l'arrivée | Chargement différé |
| F | Three.js (≈ 1 Mo) chargé pour l'intro, même sur téléphone | Intro légère en CSS sur téléphone et connexion lente |

## Accueil
| | Problème | Correction |
|---|---|---|
| I | Trois boutons de même poids sous le badge | Un seul bouton principal (« Voir mes projets »), CV et portfolio en secondaire |
| F | Timecode « REC » mis à jour 25 fois par seconde même hors écran | Arrêté quand l'accueil n'est plus visible |
| F | Poignée du nom : 40 px de large | 44 px, toujours utilisable au clavier (flèches) |

## Hello, formation, expériences
| | Problème | Correction |
|---|---|---|
| F | Étiquette « Permis B » non traduite pour les lecteurs d'écran | Traduite |
| F | Frise des expériences recalculée à chaque défilement | Passe par l'ordonnanceur commun |

## Jobs étudiants
| | Problème | Correction |
|---|---|---|
| I | Trois cartes sur deux colonnes : un trou à droite | Trois colonnes sur ordinateur |

## Projets (enveloppe et pop-ups)
| | Problème | Correction |
|---|---|---|
| B | Fermer puis rouvrir vite une pop-up : pop-up vide et page bloquée (minuterie de fermeture non annulée). C'est le bug « les cartes ne s'ouvrent pas toujours » | Minuterie annulée, état remis à zéro |
| B | Au clavier, les cartes sont inatteignables tant que l'enveloppe est fermée | Bouton « Ouvrir l'enveloppe » (clavier et souris) qui va directement aux cartes |
| B | L'enveloppe animait largeur et hauteur des cartes (recalcul de mise en page à chaque image) | Réécriture : cartes à taille finale, animées uniquement par `transform` |
| I | Reflet des cartes animé par un dégradé repeint | Reflet déplacé par `transform`, halo par `opacity` |
| I | Zone épinglée trop longue (420 vh) | 300 vh |

## Vidéographie
| | Problème | Correction |
|---|---|---|
| F | Grain animé même hors écran | Mis en pause hors écran |

## Photographie (globe)
| | Problème | Correction |
|---|---|---|
| B | Molette captée par le globe (déjà corrigé), vérifié de nouveau curseur au centre | Test de défilement complet ajouté |
| I | Le globe redessinait 60 fois par seconde même immobile | Rendu seulement quand la caméra ou les étiquettes changent |
| I | Zone épinglée longue (310 vh, 190 vh sur téléphone) | 250 vh et 150 vh |

## Parascolaire
| | Problème | Correction |
|---|---|---|
| I | Bandes photo : les copies servant à la boucle étaient atteignables au clavier (34 arrêts de tabulation dans la section) | Copies retirées de la tabulation et masquées aux lecteurs d'écran |
| I | Bandes photo animées en permanence, même hors écran, et relancées à chaque changement de langue | Une seule boucle, en pause hors écran |

## Contact
| | Problème | Correction |
|---|---|---|
| B | Sans identifiant Formspree, le recruteur écrit son message puis reçoit une erreur | Sans identifiant, « Envoyer » ouvre sa messagerie avec le message déjà rédigé |
| F | Liens de contact de 28 px de haut | 44 px |

## Exceptions assumées
- Le surlignage « marqueur » anime `background-size` : c'est la seule façon de suivre un texte sur plusieurs lignes ; la zone repeinte est minuscule et l'animation ne joue qu'une fois.
- Les tracés manuscrits (signature, flèches) animent `stroke-dashoffset`, limité à de petits SVG.
