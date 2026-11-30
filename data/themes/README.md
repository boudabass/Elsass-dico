# Classement par thème

Le classement de chaque mot français par thème. Trois étapes, toutes rejouables
depuis le dépôt :

1. `a-classer.jsonl` : la liste de référence, 24 646 lemmes mot, expression ou
   proverbe, hors insultes, tirée des attestations par `scripts/lister-lemmes-themes.mts`.
   **Ne pas la modifier à la main** : le numéro d'une ligne (1 à 24 646) désigne
   un mot dans les lots.
2. `classement/lot-NNNN.tsv` : le classement de l'IA, par lots de 1 000 lignes.
   Une ligne par mot : `numéro<TAB>thèmes`, où `thèmes` est `-` (aucun) ou une
   ou deux clés séparées par une virgule, de la liste ci-dessous.
3. `ia.jsonl` : le fichier fabriqué par `scripts/fabriquer-ia-themes.py` à partir
   des lots et du pilote corrigé. C'est lui que lit `scripts/importer-themes.mts`.

## Les 19 thèmes (numéros du lot)

| Clé | Thème |
|---|---|
| 1 | Animaux |
| 2 | Argent et commerce |
| 3 | Armée |
| 4 | Caractère et sentiments |
| 5 | Corps et santé |
| 6 | Cuisine et nourriture |
| 7 | École |
| 8 | Famille et gens |
| 9 | Ferme et campagne |
| 10 | Religion et fêtes |
| 11 | Maison et objets |
| 12 | Métiers et travail |
| 13 | Nature et météo |
| 14 | Nombres |
| 15 | Plantes et jardin |
| 16 | Sport et loisirs |
| 17 | Temps et calendrier |
| 18 | Transport |
| 19 | Vêtements |

## Règles

- **Le français seul, et son contexte.** L'IA lit le mot français et le champ
  `contexte` (un domaine comme « Chimie » ou « Nosologie », ou un article). Elle
  ne lit jamais une forme alsacienne et n'écrit jamais d'alsacien (règle n° 1).
- **Dans le doute, aucun thème (`-`).** Le doute est réservé aux vrais conflits
  de sens. Un mot qui pourrait aller dans deux thèmes sans qu'on sache lequel
  reste sans thème.
- **Au plus deux thèmes**, et seulement s'ils s'imposent les deux.
- **Le sens courant, pas le mot.** « à votre santé » est un toast, pas « Corps
  et santé » ; « gangster » n'est pas « Famille et gens ».
- **Une insulte ne prend jamais de thème** : elle a son filtre. Elles sont déjà
  exclues de `a-classer.jsonl`.
- **Ni village ni prénom** : déjà exclus.
- **Un mot abstrait** n'a un thème que s'il en est le cœur (« consolation » :
  Caractère et sentiments ; « maintien », « largage » : aucun).

## Pilote

`documentation/themes-pilote/pilote-themes-v2.csv` (300 lemmes, passe 2) est repris
tel quel, avec ses six corrections (voir `documentation/themes-pilote/README.md`).
Ses lignes priment sur les lots quand elles retrouvent un lemme de `a-classer.jsonl`.

## Avancement

Chaque lot porte son plage de numéros dans son nom. Un lot complet a toutes ses
lignes, de `N` à `N+999`. Ce qui n'est pas encore classé n'a pas de fichier.
