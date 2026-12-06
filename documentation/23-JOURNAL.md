# Journal du projet (11/09/2026 → 06/10/2026)

> Ancien contenu intégral de `CLAUDE.md`, déplacé tel quel le 07/10/2026 parce que
> ce fichier, rechargé à chaque session, dépassait 2 900 lignes. Rien n'a été
> réécrit ni retiré. `CLAUDE.md` garde les règles, l'état actuel et les pièges ;
> ce journal garde le détail daté de chaque décision et de chaque incident.

# Elsass Dico

Traducteur français/alsacien, publié sur elsass-dico.theelsassisch.com, adossé à la
marque The Elsassisch. La crédibilité linguistique est critique : du faux
alsacien publié sous cette marque serait un vrai problème.

## Règles non négociables sur les données

1. Aucune traduction générée par un LLM. Jamais. Une entrée inventée est pire
   que pas d'entrée.
2. Le recoupement se déclare, il ne se cache pas. La base se construit par
   recoupement : un équivalent attesté dans plusieurs sources indépendantes est
   retenu, puis réécrit en Orthal. Divergence entre sources = entrée marquée
   pour arbitrage manuel. **Révisée le 02/09/2026** (cf. « Modèle de confiance
   à trois niveaux ») : une entrée peut être publiée à partir d'une source
   unique **à condition d'afficher son niveau de confiance** — 1 source =
   rouge (gris depuis le 28/09/2026), 2 = jaune, 3 et plus = vert. Le seuil binaire « 2 sources ou rien »
   est remplacé par cette déclaration visible. Ce qui reste interdit :
   présenter une entrée à 1 source comme si elle était recoupée. L'exception du
   07/08/2026 (publication depuis une contribution unique de locuteur) est
   absorbée par ce modèle.
3. Chaque entrée porte un champ sources et un nombre d'attestations, qui sert
   de score de confiance.
4. Rien ne passe en production sans validation humaine. Statut "à valider" par
   défaut.

## Doctrine éditoriale

- Référence orthographique : ORTHAL 2023 (association AGATE). C'est un système
  de graphie, pas un dictionnaire. Il s'applique en sortie, il ne traduit rien.
- Alsacien unifié : règle "Premier est Roi", la traduction canonique est à
  l'index 0 du tableau JSONB.
- Homonymes séparés en entrées distinctes via le champ contexte.
- Variantes Bas-Rhin / Haut-Rhin conservées quand elles diffèrent.



## Refonte : la carte des parlers (décision de John, 11/09/2026)

**Le projet change de doctrine. La cible complète est dans
`documentation/20-REFONTE-CARTE-DES-PARLERS.md`, l'état d'avancement et la reprise
dans `documentation/21-REPRISE.md`.** Tout ce qui précède dans ce fichier reste
vrai comme histoire, mais la section « Doctrine éditoriale » et la règle 2 sont
remplacées par ce qui suit.

**Le constat qui l'a provoquée** : 27 179 attestations, cinq campagnes, quatre mois
d'arbitrage — et **338 entrées publiées, dont 331 toponymes**. Un annuaire de
communes, pas un traducteur. Le goulot n'était pas la donnée, c'était d'exiger
qu'on désigne *une* forme juste dans une langue qui n'en a pas. `Riaschpa` contre
`Rieschbi`, appelé « divergence à trancher » pendant des semaines : ce sont deux
villages, et c'est l'information la plus intéressante de la base.

- **Plus de forme canonique.** Toutes les variantes coexistent, portées par leurs
  sources écrites et par les **villages** qui les revendiquent. La carte devient
  l'écran central. « Premier est Roi » et l'index 0 disparaissent.
- **Un vote = un village.** Le bouton `+` sur une variante y attache le village du
  membre. Jamais de vote contre. Le village se **choisit dans une liste**, ne se
  détecte jamais — et le mot « géolocalisation » ne paraît nulle part dans l'UI.
- **La règle 2 (recoupement obligatoire) disparaît**, remplacée par l'affichage du
  nombre de sources **et** de villages. Les règles 1 (rien d'inventé), 3 (sources
  déclarées) et 4 (validation humaine, devenue modération) survivent — et la
  règle 1 devient plus facile à tenir : on n'arbitre plus, donc on ne réécrit plus.
- **Modèle** : `Commune` / `Lemme` / `Variante` / `Temoignage`. `attestations`
  survit **intacte, en archive lecture seule** ; un script rejouable en dérive les
  variantes. Différence essentielle avec `attestations → entrees` : la dérivation
  est automatique et exhaustive, sans décision humaine par mot.
- **Supprimé** : `entrees`, `entree_attestations`, `attestation_votes`,
  `propositions_orthal`, `automates`, les 25 RPC, `/admin/arbitrage`,
  `/contributions`, et tout `@supabase/*`.
- **Stack** : Postgres + Prisma, Supabase sort (~8 conteneurs pour PostgREST, un
  peu de RLS et un Studio, sur un VPS qui sature). `prisma migrate deploy` au
  démarrage du conteneur tue la classe de bugs « migration oubliée dans le SQL
  Editor » qui a frappé trois fois.
- **Accès** : compte obligatoire, création renvoyée vers le portail Odoo. Deux
  rôles, membre et admin — tout membre contribue. Public : une home de présentation
  plus **une page par village et par prénom**, générées statiquement.
- **Référentiel** : 67 + 68 + **tout le 57**, 1 605 communes, déjà produit dans
  `data/communes/`. `aireLinguistique` reste **nulle pour la Moselle** — aucune
  liste officielle des communes germanophones du 57 n'existe, et tracer cette
  limite nous-mêmes fabriquerait une donnée que personne n'a établie.
- **ORTHAL devient secondaire** comme arbitre, mais `documentation/orthal/` reste :
  sans elle on lit `Barr`/`Bàrr` comme deux graphies d'un même son, alors que
  l'accent note un /a/ sombre. C'est la clé de lecture de la carte.
- **Livraison** : socle technique d'abord, tout sur `dev`, puis une PR qui remplace
  `main`. Le gameplay est reporté.

**Les articles Odoo 882, 883 et 884 sont périmés** par cette décision et restent à
réécrire. En attendant, le document 20 fait foi sur la cible — exception assumée à
la règle « ce dossier ne fait autorité sur rien », expliquée dans
`documentation/README.md`.


## Socle de la refonte posé, base chargée (12/09/2026)

**L'étape 1 du doc 20 est faite, et le dictionnaire dérivé est en base.**
27 179 attestations → **25 864 lemmes, 41 646 variantes, 42 135 témoignages**,
sans une seule décision humaine. Détail et commandes dans `21-REPRISE.md`.

Ce que le dictionnaire rend, sur les mots qui servaient d'exemple à son échec :
`bonjour` → `buschur` / `güata Tàg` / `göte Tàij` / `grias di wohl` ;
`salaire` → `Lohn` et non `d'r lohn`. « Un visiteur tapant *bonjour* ne trouve
rien » revenait depuis le 02/09.

- **Prisma 7 sur Postgres 18**, et **`prisma migrate deploy` au démarrage du
  conteneur** (`docker-entrypoint.sh`), qui refuse de monter si une migration
  échoue. Un conteneur qui ne démarre pas se voit ; une app qui répond 200 sur un
  schéma en retard, non — c'est ce qui a coûté trois incidents.
- **Quatre pièges d'outillage**, tous rencontrés : `npm` est cassé sur ce dépôt
  (c'est du pnpm) ; `prisma@latest` sert une release candidate, le tag `prev`
  porte la stable ; pnpm 11 exige une décision explicite par script
  d'installation ; et `prisma generate` tourne au build d'image, **où
  `DATABASE_URL` n'existe pas exprès** — `env()` dans `prisma.config.ts` y
  ferait échouer le build entier.

### La source de vérité est le dépôt, plus la base

**Décision de John** : repartir de données vierges, que quatre mois d'anciennes
décisions n'ont pas altérées. La base se reconstruit des JSONL des parseurs
versionnés ; Supabase sort du chemin.

Une seule altération décisionnelle s'était glissée dans les JSONL, et le parseur
la nommait lui-même : « contexte est remplacé […] dans `candidats_arbitrage()`,
qui groupe sur (français normalisé, contexte) ». 349 contextes de
`wiktionnaire_fr` recopiés de `culture_alsace` pour que l'ancienne file
d'arbitrage fasse se rencontrer les candidats. **Annulée par la PR #44.** Tout le
reste de l'historique est de la correction de fidélité, et a été gardé.

- **Un toponyme EST une commune** : le lemme s'indexe par sa commune, pas par
  (français, contexte). `Roeschwoog` et `Rœschwoog` portent leurs deux formes sur
  la même fiche. C'est ce qui rend la recontextualisation inutile pour de bon.
- Trois choses vivaient en base et pas dans le dépôt, **reconstruites par du code
  et jamais réinventées** : la décomposition de l'article (8 886, le chiffre
  exact de la migration SQL), les 390 coquilles connues (même répartition
  323/37/30), et l'exclusion des trois fiches de sources écartées.
- **Le rapport imprimé d'un parseur plafonne**, ici à 80 anomalies : on rappelle
  `parse_page()` lettre par lettre plutôt que de lire sa sortie. Même piège que
  les compteurs « 50+ » de l'ancienne file.

### Le déterminisme tenait à l'ordre des UUID

Trouvé en comparant la base de production à la base locale : **8 881 variantes à
article ici, 8 882 là-bas**, mêmes données et même code. La dérivation lisait les
attestations par `id`, or les UUID sont tirés au hasard à l'import — quand deux
attestations écrivent la même forme, celle qui créait la variante changeait d'un
chargement à l'autre.

Un écart d'une unité qu'on pouvait mettre sur le compte du bruit. C'était une
faille de la promesse « rejouable = même résultat », qui ne tenait que tant qu'on
ne rechargeait pas l'archive. Corrigé par un ordre stable **et** par une règle
qui ne dépend d'aucun ordre (à forme égale, la variante porteuse de l'article
l'emporte), puis vérifié sur une base entièrement neuve.

**Deux bases valent mieux qu'une** : sans le double chargement, le défaut restait
invisible. C'est « recompter en base » appliqué à deux bases.

### La carte ne dépend d'aucun service extérieur

**Décision de John** : *« il faut notre propre carte, le projet ne doit dépendre
d'aucun outil extérieur »*. Une carte à tuiles demande son fond à un serveur
tiers à chaque consultation. Deux fonds instruits puis écartés le même jour : les
tuiles d'OSM (blocage « sans préavis » prévu par leur politique) et la
Géoplateforme de l'IGN (meilleure, mais service tiers quand même).

Une distinction a permis de ne pas tout réécrire : un **service** répond à chaque
consultation et nous échappe ; une **bibliothèque** est du code dans notre
bundle ; des **données** téléchargées une fois et versionnées sont à nous.
Leaflet est donc gardé — sans `tileLayer`, il n'émet aucune requête.

- Le fond est `public/carte/contours.topojson`, produit par
  `scripts/communes/generer-contours.js` : **401 Ko, ~97 Ko compressés**. Une
  seule tuile en pèse 34, et une carte à tuiles en recharge à chaque
  déplacement — **l'autonomie est ici plus légère que la dépendance**.
- Le doc 20 écartait cette piste d'avance (« plusieurs Mo, indéfendable en
  mobile-first ») : **mesuré, c'était faux**. 1,6 Mo en GeoJSON brut, et le
  format adapté à un maillage divise encore par quatre.
- 4 contours au millésime 2018 désignaient des communes fusionnées depuis :
  écartés, sinon la carte dessinerait des frontières qui n'existent plus. Le
  script **échoue** si une commune du référentiel n'a pas de contour — un trou
  dans le fond, ça ne se découvre pas à l'écran.
- **Vérifié sur l'artefact servi** : aucun chunk de `/carte` ne contient
  `geopf.fr`, `tile.openstreetmap`, `mapbox`, `maptiler` ni `cartocdn`.

**L'attribution a quitté la carte, pas le projet.** Le texte de la Licence
Ouverte demande la source et son millésime **sans imposer d'emplacement** — il
accepte même un simple renvoi par URL. La mention vit sur `/sources`. Elle n'est
pas facultative : c'est la seule contrepartie d'une licence qui donne par
ailleurs l'usage commercial, mondial, illimité et gratuit, et le projet a écarté
trois sources lexicales sur cette question en campagne 5.

### Deux décisions de simplification

- **On s'en tient aux communes actuelles.** 249 noms de toponymes ne joignent
  aucune commune — 57 fusionnées depuis la source, des noms mal orthographiés par
  le site de 2006, des villes étrangères, des hameaux. Les 57 étaient
  récupérables, mais les faire entrer supposait de décider quoi afficher pour un
  village qui n'est plus une commune. **Complexité refusée**, la source
  officielle INSEE fait foi.
- **Le dump de Supabase est abandonné.** Il ne protégeait plus que ce qui
  n'existait qu'en base — entrées arbitrées, comptes, votes — et qui n'a plus
  d'intérêt.

## Session autonome, Supabase sorti du code (13/09/2026)

**Étape 2 du doc 20 faite.** Le middleware ne fait plus aucun appel réseau, et
`@supabase/*` ne figure plus dans `package.json`.

- **Deux jetons signés avec `jose`.** `ed_session` (30 min) porte l'identité et
  le rôle ; `ed_refresh` (30 jours) ne porte **que** l'identifiant. Le rôle est
  absent du jeton long exprès : recopié de renouvellement en renouvellement, une
  promotion faite dans `/admin` n'atteindrait jamais un membre déjà connecté. Il
  est relu en base par `/api/session/refresh` — une requête par demi-heure et
  par membre actif, contre une par page vue avec `supabase.auth.getUser()`.
- **Une revendication `typ` signée** sépare les deux jetons. Sans elle, un jeton
  de renouvellement passerait pour une session : il n'a pas de rôle, et un rôle
  absent lu comme « membre » serait une rétrogradation silencieuse — ou une
  escalade si le défaut penchait de l'autre côté.
- **`SESSION_SECRET` absente fait échouer bruyamment.** La lecture de la clé est
  hors du `try` : avalée, elle déconnecterait tout le monde pendant que le site
  répond 200 — le mode de panne exact des trois incidents de migration.
- **La barrière d'admin n'a pas bougé de couche** : `adminExige()` relit le rôle
  en base. Le middleware reste un confort de navigation, comme il l'a toujours
  été.
- **Le premier admin s'amorce à la main** (`scripts/promouvoir-admin.mts`), après
  une première connexion — c'est elle qui crée le membre. Un `ADMIN_EMAIL`
  d'environnement aurait rendu quelqu'un admin par configuration, donc en
  silence et réversiblement au prochain déploiement.

**Trois gestes d'administration disparaissent, et aucun n'est à réintroduire** :
inviter et générer un lien de réinitialisation (Odoo est l'autorité sur les
comptes, et il n'y a pas de SMTP côté dico), et **supprimer un membre** — ses
témoignages sont en cascade, l'effacer effacerait des villages que personne
d'autre ne porte. Les trois rôles deviennent deux : le rôle intermédiaire
n'avait de sens que tant que contribuer demandait une habilitation.

**Les écrans de lecture passent sur Prisma**, des 338 entrées arbitrées aux
25 864 lemmes. La fiche perd la couronne « Canonique » et montre, pour *chaque*
forme, ses sources écrites et ses villages dans deux blocs distincts ;
`BadgeConfiance` rend deux pastilles et jamais un total. Migration
`20260912140000_recherche` : `unaccent` et `pg_trgm`. **`unaccent` vit dans la
recherche et nulle part ailleurs** — dans une clé d'identité il fusionnait
`sur`/`sûr` et `ville`/`Villé` (corrigé le 24/08).

**Vérifié sur l'artefact, pas sur la source** : le middleware compilé ne contient
ni `supabase`, ni `@prisma`, ni `pg` — seulement `HS256` et `SESSION_SECRET`.
Sans cookie, `/` et `/dictionnaire` répondent 307 vers `/login`. La requête réelle
de la recherche a été rejouée en base : `bonjour` rend ses quatre formes,
`Milhüsa` retrouve Mulhouse et ses sept formes, `epreuve` trouve `épreuve`.

**Non vérifié à l'écran, deux sessions de suite** : Chrome force `https://` sur le
serveur de dev, qui est en HTTP, et `next dev --experimental-https` bute sur
l'élévation de privilèges de mkcert. Le contrôle s'est fait en `curl` sur le HTML
rendu. La connexion Odoo bout en bout reste à faire par John — elle demande un
mot de passe.

**Deux limites vues et laissées telles quelles, parce qu'elles se disent** : un
lemme sur 25 864 est injoignable par le parcours A-Z (`(espèce de) tordu`,
verbatim de la source, que la recherche trouve), et les grandes lettres dépassent
le plafond de 200 — l'écran affiche « 200 premiers sur 3 006 » plutôt que de
laisser lire une page comme un total. **La seconde est résolue le 14/09/2026,
cf. plus bas** — la première reste ouverte, aucune plainte à son sujet.

## Fiches publiques village et prénom (13/09/2026)

**Début de l'étape 3 du doc 20** : `/village/[slug]` et `/prenom/[slug]`, les
seules pages publiques indexables (compte obligatoire partout ailleurs).
Générées statiquement (`generateStaticParams`). `/` reste pour l'instant la
recherche authentifiée — en faire la home de présentation publique déplace la
recherche ailleurs et touche `AppNavShell`, décision distincte non prise ici.

- **Un toponyme EST une commune** (doc 20) : `/village/[slug]` n'est pas un
  second modèle de données, c'est le lemme rattaché à la commune
  (`Lemme.communeId`, `@unique`) vu depuis l'autre bout. `chargerVillage()`
  (`src/lib/villages.ts`) délègue au même chargeur que la fiche authentifiée.
- **819 communes sur 1 605 ont une forme attestée** au 13/09/2026 — chiffre
  vérifié en base, qui corrige le 954 écrit dans le doc 20 avant le 12/09 (qui
  comptait des attestations, pas des communes rattachées). Seules elles sont
  pré-rendues ; les 786 autres restent joignables à la même URL, rendues à la
  demande, en `noindex` posé par la page — sans lien vers une contribution qui
  n'existe pas encore (étape 5), même règle que le « lien mort pire qu'une
  absence » déjà appliquée à la page de recherche.
- **131 prénoms attestés**, tous avec un slug : contrairement aux villages, un
  lemme `prenom` naît toujours d'une attestation, donc n'a pas d'état « sans
  forme » à gérer.
- **`chargerLemmeDetaille()` extrait de `chargerLemme()`** (`src/lib/lemmes.ts`,
  déplacé depuis `app/actions/recherche.ts`) : prend un sélecteur Prisma unique
  plutôt qu'un id, pour être appelé par id (`/entree/[id]`, authentifié) ou par
  slug (`/prenom/[slug]`, public). La fiche village s'y ajoute par `communeId`.
- **`CarteVariante` extrait en composant** (`src/components/carte-variante.tsx`)
  depuis `/entree/[id]` : trois écrans l'affichent maintenant, ce qui justifiait
  l'extraction — elle ne l'aurait pas fait pour un seul.

### `generateStaticParams` a besoin de la base au build — conflit avec la règle du 12/09

Trouvé en écrivant ces deux routes, avant tout `git push` : le commentaire du
`Dockerfile` du 12/09 dit « plus aucune variable de build, rien de sensible gravé
dans l'image » — `DATABASE_URL` y est strictement runtime. Mais
`generateStaticParams` tourne PENDANT `next build`, y compris dans le conteneur
Coolify, et ces deux routes ont besoin de lire la base à ce moment-là. Les deux
règles se contredisaient telles quelles.

**Essayé d'abord en secret BuildKit, pas une Build Variable** — choix fait pour
ne rien devoir à la règle du 12/09. `Dockerfile` : `RUN
--mount=type=secret,id=database_url`, censé monter la valeur en tmpfs pour la
seule durée de l'instruction `pnpm build` sans l'écrire dans aucune couche de
l'image. Échoue bruyamment si le secret manque, plutôt que de construire une
image aux deux routes silencieusement non pré-rendues.

**Confirmé non fonctionnel sur ce Coolify au premier déploiement `dev`
(13/09/2026, log lu par John)** : le build a échoué avec exactement le message
prévu — « Secret de build 'database_url' manquant » — donc Coolify ne relaie pas
de secret BuildKit à id libre ici. La discussion GitHub
coollabsio/coolify#5328, ouverte par un utilisateur et restée sans réponse,
avait raison d'en douter.

**Repli appliqué dans la foulée** : `ARG DATABASE_URL` classique dans le
`Dockerfile`, alimenté par une Build Variable Coolify — le mécanisme déjà
éprouvé sur ce projet pour les `NEXT_PUBLIC_SUPABASE_*` avant le 12/09.
Compromis assumé et documenté dans le `Dockerfile` : la valeur reste lisible
dans l'historique des couches du builder, mais cette image n'est jamais
poussée sur un registre public et l'étage final — seul livré — ne la copie
pas. **Reste à poser dans Coolify** : marquer `DATABASE_URL` disponible au
build sur `elsass-dico:dev`, puis rejouer le déploiement.

### Vérifié contre la vraie base, pas seulement par `tsc`

`tsc --noEmit` propre, mais un vrai `next build` local a échoué comme d'habitude
sur l'EPERM symlink du mode standalone Windows — **après** avoir affiché
« Generating static pages (963/963) », donc après avoir rendu les 819 + 131 pages
sans une seule erreur de requête. Le `prerender-manifest.json` final n'a pas été
écrit (le crash a coupé avant), donc le contrôle habituel sur l'artefact ne
s'appliquait pas ; la couche de données a été vérifiée directement (`tsx`,
`DATABASE_URL` injectée via `node --env-file`, port 5444 rouvert le temps du
contrôle puis à refermer) : `chargerVillage("colmar-68066")` rend `Kolmer` /
`Colmer`, exactement ce que `21-REPRISE.md` annonçait depuis le 12/09 ; un slug
inexistant rend `null` (→ `notFound()`) ; les comptes de 819 et 131 recoupent ceux
du doc 20.

**Non vérifié à l'écran** : comme le reste de l'étape 2, `next dev` bute sur
l'HTTPS forcé par Chrome sur ce poste. À confirmer par John une fois déployé.

### Déployé : quatre problèmes de build en cascade, un seul déploiement Coolify (13/09/2026)

Chaque correctif révélait le suivant — invisible tant que le précédent
bloquait le build plus tôt. Les trois premiers sont des problèmes de
**build**, jamais de code applicatif ; `tsc` et la vérification en base ne
pouvaient rien en dire.

1. **`DATABASE_URL` manquante au build.** Essayé en secret BuildKit
   (`--mount=type=secret`, jamais écrit dans une couche) pour ne rien devoir à
   la règle du 12/09 sur les Build Variables — confirmé non fonctionnel sur ce
   Coolify, le secret arrivait vide (discussion GitHub
   coollabsio/coolify#5328, restée sans réponse, avait raison d'en douter).
   Repli : `ARG DATABASE_URL` classique, alimenté par une Build Variable
   Coolify — le mécanisme déjà éprouvé ici pour les `NEXT_PUBLIC_SUPABASE_*`
   avant le 12/09. Bonus découvert au passage : cette variable pointe vers le
   nom **interne** de la base (`l11x6p591gah952rrbbgl24o:5432`), donc le
   port public 5444 n'a plus besoin d'être ouvert pour qu'un build Coolify
   passe — seulement pour une vérification manuelle depuis ce poste.
2. **`npm install` de la CLI Prisma résolvait tout le graphe du projet.** La
   sortie standalone de Next embarque une copie **intégrale** de
   `package.json` (pas un extrait) dans l'étage final — `rm -f package.json`
   avant l'install. Sans `"type": "module"` dans ce fichier, le retirer ne
   change rien à la façon dont `node server.js` interprète ses propres
   fichiers.
3. **Deux tentatives supplémentaires ont échoué pour la même cause
   profonde**, avant la bonne solution : faire cohabiter deux
   `node_modules` d'origines différentes dans `/app` — celui que pnpm résout
   (copié par le traçage de fichiers, avec sa structure `.pnpm/` réelle
   derrière les liens symboliques) et celui qu'`npm install` produit
   classiquement.
   - Installer directement dans `/app` (même sans `package.json`) faisait
     scanner `node_modules/.pnpm/` par npm : plusieurs minutes
     d'avertissements ERESOLVE sur des paquets sans aucun rapport (jest,
     eslint-config-standard…), venus de devDependencies que pnpm avait
     résolues pour tout autre chose que Prisma.
   - Installer à part puis `cp -r` le résultat DANS `/app/node_modules`
     échouait sur `cp: target '/app/node_modules/./react' is not a
     directory` — Prisma embarque Prisma Studio (donc React, ~136 paquets
     sans rapport avec l'app), et `cp` refuse d'écrire un dossier réel
     par-dessus un lien symbolique pnpm.
   - **Solution retenue : `/opt/prisma-cli`, un répertoire fermé sur
     lui-même** — binaire, dépendances (`prisma`, `dotenv`), schéma ET
     `prisma.config.ts` y vivent ensemble, aucun point de contact avec
     `/app/node_modules`. Nécessaire pour une raison qu'un simple chemin de
     binaire n'aurait pas réglée : `prisma.config.ts` importe lui-même
     `dotenv` et `defineConfig` de `"prisma/config"`, et ces imports se
     résolvent depuis l'**emplacement du fichier**, pas depuis celui du
     binaire qui l'exécute — les laisser dans `/app` aurait fait échouer une
     quatrième fois, différemment. `docker-entrypoint.sh` lance la CLI avec
     ce répertoire en `cwd` (sous-shell, pour que `exec "$@"` garde `/app`).
4. **Le build mourait en silence** (`exit 255`, aucune trace applicative) à
   « Generating static pages (240/963) » — la signature d'un process tué
   (probable OOM), pas d'une exception qu'on aurait pu attraper. Hypothèse
   posée sans confirmation par une métrique mémoire (hors de portée depuis
   Claude Code) : Next génère par défaut plusieurs pages en parallèle, et 950
   des 963 pages de ce build (`/village` + `/prenom`) ouvrent chacune une
   vraie requête Postgres — des dizaines de connexions et de processus Node
   simultanés sur un VPS déjà identifié comme sujet à saturation (audit du
   30/08/2026). `experimental.cpus = 1` (`next.config.ts`) sérialise la
   génération.

**Déployé et vérifié sur `elsass-dico-dev.theelsassisch.com`, en `curl`, pas
seulement en base** : `/village/colmar-68066` → 200, titre « Colmar — Kolmer »
(exactement ce que la couche de données rendait déjà) ; `/prenom/ambroise` →
200, « Ambroise — Àmbrosi » ; un slug inexistant → 404 ; `/` (recherche
authentifiée) → 307 vers `/login`, rien ne fuite à un visiteur anonyme.

**Reste non vérifié dans un vrai navigateur** — même blocage HTTPS/mkcert que
le reste de l'étape 2 — et à reporter sur `elsass-dico:main` quand `dev`
passera en PR : les quatre correctifs de build ci-dessus s'appliquent au même
`Dockerfile`, donc au même déploiement.

### Vu dans un vrai navigateur, et un vrai bug trouvé (13/09/2026)

Premier passage à l'écran des trois pages publiques sans compte
(`elsass-dico-dev.theelsassisch.com`, Chrome piloté). Les données rendaient
bien — `Colmar → Kolmer, Colmer`, `Ambroise → Àmbrosi, Brosi` — mais la mise en
page non : `/village`, `/prenom` **et `/sources`** réservaient `md:pl-20
lg:pl-56`, la place du rail `AppNavShell` — copié du patron des écrans
authentifiés sans vérifier qu'aucune des trois ne monte ce rail. À l'écran :
une colonne de contenu plaquée loin à droite, plusieurs centaines de pixels de
vide à gauche dès la largeur tablette. `/sources` portait déjà le défaut avant
ce chantier — jamais vu faute d'avoir été ouvert à cette largeur : correct à la
lecture du JSX, faux à l'écran, le même genre d'écart que la source ne prouve
pas l'effet. Retiré sur les trois pages ; `mx-auto
max-w-3xl` suffit à centrer une colonne de contenu qui ne partage l'écran avec
aucune nav.

### Connexion Odoo bout en bout et premier admin, faits par John (13/09/2026)

`elsass-dico-dev.theelsassisch.com`, `theelsassisch@gmail.com` : la connexion a
créé le membre à la première connexion et posé une session — preuve en passant
que `SESSION_SECRET` est bien réglée en runtime sur Coolify, sans quoi l'app
aurait refusé bruyamment plutôt que de laisser passer une connexion (cf.
`src/lib/session.ts`). `scripts/promouvoir-admin.mts theelsassisch@gmail.com`
lancé dans la foulée (port 5444 rouvert le temps de la commande, à refermer) :
`membre -> admin`, confirmé par le script — ce qui clôt le dernier point ouvert
de l'étape 2 (« connexion Odoo bout en bout à faire par John »).

### `/` devient la présentation publique (décision de John, 13/09/2026)

Tranché le jour même, sur la question laissée ouverte à la fin de l'étape 3 :
`/` était encore l'écran de recherche authentifié, hérité du 28/08 — un
visiteur anonyme y était redirigé vers `/login` sans jamais voir ce qu'est le
site. Avec `/village/[slug]` et `/prenom/[slug]` désormais indexables, un
lecteur qui arrive depuis Google sur une fiche de commune n'avait nulle part
où aller comprendre le projet avant qu'on lui demande un compte.

- **La recherche déménage sur `/recherche`**, intégralement — mêmes hooks de
  cache et de scroll (`useListeMemorisee`, `useScrollMemorise`), seules les
  deux URLs internes (`router.replace`, `memoriserUrlOnglet`) changent de
  chemin. `AppNavShell` y pointe désormais pour l'onglet « Recherche ».
- **`/` devient une page de présentation, publique.** Un membre déjà connecté
  qui y arrive est redirigé côté serveur vers `/recherche` — inutile de lui
  montrer un argumentaire pour un compte qu'il a déjà.
- **Le middleware traite `/` en comparaison STRICTE**, jamais en préfixe
  (`chemin === "/"`, pas `chemin.startsWith("/")`) : la liste `PUBLIC`
  existante fonctionne par préfixe, et `/` est le début de **tout** chemin, y
  compris `/admin` — l'y glisser avec le même mécanisme que les autres
  entrées aurait rendu toute l'app publique.
- **Vérifié à l'écran** (Chrome piloté, `elsass-dico-dev.theelsassisch.com`,
  après redéploiement) : `/` rend la présentation et centre bien son contenu ;
  `/recherche` redirige un visiteur anonyme (`curl`, 307) vers `/login` ; le
  chevron retour de `/login` ramène à `/`. Non testée : la redirection
  automatique d'un membre connecté vers `/recherche` (demanderait de se
  connecter dans ce navigateur, réservé à John).

## Écrans admin signalements et sources (13/09/2026)

Complète les trois écrans admin du doc 20 (« Admin, trois écrans » —
`/admin` existait déjà). PR sur `dev`, commit `c08a11d`.

- **Le signalement devient in-app.** `/entree/[id]/signaler` renvoyait vers
  le forum depuis l'étape 2 (« un signalement anonyme n'est pas faisable côté
  backend aujourd'hui ») : c'était vrai avant le compte obligatoire, ça ne
  l'est plus. `creerSignalementAction` (`src/app/actions/signalements.ts`)
  attache le membre de la session à une **variante précise** — l'écran, qui
  signalait tout le lemme en bloc via une chaîne concaténée, propose
  désormais un choix de forme (`<select>` sur les variantes) et un motif
  libre. Le forum reste en secours pour une discussion plus large, il n'est
  plus le seul chemin.
- **`/admin/signalements` ne montre que le non traité** — la file se vide au
  traitement, sur le même principe que « Recoupées (0) » de l'ancien
  arbitrage (23/08) : un écran vide est un succès, pas une panne. Marquer
  traité ne touche ni la forme ni ses témoins ; la décision de fond (garder,
  corriger, masquer la variante) reste un geste séparé pris ailleurs — cet
  écran est une file, pas un exécuteur.
- **`/admin/sources` est en lecture seule, et volontairement.** `Source` fait
  partie de l'archive — « LECTURE SEULE » dans le schéma — donc l'écran
  affiche licence et fiabilité déclarées sans bouton d'édition : les fiches
  viennent de `data/sources/` sur la branche `data` et se régénèrent par
  l'importeur, pas depuis l'app. **La fiabilité n'a pas d'échelle connue** :
  seule `culture_alsace` a une fiche visible sur `dev` (`fiabilite: 3`, un
  `SmallInt` sans borne documentée dans le schéma) — le chiffre brut est donc
  affiché tel quel, sans suffixe `/5` inventé.
- **Vérifié** : `tsc --noEmit` propre, et un vrai `pnpm build` (dev arrêté
  avant, relancé après) a généré les 966 pages sans erreur — seul l'échec
  final est l'EPERM symlink Windows connu, après « Generating static pages
  (966/966) ». Déploiement Coolify confirmé (`get_application.updated_at`
  passé de 14:28:28 à 14:32:58Z). **Non vérifié à l'écran** : la session
  admin de John avait expiré entre-temps (Chrome piloté redirigé vers
  `/login` en visitant `/admin/signalements`) — à confirmer à la
  reconnexion.

## Première tranche de la contribution : le vote et le village (13/09/2026)

Suite logique après l'étape 3 (écrans admin) : la session admin de John avait
expiré, bloquant la vérification à l'écran des écrans admin — plutôt
qu'attendre, la première tranche de l'étape 5 du doc 20 (contribution) a été
prise, puisqu'elle ne dépend d'aucune session existante à rejouer.

- **Un vote = un village** (doctrine du 11/09) : `src/app/actions/votes.ts`
  crée un `Temoignage{membreId, communeId}` — jamais `sourceId`/`attestationId`
  — via `voterPourVarianteAction()`, et `retirerVoteAction()` le supprime.
  `Membre.communeId` (posé par `definirVillageAction()`,
  `src/app/actions/membres.ts`) ne fait que **pré-remplir** un futur vote : un
  témoignage déjà posé ne bouge pas si le membre change de village ensuite,
  parce que `communeId` est porté par le témoignage — un des quatre points non
  négociables du modèle (doc 20).
- **Le gate se relit en base, jamais sur le cookie.** La session (30 min) porte
  `communeId` depuis l'étape 2, mais ne se resynchronise qu'à son
  renouvellement : voter juste après avoir choisi son village doit marcher
  tout de suite, donc `voterPourVarianteAction()` relit `Membre.communeId` en
  base à chaque appel plutôt que de faire confiance au jeton.
- **`upsert` sur `(varianteId, membreId)`, pas `create`** : un double clic ne
  doit pas remonter une erreur de contrainte d'unicité à l'écran.
- **Le sélecteur de village** (`src/app/dashboard/selecteur-village.tsx`) est
  un `<select>` en ligne dans « Mon espace », triée par `Commune.population`
  décroissante — c'est la raison d'être documentée de ce champ dans le schéma
  depuis le 12/09 (« ordonner un sélecteur de 1 605 entrées par ce que
  l'utilisateur cherche en premier »). **Simplification assumée** : le doc 20
  parle d'une « modale » ; ici c'est un sélecteur en ligne, parce que la carte
  qui l'entoure dans « Mon espace » ne s'affiche déjà que tant que le village
  manque — même économie que les CTA simplifiés du 29/08/2026.
- **`CarteVariante` reçoit un slot optionnel `accessoire`**, fourni seulement
  par `/entree/[id]` (authentifié) : les fiches publiques `/village` et
  `/prenom`, sans session, ne le passent pas et restent inchangées. Le bouton
  lui-même (`VoteVariante`,`src/app/entree/[id]/vote-variante.tsx`) n'a pas
  d'état local optimiste — un succès appelle `router.refresh()`, qui refait
  tourner la page côté serveur, pour que `monVote` et le compte de villages
  reviennent à jour ensemble.
- **`chargerLemme()`** (`src/app/actions/recherche.ts`, le chemin authentifié)
  ajoute `monVote` sur chaque variante quand une session existe ; les fiches
  publiques, qui appellent `chargerLemmeDetaille()` directement, n'y touchent
  pas.
- **Vérifié** : `tsc --noEmit` propre ; un vrai `pnpm build` (dev arrêté avant,
  relancé après) a généré les 966/966 pages, seul l'EPERM symlink Windows
  connu suit. Sur la base réelle, en lecture seule (script jetable, supprimé
  après usage — jamais d'écriture de test sur la production) : les 1 605
  communes portent toutes une `population` (Strasbourg en tête, 293 771),
  0 témoignage de locuteur n'existe encore (attendu, fonctionnalité neuve), et
  le seul membre de la base (`theelsassisch@gmail.com`) n'a pas de village —
  le sélecteur s'affichera bien pour lui à la prochaine connexion.
- **Vérifié à l'écran le 13/09/2026**, une fois John reconnecté (Chrome
  piloté, `elsass-dico-dev.theelsassisch.com`) : `+` sans village posé →
  refusé avec le message exact ; sélecteur peuplé, trié par population
  décroissante (Strasbourg, Metz, Mulhouse, Colmar…) ; village choisi →
  « Village enregistré », profil mis à jour ; `+` repris sur « buschur »
  (candidat « bonjour ») → badge « 2 sources · 1 village », village affiché,
  bouton vert ; retiré → retour exact à l'état d'avant. `/admin/signalements`
  et `/admin/sources` (commit `c08a11d`) confirmés au même passage — l'étape 3
  est donc close pour de bon.
  - Note opérationnelle : ce test a laissé Colmar comme village réel du
    compte `theelsassisch@gmail.com` (seul moyen d'exercer le sélecteur en
    conditions réelles) — à corriger ou laisser tel quel selon ce que John
    veut y voir.
- **Restent hors de cette tranche** : créer une nouvelle variante sur un mot
  (« ça se dit autrement chez moi »), éditer sa propre variante tant qu'elle
  est seule, et la carte interactive (étape 4, toujours à juger à l'écran).

## Deux retours de John, deux correctifs (14/09/2026)

### Le sélecteur de village : tri alphabétique, recherche, modifiable à tout moment

Retour direct après la vérification à l'écran du 13/09 : « la liste des
villages est en bordel total, elle devrait être classée par ordre alphabétique
et avoir une barre de recherche », et « il faut pouvoir le changer à tout
moment dans notre profil ».

- `src/app/actions/communes.ts` : tri passé de `population` décroissante à
  `nom` croissant. Le commentaire du schéma du 12/09 sur `population`
  (« ordonner un sélecteur par ce que l'utilisateur cherche en premier »)
  n'a pas résisté au premier usage réel — sur un `<select>` natif de
  1 605 entrées sans recherche, un tri par population est illisible. La
  recherche ajoutée côté client couvre désormais mieux cette intention qu'un
  tri seul ne le pouvait.
- `src/app/dashboard/village-profil.tsx` remplace `selecteur-village.tsx` :
  un combobox (champ texte + liste filtrée en mémoire, 1 605 communes déjà
  chargées, pas de aller-retour serveur par frappe) plutôt qu'un `<select>`
  natif. Le composant porte aussi un état affichage/édition — le bloc « Ton
  village » s'affiche désormais en permanence dans « Mon espace », avec le
  village actuel et un bouton « Changer », plutôt que de n'apparaître que
  tant que le village est vide.
- **Vérifié à l'écran** (Chrome piloté, session de John,
  `elsass-dico-dev.theelsassisch.com`) : recherche « mundolsheim » → un seul
  résultat pertinent ; validation → toast « Village enregistré », profil mis
  à jour ; bouton « Changer » réapparaît ensuite. Corrigé au passage le
  village de test laissé la veille (Colmar → Mundolsheim, le vrai village de
  John).

### La pagination du dictionnaire A-Z

Retour direct : « pour le dictionnaire, pour chaque lettre il n'affiche que
les 200 premiers ! je fais comment pour voir les autres ? ». Le plafond du
13/09 (« 200 premiers sur 3 006 ») se disait, mais n'offrait aucun moyen de
voir la suite — exactement la même famille de défaut que les anciens
compteurs « 50+ » de la file d'arbitrage et le rapport de parseur plafonné à
80 anomalies : un plafond qui ne se contente pas de compter finit par
bloquer.

- **100 mots par page, pas 200** — tranché plutôt que redemandé : sur un VPS
  sans limite CPU ni rate limiting, une page plus courte coûte moins par
  requête, et l'argument pour 200 (moins de clics) ne tient plus une fois
  qu'on peut réellement tourner les pages.
- `lemmesParLettreAction(lettre, page)` (`src/app/actions/navigation.ts`) :
  le compte total est lu **avant** le `LIMIT`/`OFFSET`, et la page demandée
  est validée contre le vrai nombre de pages côté serveur — une page hors
  bornes (lien trafiqué, lettre changée entre deux clics) ne rend jamais une
  liste vide à tort.
- Boutons **Précédent/Suivant en haut ET en bas** de la liste
  (`src/app/dictionnaire/page.tsx`), page portée par l'URL
  (`?lettre=C&page=3`). Un changement de page n'est pas un « retour » au sens
  de `estRetourHistorique()` : `useScrollMemorise` ne remonte donc pas seul,
  d'où un `window.scrollTo({top:0})` explicite après chaque clic — sinon on
  resterait scrollé au niveau du bouton « Suivant » cliqué en bas de liste.
- **Vérifié en base avant déploiement** (script jetable, lecture seule,
  supprimé après usage) : C (3 006 mots) → 31 pages, dernière page 6 lignes ;
  P (2 622) → 27 pages ; Z (68, sous le seuil) → 1 page. **Vérifié à l'écran**
  ensuite sur la lettre C : page 1/31 → clic Suivant → page 2/31, remontée en
  haut, URL à jour ; page 31/31 → 6 mots, bouton Suivant désactivé en haut et
  en bas, Précédent actif.
- Incident sans suite : un onglet Chrome de la session précédente s'est mis à
  résoudre `elsass-dico-dev.theelsassisch.com` vers `0.0.0.0:3000` après un
  aller-retour — confirmé propre au navigateur et non au serveur (`curl`
  direct sur l'URL rend la redirection normale vers `/login`), résolu en
  ouvrant un nouvel onglet.

## Plan en attente : tri A-Z cassé par les accents, accès direct à un mot (14/09/2026)

Deux nouveaux retours de John le même jour que les correctifs ci-dessus, **plan
écrit et validé en fin de session, implémentation NON commencée** — à reprendre
en priorité à la prochaine session.

1. **Trop de clics pour atteindre un mot connu.** « bricoler » (lettre C)
   demandait 12 clics sur Suivant, « cytise » 30. Confirmé en base avec le tri
   actuel : bricoler rang 1190 (page 12), cytise rang 2939 (page 30) — chiffres
   de John exacts.
2. **Les mots accentués tombent en fin de liste.** Pour C : `cytise`, `câble`,
   ... `çà` en dernier — pas un tri français. Cause identifiée :
   `lemmesParLettreAction()` (`src/app/actions/navigation.ts`) trie par
   `ORDER BY l.cle ASC` sans désaccentuer, et la collation Postgres classe les
   caractères accentués après l'ASCII simple.

**Solution retenue** (détaillée dans le plan) :
- Point 2 (à corriger en premier, car il change le rang du point 1) :
  `ORDER BY immutable_unaccent(l.cle) ASC, l.cle ASC` dans
  `lemmesParLettreAction`. **Ce n'est PAS une violation de la doctrine du
  24/08/2026** (« `unaccent` jamais dans une clé d'identité ») : ici
  `immutable_unaccent` ne sert qu'à calculer un ordre d'affichage, aucune ligne
  n'est fusionnée — c'est un troisième usage légitime, distinct de l'usage
  interdit dans une clé de regroupement/identité.
- Point 1 : nouveau champ « Aller à un mot » sur `/dictionnaire`, nouvelle
  action `pageDuPrefixeAction(lettre, prefixe)` qui calcule le rang du préfixe
  tapé avec EXACTEMENT le même tri que `lemmesParLettreAction` et saute à la
  bonne page via `allerPage()` (déjà écrite). Alternatives écartées : rediriger
  vers `/recherche` (John feuillette délibérément, il ne cherche pas un mot déjà
  identifié) ; bigrammes cliquables façon dictionnaire papier (plus coûteux,
  moins flexible qu'un champ texte).

Plan complet (contexte, requêtes SQL exactes, plan de vérification) dans
`C:\Users\George\.claude\plans\tranquil-meandering-rose.md` côté poste de
Claude Code — pas versionné dans le dépôt. À la reprise : implémenter les deux
points, mesurer en base (script jetable) que `ça`/`çà` précèdent bien `cabale`
et que le saut de page atterrit sur le bon mot avec le nouveau tri, `tsc
--noEmit` puis `pnpm build` réel, déployer sur `dev`, vérifier à l'écran avec
John.

## Plan ci-dessus implémenté (14/09/2026)

Les deux points du plan en attente sont codés et vérifiés en base ; reste la
vérification à l'écran après déploiement.

- **Point 2 (tri)** : `lemmesParLettreAction()` trie désormais par
  `ORDER BY immutable_unaccent(l.cle) ASC, l.cle ASC` — exactement la requête
  du plan, second critère en départage stable. **Mesuré en base** (script
  jetable, lecture seule, supprimé après usage) : le début de C devient
  `c'est tout`, `c'est-à-dire`, `ça`, `çà`, `ça et là`, `ça par exemple`,
  `ça va !`, `cabale` — les mots accentués remontent bien en tête au lieu de
  la queue.
- **Point 1 (accès direct)** : `pageDuPrefixeAction(lettre, prefixe)`
  (`src/app/actions/navigation.ts`) compte les lemmes qui précèdent le
  préfixe avec le même tri désaccentué, puis renvoie la page — factorisé avec
  `lemmesParLettreAction` via `nbPagesPour()`. Champ « Aller à un mot »
  ajouté sur `/dictionnaire` (`ChampAllerAuMot`), affiché seulement quand
  `nbPages > 1`, au-dessus des `ControlesPagination` du haut ; réutilise
  `allerPage()` telle quelle. **Mesuré en base** avec le nouveau tri : avec
  les rangs recalculés (`bricoler` → rang 1269, page 13 ; `cytise` → rang
  3005, page 31 — différents des rangs 12/30 de l'ancien tri, cohérent avec
  « les deux points sont liés » du plan), le mot tombe bien sur la page
  calculée dans les deux cas.
- **Vérifié** : `tsc --noEmit` propre ; `pnpm build` (aucun serveur dev en
  cours) a généré les 966/966 pages sans erreur, seul l'EPERM symlink Windows
  connu suit.
- **Vérifié à l'écran** (Chrome piloté, session de John,
  `elsass-dico-dev.theelsassisch.com`) : lettre C → `ça`, `çà`, `ça et là`
  bien en tête, avant `cabale` ; champ « Aller à un mot » → « cytise » saute
  page 31/31 (mot présent) et « bricoler » (lettre B, pas C — le mot du plan
  était mal annoté) saute page 13/15 (mot présent).

### Bug trouvé en vérifiant à l'écran : squelette bloqué pour toujours sur échec réseau

Deux fois de suite, l'écran est resté bloqué sur le squelette de chargement
après un clic « Aller », alors que l'URL avait pourtant changé vers la bonne
page. Cause trouvée dans `read_network_requests` : de vrais **503** intermittents
sur ce VPS partagé (déjà identifié comme sujet à saturation, audit du
30/08/2026), qui touchaient aussi bien mon nouveau flux que des requêtes de
préchargement Next.js sans rapport (`/entree/[id]`, `/recherche`…).

Le vrai problème n'était pas les 503 eux-mêmes (transitoires, un simple `curl`
répété sur `/` passait 5/5) mais **`useListeMemorisee`** (`src/hooks/use-liste-memorisee.ts`,
utilisé par 6 écrans) : aucune reprise sur échec. Une requête ratée laissait
`donnees` à `null` pour toujours, et rien ne redéclenchait l'effet puisque la
clé de cache n'avait pas changé — l'écran restait bloqué sans erreur ni retenter,
indéfiniment. Mon champ « Aller à un mot » n'a fait que révéler un défaut déjà
latent, en ajoutant un aller-retour serveur de plus au même instant que le
rendu de la page.

**Corrigé par une seule nouvelle tentative après 1,2 s**, dans le hook
partagé (`chargerAvecReprise()`) plutôt que dans chacun des 6 écrans — pas de
boucle infinie, juste assez pour absorber un blip. Pas de changement d'API :
les écrans consommateurs n'ont rien à modifier.

- **Vérifié** : `tsc --noEmit` propre, `pnpm build` a regénéré les 966/966
  pages sans erreur (seul l'EPERM symlink Windows connu suit).
- **Non vérifié à l'écran après ce correctif précis** : reste à redéployer et
  confirmer que le champ « Aller à un mot » ne se bloque plus, y compris en
  cas de 503 réel (impossible à provoquer à la demande — la reprise s'est
  vérifiée par lecture de code, pas en reproduisant un 503 sous contrôle).

### La vraie cause : `router.replace` appelé après un `await`, hors transition

Le correctif de reprise ci-dessus n'a pas suffi — le blocage restait
reproductible à froid, sans le moindre 503 : les logs réseau interceptés
(`window.fetch` patché depuis la console) montraient `pageDuPrefixeAction`
répondre 200 en ~200 ms, l'URL passer bien à `&page=13`, mais **aucune
quatrième requête** pour `lemmesParLettreAction` — jamais émise, pas une
erreur, rien. Lecture directe de l'état React en mémoire (fibre du composant,
`memoizedState` en chaîne) : `lettre="B"` et `pageNo=13` étaient bien à jour,
mais `donnees` restait `null` et `enCours` restait `true` pour toujours —
l'effet de `useListeMemorisee` ne s'était simplement jamais redéclenché pour
la nouvelle clé.

**Cause réelle** : `allerAuPrefixe()` appelle `allerPage(n)` — qui appelle
`router.replace()` — depuis la continuation d'un `await`, donc **hors de la
pile d'appel synchrone du clic**. Les boutons Précédent/Suivant appellent
`allerPage` directement depuis `onClick`, synchrone, et n'ont jamais montré
ce blocage. Next a besoin qu'une navigation déclenchée en dehors d'un
gestionnaire d'événement synchrone soit explicitement dans une transition
React (`startTransition`) pour rester cohérente avec Suspense — sans ça, la
mise à jour d'état (URL, `pageNo`) passe, mais l'effet qui devait s'en
resservir ne se réarme jamais.

**Corrigé** en enveloppant `allerPage(n)` et `setPrefixe("")` dans
`startTransition()` (`src/app/dictionnaire/page.tsx`). Diagnostiqué sans
redéploiement supplémentaire grâce à deux outils de bord : un patch de
`window.fetch` injecté par la console pour voir les vraies requêtes (pas
celles supposées par lecture de code), et une marche directe de la fibre
React (`__reactFiber$...`, chaîne `memoizedState`) pour lire l'état réel sans
attendre qu'il s'affiche.

**Incident sans rapport croisé en route** : un onglet Chrome de cette session
s'est remis à résoudre `elsass-dico-dev.theelsassisch.com` vers
`0.0.0.0:3000` après un aller-retour — même défaut déjà noté le 14/09/2026,
propre au navigateur, pas au serveur. Fermer l'onglet et en rouvrir un neuf
l'a réglé, comme la fois précédente.

- **Vérifié** : `tsc --noEmit` propre, `pnpm build` a regénéré les 966/966
  pages sans erreur.
- **`startTransition` seul ne suffisait pas.** Déployé, revérifié à l'écran :
  « bricoler » (lettre B) sautait bien à la page 13 la première fois, mais
  « cytise » (lettre C) a rejoué le même blocage juste après — un test propre
  supplémentaire, sans rien changer au code, a reproduit l'échec une seconde
  fois. `startTransition` réduisait la fréquence du défaut sans l'éliminer :
  une vraie course, pas un bug déterministe.

### Correctif définitif : pré-remplir le cache avant de faire bouger `pageNo`

Plutôt que de dépendre d'un effet qui doit se redéclencher de façon fiable
après un `await` (fragile, quelle que soit la présence de `startTransition`),
`allerAuPrefixe()` appelle maintenant directement `chargerAvecCache()`
(`src/lib/cache-navigation.ts`, déjà exportée) pour peupler la clé de cache de
la page cible **avant** d'appeler `allerPage(n)`. `useListeMemorisee` relit ce
cache de façon **synchrone pendant le rendu** dès que sa clé change (son
`cleRef`) — si l'entrée existe déjà, la liste s'affiche immédiatement, sans
jamais dépendre du redéclenchement de l'effet. L'effet se déclenche quand
même ensuite, mais trouve un cache frais et ne fait rien (`fraicheurMs`).

- `tsc --noEmit` propre, `pnpm build` a régénéré les 966/966 pages.

### Vérifié à l'écran — et un piège de méthode de test démêlé du vrai bug

Premiers passages après ce déploiement : échecs encore, sur « cytise »,
identiques aux précédents. Traçage fin (valeur du champ + URL relevées à
plusieurs délais après le clic, `window.HTMLInputElement` natif plutôt que
l'accessibilité) : **le champ était déjà vide AVANT même le clic** — le mot
tapé par l'outil de frappe automatisée n'avait jamais atterri dans le bon
champ. Cause probable : l'interaction partait alors que la page était encore
sur son squelette de chargement (le champ n'existe pas dans cette branche du
rendu), donc soit la frappe visait un nœud sur le point d'être démonté, soit
l'outil de frappe lui-même a couru contre le montage du composant. **Une
partie des échecs de cette session n'était donc pas un bug applicatif, mais
un test lancé trop tôt** — leçon distincte du vrai bug de course déjà corrigé
par le pré-remplissage du cache.

**Vérifié ensuite, trois fois de suite, sans un seul échec** (en attendant
que le contenu réel soit affiché — pas le squelette — avant d'interagir) :
« cytise » (C) → page 31/31 ; « bricoler » (B) → page 13/15 ; « dorloter » (D,
mot choisi au hasard) → page 14/15, les trois fois avec le mot bien présent
sur la page annoncée. Les deux premiers via manipulation DOM directe (pour
éliminer toute ambiguïté sur la frappe), le troisième en conditions réelles
(clic + clavier, comme John l'utilisera) — les trois avec succès.

**Statut** : implémentation et correctifs tenus pour solides. Les trois points
du plan du 14/09/2026 (tri désaccentué, accès direct à un mot, résilience du
chargement) sont faits et vérifiés à l'écran.

## Bug trouvé et corrigé : header admin qui recouvrait le rail sur desktop (14/09/2026)

Retour direct de John : « dans la page admin il y a un header qui traine et
qui en plus recouvre le menu sur desktop ». `/admin` (`src/app/admin/page.tsx`)
plaçait `<AppHeader>` **avant** la div qui porte `md:pl-20 lg:pl-56` (la place
réservée au rail de `AppNavShell`), au lieu de l'englober comme le font
`dashboard`, `admin/sources` et `admin/signalements`. Le header est `sticky
top-0 z-40` pleine largeur (`src/components/app-header.tsx`) : sans ce
décalage, il chevauchait le rail (`z-30`) au lieu d'être poussé à droite.

Corrigé en déplaçant `pb-16 md:pb-0 md:pl-20 lg:pl-56` sur la div englobante
(qui contient déjà `<AppHeader>` et le contenu), et en retirant ces classes de
la div de contenu interne — même patron que les trois autres écrans admin.

- **Vérifié** : `tsc --noEmit` propre ; `pnpm build` a généré les 966/966 pages
  (seul l'EPERM symlink Windows connu suit).
- **Vérifié à l'écran** (Chrome piloté, session de John,
  `elsass-dico-dev.theelsassisch.com`, 1440×900) : `/admin` et `/admin/sources`
  — le header ne recouvre plus le rail, correctement poussé à droite dès la
  largeur desktop. Même incident Chrome que le 14/09 (onglet dérivé vers
  `0.0.0.0:3000`) rencontré une fois de plus au premier essai, résolu de la
  même façon (fermer l'onglet, en rouvrir un neuf).

### Second bug sur le même écran : le contenu ne prenait pas toute la largeur

Retour immédiat de John après le correctif ci-dessus : « il n'y a pas que ça,
elle ne prend pas toute la largeur contrairement aux autres pages, à gauche
il y a une bande blanche et à droite on voit le fond ». Deux correctifs
distincts, coup sur coup — John a signalé le risque : pousser trop vite
peut faire vérifier un déploiement encore en cours, ou en faire sauter un
que le suivant écrase avant qu'il finisse de builder. Chaque étape a donc
attendu une confirmation explicite de `updated_at` (`get_application`) **et**
une lecture directe de la classe CSS réellement présente dans le DOM déployé
(`document.body.innerHTML.includes(...)`) avant tout screenshot — pas
seulement un `updated_at` qui bouge, qui peut appartenir au déploiement
précédent si les deux se chevauchent.

Premier correctif tenté (largeur du conteneur interne de `/admin/page.tsx`,
`container mx-auto max-w-5xl` retiré) : insuffisant, le rendu n'a pas changé.
Cause réelle, plus profonde : `LayoutWrapper` (`src/components/layout-wrapper.tsx`)
plafonnait **toutes** les routes `/admin/*` à `max-w-6xl`, centré sur la
largeur TOTALE du viewport — une décision du 30/08/2026, écrite avant que
`/admin` adopte le rail de nav fixe (`AppNavShell`, `position:fixed`, collé
au vrai bord gauche de l'écran, donc hors du calcul de ce centrage). Le rail
et la colonne centrée ne s'accordaient plus : bande vide entre le rail et le
contenu (rail ~224px, colonne recommençant à ~366px sur un viewport 1884px),
fond visible après la fin de la colonne. Mesuré en direct via
`getBoundingClientRect()` sur le DOM déployé, pas deviné sur le JSX.

**Corrigé** en retirant le cas particulier `/admin/*` de `LayoutWrapper` :
toutes les routes reçoivent désormais le même traitement (aucun plafond
global), exactement la même philosophie que la décision du 30/08 pour le
reste de l'app — les trois écrans admin gèrent déjà leur propre largeur en
interne (`md:pl-20 lg:pl-56`, et pour `/admin/sources`/`/admin/signalements`,
leur propre `max-w-3xl` voulu). `LayoutWrapper` n'a plus besoin de
`usePathname` : redevenu un composant serveur.

- **Vérifié** : `tsc --noEmit` propre, `pnpm build` a régénéré les 966/966
  pages.
- **Vérifié à l'écran** (Chrome piloté, session de John,
  `elsass-dico-dev.theelsassisch.com`, 1440×900), après confirmation en
  direct que `max-w-6xl` n'apparaît plus nulle part dans le DOM déployé :
  `/admin` remplit maintenant toute la largeur, collé au rail, jusqu'au bord
  droit — plus de bande blanche ni de fond visible. `/admin/sources` et
  `/admin/signalements` gardent leur propre colonne centrée (`max-w-3xl`,
  un choix voulu de ces deux écrans, distinct du bug), mais désormais
  correctement centrée par rapport à l'espace réellement disponible après le
  rail, plutôt que par rapport au viewport entier.

## `dev` fusionné dans `main`, production sur la refonte (14/09/2026)

**PR #45** (`dev` → `main`), fast-forward propre, aucun commit divergent sur
`main` — fusionnée par commit de merge (`ec4aafa`) plutôt que par squash, pour
garder l'historique détaillé que ce fichier référence commit par commit depuis
le 11/09. `elsass-dico.theelsassisch.com` bascule ainsi de l'ancien site
(Supabase, table `entrees`) vers la refonte complète : carte des parlers,
Prisma, sessions `jose`, pages publiques village/prénom.

**Coolify `elsass-dico:main` ne s'est pas redéployé tout de suite** : juste
après la fusion, `get_application` rendait encore `exited:unhealthy` et un
`updated_at` du 13/09 — antérieur à cette session. Un nouveau contrôle un peu
plus tard a montré `status: running:unknown` et `updated_at` avancé au moment
du merge : le déploiement automatique a fini par partir, avec un décalage,
exactement le genre d'écart entre « ça vient d'être poussé » et « c'est
déployé » que John avait signalé plus tôt dans cette session à propos de
`dev`. `running:unknown` plutôt que `running:healthy` s'explique simplement :
`health_check_enabled` est à `false` sur cette application, Coolify ne sait
donc pas trancher — pas un signe de panne.

**Vérifié sur l'artefact réel, pas sur le seul statut Coolify** (`curl`,
depuis ce poste) : `/` → 200, titre « Elsass Dico — Traducteur
français-alsacien » (la nouvelle présentation publique du 13/09, pas
l'ancienne recherche) ; `/recherche` → 307 vers `/login`, la barrière d'auth
fonctionne ; `/village/colmar-68066` → 200, « Colmar — Kolmer » — la page a
donc bien pu lire la base **au build** (`generateStaticParams`), ce qui
suppose que `DATABASE_URL` était disponible comme Build Variable sur cette
application au moment du build, comme sur `dev` depuis le 13/09. **Non
confirmé avec John** : je n'ai aucun moyen de voir, via le MCP Coolify en
lecture seule, si c'est lui qui l'a réglée entre-temps ou si elle l'était
déjà — seul le résultat (le build a réussi) est observable d'ici.

**Non vérifié à l'écran** : ce contrôle s'est fait entièrement en `curl`,
sans navigateur — la session Chrome pilotée de John n'a pas été rouverte sur
le domaine de production dans cette session.

## Carte des parlers : les deux points restants du prototype traités (14/09/2026)

Reprise de l'étape 4 (doc 20). Le prototype `/carte` listait deux écarts avant
de pouvoir devenir l'écran final : les 819 villages envoyés d'un coup dans le
HTML de la page (127 Ko), et `couleurDe` prévu par `CarteParlers` mais jamais
branché. **Portée délibérément restreinte à ces deux points** — la carte reste
un écran « comment chaque village dit son propre nom » (les toponymes,
`Lemme.communeId`), pas encore « chercher un mot quelconque et voir où on le
dit » (qui suppose une requête par variante + témoignage, hors périmètre de
cette reprise, tranché explicitement avant d'écrire une ligne).

- `pointsCarteAction()` (`src/app/actions/carte.ts`) sort la requête Prisma de
  `page.tsx`, qui devient un composant serveur trivial. `CarteDemo` la charge
  désormais via `useListeMemorisee` (même hook que la pagination A-Z et
  `/dashboard`) — cache par clé publique (`cleCache("carte-parlers")`, sans
  segment d'identité, la donnée étant la même pour tout le monde), reprise
  automatique sur échec déjà écrite dans le hook, sans rien coder de neuf pour
  ça.
- `couleurDeForme()` (`src/lib/couleur-carte.ts`) : hash déterministe
  (djb2) vers une palette de 12 teintes. Déterministe et non `Math.random()` —
  la même forme doit rendre la même couleur à chaque rendu, y compris après
  une réhydratation.
- **Vérifié** : `tsc --noEmit` propre, `pnpm build` (aucun serveur dev en
  cours) a régénéré les 966/966 pages, seul l'EPERM symlink Windows connu
  suit.
- **Déploiement confirmé avec le même protocole que la session précédente** :
  poussé sur `dev`, attente de 240 s avant tout contrôle (leçon du retour de
  John plus haut dans ce fichier — ne pas vérifier un déploiement encore en
  vol), `updated_at` Coolify avancé (15:57:28 → 16:15:58) avant tout
  screenshot.
- **Vérifié à l'écran** (Chrome piloté, session de John,
  `elsass-dico-dev.theelsassisch.com/carte`) : 819 villages affichés, 1 353
  formes, points de couleurs distinctes (contre un champ rouge uniforme
  avant) ; clic sur un point → popup « Nàswil · Naswil — Natzwiller » ; filtre
  « kolmer » → 1 seul village affiché, le bon. Un 503 intermittent (VPS
  partagé, audit du 30/08/2026) est apparu sur l'appel de
  `pointsCarteAction()` pendant ce contrôle — absorbé sans rien à faire par la
  reprise déjà écrite dans `useListeMemorisee` le 14/09, la carte s'est quand
  même affichée au premier essai.
- Même incident Chrome que le reste du 14/09 rencontré une fois de plus au
  premier essai (`0.0.0.0:3000`), résolu de la même façon (fermer l'onglet, en
  rouvrir un neuf).

**Reste hors de cette reprise** : la recherche par mot quelconque (n'importe
quel lemme, pas seulement les toponymes) avec une couleur par variante et des
points agrégés par témoignage — la vraie cible finale de l'étape 4, décision
délibérée de John de la traiter comme un chantier séparé plutôt que de
l'attaquer dans la même reprise que les deux correctifs ci-dessus.

## Contribution : nouvelle variante sur un mot (15/09/2026)

Reprise de l'étape 5 (doc 20). Deux points restaient : « ça se dit autrement
chez moi » (nouvelle forme sur un mot) et éditer sa propre variante. **Le
premier est fait et vérifié à l'écran** ; le second reste ouvert.

- `creerVarianteAction(lemmeId, forme)` (`src/app/actions/variantes.ts`) crée
  la `Variante` **et** son `Temoignage` (membre + village) dans la même
  transaction — le doc dit « forme + village », pas deux gestes séparés, et
  une variante sans aucun témoin naîtrait à 0 source et 0 village. Verbatim
  (règle 1) : la forme est écrite telle que tapée, jamais recadrée vers
  l'ORTHAL — c'est un témoignage de locuteur, pas une transcription de source,
  donc `decomposerArticle()` ne s'applique pas ici (réservé à
  `culture_alsace`).
- **Même gate que le vote** (`votes.ts`) : village requis, relu en base à
  chaque appel plutôt que pris du cookie de session (30 min, pas
  resynchronisé au fil de l'eau).
- **Dédoublonné avant écriture** par `cleDeForme()` sur `(lemmeId, cleForme)`,
  plutôt que de laisser remonter l'erreur de contrainte d'unicité : si la
  forme existe déjà et n'est pas masquée, le message renvoie vers le bouton
  `+` plutôt que de créer un doublon. Si elle existe et **est** masquée, le
  message reste générique (« déjà connue de la base ») — ne jamais révéler
  qu'une forme a été modérée.
- `NouvelleVariante` (`src/app/entree/[id]/nouvelle-variante.tsx`) : même
  patron que `VoteVariante`, pas d'état optimiste, `router.refresh()` après
  succès pour que badge et liste reviennent à jour ensemble.
- **Vérifié en base avant déploiement** (script jetable, lecture seule) : la
  requête de dédoublonnage retrouve bien une clé existante et rend `null`
  pour une clé inventée. `tsc --noEmit` propre, `pnpm build` a régénéré les
  966/966 pages (seul l'EPERM symlink Windows connu suit).
- **Vérifié à l'écran, en conditions réelles** (Chrome piloté, session de
  John, `elsass-dico-dev.theelsassisch.com`, sur demande explicite avant
  d'écrire en base) : ajout de « zzz-test-a-supprimer-claude » sur « bonjour »
  → toast « Forme ajoutée », carte avec badge « 1 village », village
  Mundolsheim, bouton de vote déjà vert ; un second envoi de la même forme →
  toast de doublon exact, aucune carte en plus. La ligne de test a été
  supprimée juste après par un script direct en base (`Variante.delete`,
  cascade sur son `Temoignage`) — pas de fonction de retrait dans l'UI
  puisque « éditer/retirer sa propre variante » est le point suivant, non
  fait. Page rechargée : retour exact aux 4 formes d'avant, rien laissé en
  base.

## Étape 5 close : éditer sa propre variante (15/09/2026)

Dernier point de la contribution (doc 20, « Correction ») : « l'auteur édite
sa variante tant que personne d'autre ne l'a revendiquée ».

- `modifierVarianteAction()` (`src/app/actions/variantes.ts`) ferme l'édition
  dès qu'un **second témoignage** existe sur la variante — compté, pas un
  statut dédié (schema.prisma, point 4 de l'en-tête). L'auteur retire son
  propre `+` sans perdre le droit d'éditer : le compte retombe à 0 ou 1, les
  deux cas restent modifiables ; c'est un **deuxième** témoignage, de
  n'importe qui, qui verrouille.
- `chargerLemme()` calcule `modifiable` par une requête séparée
  (`Variante.findMany({ creeParId: membreId })` + `_count.temoignages`),
  jamais ajoutée à `chargerLemmeDetaille()` : ce chemin est partagé avec les
  fiches publiques `/village`/`/prenom`, sans session.
- **Vérifié par un test jetable en base** (Lemme/Variante/2 Temoignages
  disposables, supprimés après) : 1 témoignage → modifiable ; 2 → verrouillé.
  Le CHECK SQL n'oblige pas le 2e témoignage à venir d'un membre — un
  témoignage de source suffit pour la logique de comptage, donc le test n'a
  pas eu besoin d'un second compte réel (il n'y en a qu'un en base).
- **Vérifié à l'écran, en conditions réelles** (Chrome piloté, session de
  John) : création d'une variante de test → bouton « Modifier » présent →
  clic, changement de forme, Enregistrer → toast « Forme modifiée », carte mise
  à jour, bouton « Modifier » toujours là. Les formes issues de sources
  (`buschur`, etc.) n'affichent, elles, aucun bouton « Modifier » — confirme
  que le verrou tient aussi côté négatif. Ligne de test supprimée par script
  juste après, page rechargée : retour exact aux 4 formes d'origine.
- `tsc --noEmit` propre, `pnpm build` a régénéré les 966/966 pages (seul
  l'EPERM symlink Windows connu suit).

**Étape 5 (contribution) du doc 20 est close** : vote + retrait, choix du
village, nouvelle variante, édition — les quatre points sont faits et
vérifiés à l'écran.

## Étape 4 close : recherche d'un mot quelconque sur la carte (16/09/2026)

Dernier chantier ouvert du doc 20 (l'étape 4 s'était arrêtée le 14/09 aux deux
correctifs du prototype toponymes). Manquait la vraie cible : chercher
**n'importe quel lemme** — pas seulement un village — et voir ses variantes
aux communes qui les revendiquent, une couleur par variante.

- `pointsMotAction(lemmeId)` (`src/app/actions/carte.ts`) est **distincte** de
  `pointsCarteAction()`, et volontairement : celle-ci montre les 819 toponymes
  par leur PROPRE commune (`Lemme.communeId`) ; celle-là montre un lemme
  quelconque par les communes de ses TÉMOINS (`Temoignage.communeId`, un vote
  de locuteur) — deux canaux de données qui ne se recoupent pas. Un point par
  (variante, village), jamais un tableau de formes par point comme sur la
  carte par défaut : c'est ce qui permet à `couleurDeForme` déjà en place de
  colorer par variante sans rien changer à `CarteParlers` ni à
  `couleur-carte.ts`.
- **Les formes sans aucun témoin de village ne vont jamais sur la carte**
  (doc 20) : `formesSansLieu` les liste au-dessus, « Personne n'a encore dit
  d'où vient : … ». Si aucune variante n'a de témoin, la carte reste vide avec
  un message dédié plutôt qu'un cadre vide muet.
- `/carte` porte désormais deux champs distincts : « Chercher un mot du
  dictionnaire » (recherche plein texte via `rechercherAction`, bascule la
  carte sur le mot choisi) et « Filtrer les villages affichés » (le filtre
  local déjà en place, qui ne réduit que les 819 toponymes — masqué tant
  qu'un mot est actif, pour ne pas laisser deux mécanismes de filtre se
  chevaucher sur le même écran).
- **Mesuré en base avant d'écrire** : un seul témoignage locuteur réel porte
  un village à ce jour — « Mundelse » pour Mundolsheim, un vrai vote de John
  sur sa propre commune (pas un reste de test, vérifié par la valeur du
  lemme). Juste assez pour vérifier le chemin de bout en bout sans en
  fabriquer.
- `tsc --noEmit` propre, `pnpm build` a régénéré les 966/966 pages (seul
  l'EPERM symlink Windows connu suit).
- **Vérifié à l'écran** (Chrome piloté, `elsass-dico-dev.theelsassisch.com/carte`,
  déploiement confirmé par `updated_at` Coolify avancé avant tout contrôle) :
  recherche « Mundolsheim » → suggestion unique, sélection → « Carte de «
  Mundolsheim » », 1 point violet sur la commune, popup « Mundelse ·
  Mundolsheim », et « Mùndelse » (une graphie distincte, sans témoin) listée
  au-dessus comme forme sans lieu ; recherche « bonjour » → 0 point, les
  quatre formes connues (`buschur`, `güata Tàg`, `göte Tàij`, `grias di
  wohl`) toutes listées sans lieu, message « Aucun village n'a encore
  revendiqué une forme de « bonjour » » ; retour à la carte des villages →
  819 points, filtre local réapparu, état identique à avant la recherche.
- **Incident d'outillage sans rapport avec le code** : les clics simulés par
  l'automatisation Chrome sur le bouton de suggestion n'aboutissaient pas
  (aucun changement d'état après plusieurs tentatives, coordonnées et
  référence d'élément), alors que le même bouton cliqué par `element.click()`
  en JavaScript direct fonctionnait au premier essai — cohérent avec la leçon
  du 14/09 (« un test lancé trop tôt » côté outillage, pas un bug
  applicatif). Un clic réel au clavier/souris n'est pas concerné.

**Le doc 20 est maintenant entièrement fait** : les cinq étapes (dérivation,
session autonome, fiches publiques, admin, carte, contribution) sont toutes
vérifiées à l'écran. Restent hors périmètre du doc, notés comme tels depuis
le 12-13/09 : l'auto-inscription du portail Odoo, l'aire linguistique du 57,
et le gameplay.

## Bug trouvé : la carte, annoncée comme écran central, était un cul-de-sac (17/09/2026)

Retour direct de John : « la carte n'est jamais accessible alors que ça
devait être un point central de l'app », et « le dropdown de la recherche de
la carte passe derrière la carte et est donc inutilisable ». Les deux
défauts existaient depuis la création de `/carte` (14/09) et n'avaient
jamais été vus, parce que **chaque vérification à l'écran documentée dans ce
fichier (14/09, 16/09) s'est faite en tapant l'URL `/carte` directement** —
jamais par un clic dans la nav. La revue à l'écran prouvait que l'écran
fonctionnait, pas qu'on pouvait l'atteindre : deux propriétés différentes.

- **La carte n'était pas raccordée au shell applicatif.** `ONGLETS`
  (`src/components/app-nav-shell.tsx`) ne listait que
  recherche/dictionnaire/compte — `carte` n'existait ni dans `OngletRacine`
  ni dans le tableau. Pire : `src/app/carte/page.tsx` ne montait ni
  `<AppHeader>` ni `<AppNavShell>` du tout ; le commentaire du fichier disait
  encore *« il n'est pas l'écran final »*, resté vrai littéralement alors que
  l'étape 4 du doc 20 avait été déclarée close le 16/09. Corrigé : `carte`
  rejoint `OngletRacine`/`ONGLETS` (icône `Map` de lucide-react), et
  `CarteDemo` (`src/app/carte/carte-demo.tsx`) monte désormais
  `<AppHeader variant="root" actif="carte" titre="Carte des parlers" />`
  **à l'intérieur** du conteneur qui porte `md:pl-20 lg:pl-56` — pas avant
  lui, sous peine de reproduire exactement le bug du 14/09 (header
  recouvrant le rail sur desktop) que cette même session avait déjà corrigé
  ailleurs.
- **Le dropdown de suggestions passait sous la carte** parce que Leaflet pose
  des panes de contrôle jusqu'à `z-index: 1000` (`.leaflet-top`/
  `.leaflet-bottom`, les boutons +/-), et ni `<main>` ni le conteneur Leaflet
  lui-même ne créent de contexte d'empilement propre — le `z-10` du dropdown
  (`carte-demo.tsx`) se comparait donc directement à ces panes, dans le même
  contexte racine, et perdait. Corrigé en `z-[1001]`, au-dessus du plafond
  connu de Leaflet.
- **Vérifié** : `tsc --noEmit` propre, `pnpm build` a régénéré les 966/966
  pages (seul l'EPERM symlink Windows connu suit). Poussé sur `dev`
  (`72c8015`), déploiement confirmé par `updated_at` Coolify avancé avant
  tout contrôle.
- **Vérifié à l'écran, en conditions réelles** (Chrome piloté, session de
  John, `elsass-dico-dev.theelsassisch.com`) : « Carte » visible dans le
  rail à côté de Recherche/Dictionnaire/Mon espace, clic → `/carte` s'ouvre
  avec l'onglet actif en surbrillance, header et rail correctement placés
  (aucun recouvrement) ; saisie « bonjour » dans le champ de recherche → le
  dropdown de suggestions s'affiche **au-dessus** de la carte, lisible et
  cliquable ; clic sur une suggestion → bascule vers « Carte de « bonjour » »
  avec les quatre formes listées sans lieu, comme attendu.
- **Leçon distincte du bug lui-même** : une vérification à l'écran ne
  couvre que ce qu'elle exerce. Visiter une URL directement prouve que
  l'écran marche, jamais qu'on peut l'atteindre depuis le reste de l'app —
  il faut aussi cliquer depuis la nav, au moins une fois, pour un écran
  destiné à être une destination permanente.

### Un troisième bug de la même famille, trouvé aussitôt : la carte passait par-dessus le footer mobile

Retour de John dans la foulée du correctif ci-dessus : « la carte passe par
dessus le footer en mobile ». Même mécanisme que le dropdown, une couche
plus profonde : Leaflet pose ses panes internes (`.leaflet-overlay-pane`,
`.leaflet-marker-pane`, `.leaflet-top`/`.leaflet-bottom`…) avec des z-index
allant de 400 à 1000, **sans jamais les confiner dans son propre
conteneur** — ni `<main>`, ni la boîte `overflow-hidden` qui entoure la
carte ne créent de contexte d'empilement. Ces z-index se comparaient donc
directement au reste de la page dans le contexte racine : la barre
d'onglets mobile fixe (`AppNavShell`, `z-30`) perdait face au contenu de la
carte dès que leurs rectangles se chevauchaient à l'écran, quel que soit
l'ordre du DOM.

- **Corrigé à la racine plutôt qu'au symptôme** : `isolate` (CSS
  `isolation: isolate`) sur le conteneur Leaflet lui-même
  (`src/components/carte-parlers.tsx`), pas un z-index plus élevé sur
  chaque élément concurrent un par un. Toute la pile interne de Leaflet
  (jusqu'à 1000) reste désormais confinée dans son propre contexte
  d'empilement, quel que soit ce qui l'entoure — le correctif du dropdown
  (`z-[1001]`, plus haut) reste en place mais devient redondant : avec
  `isolate`, la carte ne fuit plus nulle part.
- **`tsc --noEmit` propre, `pnpm build` a régénéré les 966/966 pages** (seul
  l'EPERM symlink Windows connu suit). Poussé sur `dev` (`eb003de`).
- **Outillage** : `resize_window` (Chrome piloté) n'a eu aucun effet sur
  cette session — la fenêtre est restée bloquée à 1884×876 quelle que soit
  la taille demandée, contrairement aux sessions précédentes. Plutôt que de
  deviner, vérifié le mécanisme directement : la vraie barre d'onglets
  mobile existe déjà dans le DOM à toute largeur (juste masquée par
  `md:hidden`), donc forcée visible par script, puis la page scrollée pour
  que le rectangle de la carte chevauche géométriquement celui de la barre.
  `document.elementFromPoint()` au centre de la zone de chevauchement a
  rendu un lien de la barre de nav, pas un élément Leaflet — la barre gagne
  désormais, dans l'exact scénario qui produisait le bug. Vérification au
  mécanisme plutôt qu'à l'œil, faute d'un vrai viewport mobile disponible
  dans cette session ; à confirmer visuellement par John sur un téléphone
  réel ou un DevTools local.

## La recherche de mot sur la carte devient un écran de contribution, sans scroll (17/09/2026)

Troisième retour de John dans la même série. La recherche d'un mot sur
`/carte` était globale depuis le 16/09 (n'importe quel lemme, pas seulement
les toponymes), mais l'écran gardait trois réflexes hérités du prototype
villages : un texte de retour qui ne servait qu'à naviguer, un paragraphe
d'intro figé en haut, et une hauteur de carte fixe (`h-[70vh]`) qui
scrollait la page entière sur petit écran.

- **« ◀ Retour à la carte des villages » remplacé par un panneau de
  contribution.** `pointsMotAction()` (`src/app/actions/carte.ts`) expose
  désormais, pour chaque variante du mot actif, son `id`, son nombre de
  villages et si le membre courant l'a déjà votée (`VarianteMot`) — avant,
  seules des chaînes de formes sortaient, sans de quoi brancher un geste.
  Le panneau réutilise **tels quels** `VoteVariante` et `NouvelleVariante`
  (`src/app/entree/[id]/`), les mêmes composants que la fiche de mot,
  plutôt que d'en écrire une version dédiée à la carte.
- **`onSucces` optionnel ajouté aux deux composants**, par défaut
  `router.refresh()` (comportement d'origine, inchangé sur /entree/[id]) :
  la carte charge ses données par Server Action côté client
  (`useListeMemorisee`), pas par le rendu serveur de la page, donc
  `router.refresh()` n'y aurait rafraîchi qu'un composant serveur trivial —
  `rafraichirMot` (le `rafraichir()` du hook) est passé à la place.
  Aucun changement de comportement pour l'écran existant.
- **Le texte d'intro fixe est retiré**, remplacé par un bouton carré « ? »
  à droite de la barre de recherche, qui ouvre une modal (« Comment lire
  cette carte ») avec le mode d'emploi — écrit en position/rôle générique,
  jamais un chiffre figé (« 819 villages… ») qui se serait périmé au
  premier import.
- **Plus de scroll de page.** L'écran passe de `min-h-screen` (page qui
  défile) à `h-dvh flex flex-col overflow-hidden` (hauteur de viewport
  fixe) : la carte n'a plus de hauteur en `vh` mais `flex-1 min-h-0`, elle
  prend ce qui reste après le header, la barre de recherche, le panneau de
  contribution (s'il est ouvert) et le pied de page. Le panneau de
  contribution garde son propre défilement interne (`max-h-[32vh]
  overflow-y-auto`) : un mot à beaucoup de variantes doit faire défiler
  CE panneau, jamais repousser la carte hors de l'écran ni la page
  entière — `overflow-hidden` sur le conteneur racine est le filet de
  sécurité si jamais un budget de hauteur était mal calculé quelque part.
- **`tsc --noEmit` propre, `pnpm build` a régénéré les 966/966 pages**
  (seul l'EPERM symlink Windows connu suit). Poussé sur `dev` (`1ab29f4`).
- **Vérifié à l'écran, en conditions réelles** (Chrome piloté, session de
  John) : texte d'intro disparu, bouton « ? » à sa place, modal lisible
  par-dessus la carte ; recherche « bonjour » → panneau avec les quatre
  formes et leur bouton « + Chez moi aussi », formulaire « Ça se dit
  autrement chez moi ? » ; ajout d'une forme de test
  (« zzz-test-carte-a-supprimer ») → toast, puce avec vote déjà vert,
  point sur la carte, **rafraîchi sans recharger la page** (preuve que
  `onSucces`/`rafraichirMot` fonctionne réellement, pas seulement en
  théorie) ; forme supprimée juste après par script direct en base
  (`Variante.delete`, cascade sur son `Temoignage`) — page rechargée,
  retour exact aux 819 points d'avant. Toute la mise en page (recherche,
  panneau, carte, pied de page) a tenu dans un seul écran sans scroll à
  1568×682.

### Bug trouvé aussitôt : la barre de recherche décalée par rapport au bouton « ? »

Retour de John : la barre de recherche n'était pas alignée avec le bouton
« ? », visiblement décalée vers le bas. Cause : le conteneur portait
`space-y-1`, une classe qui ajoute une marge-top à chaque enfant suivant le
premier — sur la seule base de l'ordre des enfants dans le DOM, sans
regarder s'ils sont réellement dans le flux visuel. Le tout premier enfant
était le `<label htmlFor="carte-recherche-mot" className="sr-only">`
(nécessaire pour l'accessibilité du champ, jamais affiché) : `sr-only` le
rend `position: absolute` et le retire du flux, mais `space-y-1` lui
appliquait quand même sa règle, poussant la barre de recherche (le second
enfant, réellement affiché) de quelques pixels vers le bas — le bouton
« ? », lui, sans ce conteneur, restait à sa position d'origine.

- **Corrigé en retirant `space-y-1`** (`src/app/carte/carte-demo.tsx`) :
  inutile ici, un seul enfant du conteneur est réellement dans le flux.
  Leçon générale au-delà de cet écran : `space-y-*`/`gap` sur un conteneur
  qui mélange un label `sr-only` et du contenu visible peut créer ce même
  décalage fantôme — à vérifier si un futur écran combine les deux.
- **`tsc --noEmit` propre, `pnpm build`** a régénéré les 966/966 pages
  (seul l'EPERM symlink Windows connu suit). Poussé sur `dev` (`9ebee3c`).
- **Vérifié à l'écran** (Chrome piloté, `elsass-dico-dev.theelsassisch.com/carte`,
  déploiement confirmé par `updated_at` Coolify avancé avant tout
  contrôle) : capture zoomée sur la ligne barre de recherche + bouton —
  les deux éléments sont maintenant sur la même ligne, bords haut et bas
  alignés au pixel.

## `dev` refusionné dans `main` (17/09/2026)

**PR #46** (`dev` → `main`), fusionnée par commit de merge (`b7145b3`) —
même méthode que PR #45 du 14/09, pas de squash, pour garder l'historique
détaillé que ce fichier référence commit par commit. `main` était à 50
commits de retard, couvrant toute la session du 17/09 documentée
ci-dessus : la carte raccordée à la nav, l'isolation du contexte
d'empilement de Leaflet, la contribution directe sur la recherche de mot,
l'écran sans scroll, et les deux corrections d'alignement/z-index qui ont
suivi.

- Branches locales mises à jour (`main` fast-forward sur `origin/main`,
  retour sur `dev` pour la suite du travail).
- **Déploiement Coolify de `elsass-dico:main` confirmé** par `updated_at`
  avancé (16:03:51 → 19:16:43) après la fusion — même léger décalage entre
  « fusionné » et « déployé » que le 14/09, pas un signe de panne.
- **Vérifié sur l'artefact réel, en `curl`** (pas de session sur ce
  domaine dans cette session) : `/` → 200 (présentation publique) ;
  `/recherche`, `/dictionnaire`, `/carte` → 307 vers `/login` (barrière
  d'auth active, rien ne fuite) ; `/village/colmar-68066`, `/sources` →
  200. Aucune régression de routage détectée après la fusion.
- **Non vérifié à l'écran sur `elsass-dico.theelsassisch.com`** : le code
  fusionné est strictement identique à celui déjà vérifié à l'écran sur
  `dev` à chaque étape de cette session — le seul risque propre à la
  fusion était un problème de build/déploiement, écarté par le test de
  fumée ci-dessus.

## Home publique : vitrine de mots et recherche village/prénom (18/09/2026)

Retour de John sur l'auto-inscription (le bouton « Créer un compte » renvoie
déjà vers Odoo, volontairement sans lien de retour — Odoo sert de SSO à
d'autres projets, on n'y bricole rien) : la vraie question était la home non
connectée elle-même. Elle existait depuis le 13/09 (doc 20, étape 3) mais ne
montrait qu'un argumentaire et deux boutons — jamais un seul mot alsacien. Un
visiteur qui arrivait dessus ne voyait rien du dico, seulement qu'il devait se
connecter.

- **Deux ajouts, choisis pour rester dans la doctrine « compte obligatoire »**
  du doc 20 plutôt que de l'entamer : une vitrine statique et une recherche
  interactive, toutes deux **sans session**.
- **Vitrine** (`motsVitrineAction()`, `src/app/actions/accueil.ts`) : dix mots
  de base de tout cours de débutant (bonjour, bonsoir, au revoir, merci,
  pardon, oui, non, ami, maison, famille), choisis après une mesure en base
  (script jetable, lecture seule) plutôt que devinés — certains candidats
  évidents (« s'il vous plaît », « bienvenue », « village ») n'existent pas
  encore dans la base et ont été écartés, pas inventés. Identifiés par
  `(cle, contexte, type)` — la clé naturelle `@@unique` du schéma — plutôt que
  par UUID, qui ne survit pas à une redérivation complète (leçon du 12/09).
  Les formes affichées viennent de la base à chaque appel ; rien n'est codé en
  dur (règle 1).
- **Recherche** (`rechercherAccueilAction()`, même fichier) : restreinte aux
  deux collections déjà publiques sans compte (communes avec forme attestée →
  `/village/[slug]`, prénoms attestés → `/prenom/[slug]`) — jamais le
  dictionnaire entier, qui reste derrière `/recherche` et le login. Chaque
  suggestion mène donc à une vraie fiche, jamais à un mur de connexion
  surprise. Requête SQL brute avec `immutable_unaccent` + `similarity`, même
  patron que `rechercherAction()` (migration `unaccent`/`pg_trgm` du 13/09) —
  vérifiée en base dans les deux sens (« sélestat » et « sélestat » trouvent
  tous deux Sélestat).
- **Les cartes de la vitrine ne sont pas des liens.** `/entree/[id]` est
  authentifié ; en faire des liens aurait renvoyé un clic vers `/login` sans
  contexte — exactement le défaut que cet écran corrige. La vitrine se
  contente de montrer, la recherche est le seul chemin interactif.
- **Composant client** (`src/app/recherche-accueil.tsx`) : même patron
  debounce 250 ms + `useListeMemorisee`/`cleCache` que la recherche de mot sur
  `/carte` (16/09) — repris tel quel plutôt que réinventé.
- **Vérifié** : `tsc --noEmit` propre, `pnpm build` a régénéré les 966/966
  pages (seul l'EPERM symlink Windows connu suit). Poussé sur `dev`
  (`191cfbc`), déploiement confirmé par `updated_at` Coolify avancé
  (19:16:43 → 16:05:54) avant tout contrôle.
- **Vérifié à l'écran** (Chrome piloté, `elsass-dico-dev.theelsassisch.com/`) :
  la vitrine affiche ses dix mots avec formes réelles et badges de confiance
  (« buschur · 2 sources », etc.) ; recherche « colmar » → suggestion
  « Colmar · Haut-Rhin » → clic → `/village/colmar-68066` en 200, sans aucune
  redirection vers `/login`.

### Refonte UI/UX de la home, retrait de l'argument ORTHAL (18/09/2026)

Deuxième retour de John le même jour, sur la version qui vient d'être livrée :
le pitch disait encore « en graphie ORTHAL », périmé depuis le 11/09
(« ORTHAL devient secondaire comme arbitre », plus de forme canonique) — et
les deux boutons `Se connecter`/`Créer un compte`, empilés pleine largeur
juste sous la vitrine, « font tache et désordonné ». Passé par le skill
`impeccable` (mode Persuade, refinement — le contenu et les fonctions
restent, seule la présentation change).

- **Copie réécrite** autour de ce que le produit vend réellement : aucune
  forme n'est « la bonne », chaque village garde la sienne. Nouveau titre
  (« Le français-alsacien, village par village. ») et nouveau sous-texte, sans
  aucune mention d'ORTHAL — la graphie reste documentée dans
  `documentation/orthal/` pour qui construit le dico, elle n'a plus à figurer
  dans l'argumentaire d'un visiteur.
- **Hiérarchie Persuade** : un seul bouton plein (« Créer un compte », l'action
  de croissance) plutôt que deux boutons de poids égal. « Se connecter »
  redescend en lien discret dans une barre du haut, pour qui revient déjà
  équipé d'un compte — il n'a plus besoin de rivaliser visuellement.
- **Rythme de page** : la recherche et la vitrine passent chacune dans leur
  propre section avec un vrai titre (`<h2>`), la recherche encadrée d'un
  panneau `bg-neutre-50` pour la distinguer du reste — plutôt que tout
  empiler sur fond blanc uniforme, la source du « désordre » signalé.
- **Détecteur mécanique impeccable** (`impeccable detect --json`) : aucun
  défaut relevé sur les deux fichiers touchés.
- **Vérifié** : `tsc --noEmit` propre, `pnpm build` a régénéré les 966/966
  pages (seul l'EPERM symlink Windows connu suit). Poussé sur `dev`
  (`bb33ea0`), déploiement confirmé par `updated_at` Coolify avancé
  (16:05:54 → 19:51:29).
- **Vérifié à l'écran** (Chrome piloté, `elsass-dico-dev.theelsassisch.com/`,
  desktop) : plus aucune mention d'ORTHAL ; un seul bouton plein visible,
  « Se connecter » en lien discret en haut à droite ; recherche « ambroise »
  → suggestion « Ambroise », anneau de focus doré visible. **Non vérifié en
  vrai viewport mobile** : `resize_window` (Chrome piloté) n'a eu aucun effet
  cette session, même défaut d'outillage que le 17/09 — la mise en page
  mobile (grille 2 colonnes, boutons pleine largeur) repose sur les mêmes
  classes Tailwind responsive déjà éprouvées ailleurs dans l'app, mais reste
  à confirmer par John sur un téléphone réel.

## Correction d'attribution : culture_alsace n'est pas de Raymond Matzen (18/09/2026)

Signalement de John, recherche web fournie à l'appui : le champ `nom` de la
source `culture_alsace` (le scrape de culture.alsace.pagesperso-orange.fr,
7260 entrées) créditait « Raymond Matzen », confondu avec l'universitaire
strasbourgeois du même nom (1921-2014, auteur de dictionnaires imprimés —
proverbes, gros mots alsaciens — sans aucun lien avec ce site). Le vrai
auteur est **André Nisslé** : la page d'accueil du site archivé
(elsassisch.eu) crédite elle-même ce dictionnaire comme « S elsassischa
Wärterbüach (André Nisslé) », confirmé par un reportage France Bleu Alsace de
2015 titré « le dictionnaire alsacien d'André Nisslé ».

- **Grep du dépôt entier** : une seule occurrence réelle
  (`data/sources/culture_alsace.json`, champ `nom`) — le seul autre résultat
  (« Matzenheim », une commune du 67) est un faux positif. Aucune mention
  dans le code, les migrations, la doc ou une page « à propos ».
- **Pas de champ `auteur` dédié sur le modèle `Source`** (`prisma/schema.prisma`) :
  l'attribution vit dans le texte libre du champ `nom`
  (« Culture Alsace (site de X et contributeurs) »), affiché tel quel sur
  `/sources` et `/admin/sources`. C'est bien le « libellé affiché » que la
  correction devait viser, pas un identifiant technique — `code:
  "culture_alsace"` n'a pas bougé, aucune référence dans `attestations` ou
  `temoignages` n'est affectée.
- **Corriger le JSON ne suffisait pas** : `scripts/importer-data.mts` est
  idempotent par `code` et ne réécrit jamais un `Source` déjà présent en base
  (`if (existante) { ...; continue }`) — un simple commit du fichier n'aurait
  rien changé à l'écran tant qu'un réimport complet n'a pas lieu. Corrigé
  aussi par une mise à jour directe du champ `nom` en base (script jetable,
  supprimé après usage), sur le même principe que les autres corrections
  ponctuelles de cette session.
- **`dev` et `main` partagent la même base** : la mise à jour en base a donc
  corrigé l'affichage sur les deux domaines en un seul geste, vérifié en
  `curl` sur `elsass-dico-dev.theelsassisch.com/sources` **et**
  `elsass-dico.theelsassisch.com/sources`. Le fichier JSON, lui, ne vit pour
  l'instant que sur `dev` — il rejoindra `main` à la prochaine fusion, sans
  urgence puisqu'il ne pilote qu'un futur réimport, jamais l'écran actuel.
- Une note de traçabilité a été ajoutée directement dans le champ `notes` du
  JSON (avec les deux preuves ci-dessus), pour qu'une relecture future ne
  réintroduise pas « Matzen » sans revérifier.

**Deuxième retour de John, même jour** : le nom disait encore « site d'André
Nisslé **et contributeurs** », alors que Nisslé est décédé (un article France
Bleu ultérieur, sur la réédition papier de son « Lehrstuwa », le nomme « le
regretté André Nisslé » — date de décès non trouvée). Vérifié avant de
corriger : la balise META `Author` de la page archivée (elsassisch.eu) ne
nomme qu'André Nisslé, aucun contributeur — « et contributeurs » n'était donc
pas seulement daté (site non maintenu, déjà noté), il affirmait quelque chose
que la source elle-même ne dit pas. Retiré du `nom`
(→ « Culture Alsace (site d'André Nisslé) ») dans le JSON et en base, même
mécanisme que la correction précédente.

## Clôture de session (18/09/2026)

Neuf commits sur `dev` depuis la dernière fusion (PR #46, 17/09), pas encore
proposés à `main` : la home publique enrichie (vitrine + recherche
village/prénom), sa refonte UI/UX, et les deux correctifs d'attribution
`culture_alsace`. Tout est vérifié à l'écran ou sur l'artefact déployé (cf.
sections ci-dessus), rien n'est laissé à moitié fait — mais le code de
`elsass-dico.theelsassisch.com` ne reflète pas encore la nouvelle home, à la
différence des deux correctifs d'attribution (déjà visibles sur `main`
puisqu'ils touchaient la base, partagée entre les deux applications
Coolify, et non le code).

État exact : `git log origin/main..origin/dev --oneline` liste `191cfbc` →
`fde9eeb`. Aucun commit ne divergeait sur `main`, donc une PR future s'y
fusionnerait par fast-forward ou simple merge commit, comme les PR #45 et
#46. Reste hors du périmètre de cette session, comme documenté depuis le
12-13/09 : auto-inscription Odoo, aire linguistique du 57, gameplay.

**Fusionné dans la foulée, sur demande de John** : PR #47 (`dev` → `main`),
fusionnée par commit de merge (`ec6167b`) — même méthode que les PR #45/#46.
Déploiement Coolify de `elsass-dico:main` confirmé par `updated_at` avancé
(19:16:43 → 22:21:54). **Vérifié sur l'artefact réel** (`curl`) : `/` → 200
et sert la nouvelle home (« village par village », vitrine, recherche) ;
`/recherche` → 307 vers `/login` (barrière d'auth intacte) ;
`/village/colmar-68066` → 200 ; `/sources` affiche « Culture Alsace (site
d'André Nisslé) ». `main` et `dev` sont maintenant alignés.

## Revue qualité thermo-nucléaire du code applicatif (19/09/2026)

Première revue de ce type sur ce projet, demandée hors de tout chantier de
fonctionnalité — audit de l'ensemble du code applicatif (~6000 lignes hors
Prisma généré et composants shadcn vendus), pas d'un diff. Verdict global :
base disciplinée, aucune régression structurelle trouvée. Trois findings
mineurs, tous corrigés :

- **Motif garde-admin dupliqué 3×** (`admin/page.tsx`, `admin/sources/page.tsx`,
  `admin/signalements/page.tsx`) : `estAdmin` + clé de cache + toast d'erreur +
  repli `[]`, recopié à l'identique sur les trois écrans. Extrait dans
  `src/hooks/use-liste-admin.ts` — même seuil que celui déjà appliqué à
  `CarteVariante` le 13/09 (« trois écrans l'affichent, ce qui justifie
  l'extraction »).
- **Ternaire département** dans `entree/[id]/page.tsx` réinventant
  `LIBELLES_DEPARTEMENT`, déjà importé dans le même fichier et déjà réutilisé
  par `village/[slug]/page.tsx`. Remplacé par une relecture de la table.
- **`.find()` linéaire évitable** dans `scripts/deriver.mts` (complétion des
  articles au rejeu) : une Map indexée par la même clé existait déjà juste
  au-dessus pour un besoin voisin (résolution d'id des témoignages), mais ne
  portait que l'`id` — la boucle de complétion refaisait un balayage linéaire
  de ~41 600 lignes pour chacune des ~8 886 lignes à article. Fusionné en une
  seule Map portant l'enregistrement complet.

**Un deuxième passage a revu la correction elle-même** (auto-relecture, avant
tout commit) : `useListeAdmin()` tel qu'écrit au premier jet était générique
sur la forme brute de chaque action (`R extends {succes:true}|{succes:false}`),
ce qui forçait deux paramètres de type explicites à chaque appel et un cast
interne (`as Extract<R,...>`) — TypeScript ne *narrow* pas un paramètre
générique contraint à une union comme il narrow une union concrète. Corrigé en
contractualisant le hook sur une forme uniforme `{succes:true; liste:T[]} |
{succes:false; erreur}` : chaque écran normalise le champ propre à son action
(`membres`/`sources`/`signalements` → `liste`) dans un adaptateur inline d'une
ligne, le hook n'a plus qu'un seul paramètre de type et aucun cast. Leçon
générale : une revue de qualité doit se retourner sur son propre correctif
avant de le considérer clos, pas seulement sur le code d'origine.

**Vérifié aux deux passages** : `pnpm run typecheck` (app + scripts, deux
`tsconfig` distincts) et `pnpm build` (966/966 pages) propres, seul l'EPERM
symlink Windows connu suit.

Commité (`5ffe53d`) et poussé sur `dev`, puis fusionné dans `main` sur demande
de John : **PR #48**, commit de merge `182dd49` — même méthode que les PR
#45-47. **Déploiement Coolify non confirmé à la clôture** : `updated_at` de
`elsass-dico:main` relu juste après la fusion (03:29:28Z) affichait encore
01:37:10Z, donc antérieur au merge — contrairement aux fusions précédentes, le
redéploiement automatique n'était pas encore parti au moment de vérifier. Un
`curl` sur `/`, `/admin` et `/village/colmar-68066` a rendu les codes attendus
(200/307/200), mais ça ne distingue pas l'ancien code du nouveau : ces trois
changements sont des refactors purs, sans aucun effet observable côté écran.
**À confirmer à la prochaine session** : que `elsass-dico:main` a bien
redéployé depuis, en relisant `updated_at` avant tout autre contrôle.

## Audit technique, XSS corrigée, dix points d'accessibilité/performance, trois retours UX (21-22/09/2026)

Première revue `/impeccable audit` sur ce projet. Détecteur mécanique
(`impeccable detect`) : zéro finding sur tout `src/`. Le reste vient d'une
lecture manuelle, dimension par dimension, avec vérification directe dans le
code de chaque affirmation avant de la retenir.

### P0 trouvé : injection HTML stockée dans le popup de `/carte`

`src/components/carte-parlers.tsx:101` construisait le contenu du popup
Leaflet par interpolation de chaîne à partir de `Variante.forme` — un champ
enregistré **verbatim** (règle 1, jamais recadré) par `creerVarianteAction`,
sans filtrage de caractères au-delà d'une limite de longueur. N'importe quel
membre pouvait donc soumettre une forme du type `<img src=x
onerror=...>`, exécutée dans le navigateur de tout visiteur ouvrant ce
popup — vol de session possible. Seul endroit de toute l'app à construire du
HTML à la main : partout ailleurs le contenu passe par du JSX, échappé
automatiquement par React.

**Corrigé** en construisant le contenu comme de vrais nœuds DOM
(`document.createElement`/`textContent`), jamais comme une chaîne — Leaflet
`bindPopup` accepte un `HTMLElement` directement, donc aucune dépendance
d'échappement à écrire. **Vérifié par exploitation réelle** : une variante de
test portant `<img src=x onerror="window.__xss_ok=true">` insérée
directement en base (script jetable), popup affichant la charge en texte
littéral, `window.__xss_ok` resté `false`, aucun élément `<img>` créé dans le
DOM. Donnée de test supprimée aussitôt après (deux fois : une fois avant le
déploiement du correctif par prudence, une fois après vérification finale) —
le code vulnérable restait en ligne pendant l'attente du déploiement, la
fenêtre d'exposition a été traitée comme un vrai risque, pas un détail de
procédure.

### Dix points restants (5 P1, 4 P2, 1 P3), hors attribution de police Azimut

Fil conducteur : le projet a **deux familles de primitives shadcn/Radix déjà
installées et vendues** dans `src/components/ui/` mais **jamais utilisées**
— `dialog.tsx` (`@radix-ui/react-dialog`) et `command.tsx`+`popover.tsx`
(`cmdk`+`@radix-ui/react-popover`). Trois dropdowns de suggestions faits main
(`recherche-accueil.tsx`, `carte-demo.tsx`, `village-profil.tsx`) et la
modale d'aide de la carte ont été remplacés par ces primitives plutôt que de
coder un focus-trap ou une logique ARIA combobox à la main.

- **Contraste** : `text-neutre-400` (≈2,6:1, sous le seuil AA) remplacé par
  `text-muted-foreground` (≈5,4:1) dans 13 fichiers, 36 occurrences.
- **Labels non liés** sur `/entree/[id]/signaler` (`htmlFor`/`id` posés).
- **Perf carte** : le filtre local (« Filtrer les villages affichés »)
  recalculait `filtres` à chaque frappe, forçant `CarteParlers` à détruire et
  reconstruire toute la carte Leaflet (nouveau `fetch` du topojson inclus) à
  chaque caractère. Débattu 250ms, même patron que la recherche de mot
  déjà en place dans le même fichier. **Vérifié par instrumentation
  réseau** (patch de `window.fetch` injecté en console) : 6 frappes rapides
  ne déclenchent plus qu'un seul rechargement, 250ms après la dernière.
- **Meta-description** de `layout.tsx` alignée sur la home (retrait de la
  mention ORTHAL, périmée depuis le 18/09).
- **`aria-current`** sur la lettre active de l'alphabet A-Z ; **cibles
  tactiles** agrandies (puces A-Z 32→36px, bouton de vote 32→36px, boutons ×
  de la carte 24→32px) ; **tableaux admin** dégradés sous `md` (colonnes
  secondaires masquées plutôt que simple `overflow-x-auto`) ;
  **`prefers-reduced-motion`** ralentit spinner/squelette au lieu de les
  figer à `0.01ms` (le kill total aurait supprimé le signal « chargement en
  cours » sans rien y substituer).

**Bug trouvé en vérifiant à l'écran, corrigé dans la foulée** : le premier
passage posait un `id`/`htmlFor` manuel sur chaque `CommandInput` — cmdk
génère son propre id interne (nécessaire à son câblage
`aria-controls`/`aria-activedescendant`) et **ignore silencieusement** un
`id` externe. Les trois labels se sont retrouvés orphelins, pointant vers un
id que l'input réel ne portait plus. Corrigé en utilisant la prop `label` de
`<Command>`, le mécanisme prévu par cmdk lui-même pour un libellé accessible
non affiché — trouvé en lisant `node_modules/cmdk/dist/index.d.ts` plutôt que
deviné. Leçon : un id/label posé à la main sur un composant tiers qui gère
déjà sa propre accessibilité interne peut se faire silencieusement écraser ;
vérifier l'API du composant avant de reproduire un patron qui marche ailleurs
dans le même fichier.

**Vérifié à l'écran, point par point** (Chrome piloté, `dev` déployé) :
rendu visuel identique aux 3 dropdowns et à la modale ; navigation clavier
(flèches, Entrée, Échap) fonctionnelle sur les 3 combobox, capacité neuve
absente avant ; focus trap et **restauration du focus sur le bouton « ? » à
la fermeture** de la modale (gain réel, l'implémentation manuelle ne le
faisait pas) ; clic extérieur ferme sans effacer le texte tapé.

**Hors périmètre**, sur décision de John : l'attribution de la police
Azimut (licence CC BY-ND 4.0 jamais créditée nulle part) — il en prépare une
nouvelle et gère ce point séparément.

### Trois retours UX après usage réel

1. **« Ton village » (Mon espace)** : le texte décrivait le mécanisme sans
   jamais dire qu'il faut choisir son village pour pouvoir y rattacher des
   formes. Reformulé pour dire l'action d'abord, puis pourquoi.
2. **Carte** : retaper un mot dans le champ de recherche pendant qu'un mot
   est déjà affiché ne rouvrait jamais les suggestions
   (`popoverMotOuvert` exigeait `!motActif`, jamais remis à `null` par la
   frappe) — il fallait cliquer le bouton × d'abord. Corrigé en vidant
   `motActif` dès la première frappe, comme le bouton × le fait déjà.
3. **Pages publiques `/village/[slug]` et `/prenom/[slug]`** : aucun header,
   aucun moyen de revenir en arrière, qu'on y arrive depuis la recherche de
   la home ou directement par un lien externe (Google, partage). Ajout
   d'`AppHeader` en mode empilé avec `backHref="/"` fixe, même patron que
   `/login` — pas `retourHistorique`, puisque ces fiches sont aussi bien
   atteintes sans historique interne que depuis la home.

**Retour de John pendant la rédaction du texte du point 1** : jamais de
tiret long (« — ») dans la copie affichée à l'écran, indépendamment de sa
justesse grammaticale — reformulé en deux phrases courtes.

**Vérifié à l'écran** (Chrome piloté, `dev` déployé) : nouvelle phrase
affichée ; recherche « bonjour » puis, sans cliquer ×, « salaire » directement
dans le même champ — les nouvelles suggestions apparaissent et la sélection
fonctionne ; `/village/colmar-68066` et `/prenom/ambroise` affichent un
chevron retour fonctionnel.

**Quatre commits sur `dev`** : `4528880` (XSS), `1ad616f` (dix points),
`7bbd1e7` (correctif label cmdk), `b4aedcb` (trois retours UX). `pnpm run
typecheck` et `pnpm run build` (966/966 pages) propres après chaque groupe,
pas seulement en fin de session.

## Deuxième revue thermo-nucléaire, appliquée (23/09/2026)

Revue du lot audit/XSS/UX du 21-22/09 (`4528880` → `b4aedcb`). Verdict : ce
lot soignait des symptômes à trois endroits là où une cause unique existait.
Tout est appliqué dans `5585055`.

- **La carte ne se reconstruit plus.** `CarteParlers` avait un seul effet
  `[points, couleurDe]` qui créait la carte, rechargeait le fond et remettait
  le cadrage sur toute l'Alsace à chaque changement de points. Le débounce du
  filtre, ajouté le 21/09, espaçait les reconstructions sans en supprimer la
  cause. Et un membre zoomé sur son coin perdait sa vue **à chaque vote**
  (`rafraichirMot` → nouveaux points). Désormais : un effet `[]` crée la carte
  et le fond une fois, un `L.layerGroup()` porte les marqueurs, un second effet
  les repose. Le débounce du filtre disparaît, et la carte reste montée pendant
  les chargements (indicateur superposé au lieu de `<Cadre>`).
- **`ChampSuggestions`** (`src/components/champ-suggestions.tsx`) remplace les
  trois combobox recopiées (home, carte, Mon espace) et leurs trois modèles
  d'ouverture. **`ui/command.tsx` revient à sa version shadcn d'origine** : les
  props `wrapperClassName`/`showIcon` n'existaient que pour être désactivées
  par leurs trois seuls appelants. Au passage : cliquer dans son propre champ
  ne referme plus la liste, les champs de la carte et du village ont enfin un
  anneau de focus, et un chargement affiche « Chargement… » plutôt
  qu'« Aucun résultat. ».
- **Bug réel trouvé en vérifiant : Entrée ne faisait rien sur la home.** Les
  suggestions étaient des `<Link>` en `asChild` sans `onSelect`, or cmdk ne
  déclenche que `onSelect` à l'Entrée. Confirmé sur la production (ancien
  code) : suggestion « Colmar » sélectionnée, Entrée, on reste sur `/`. Sur
  `dev` : `/village/colmar-68066`. Le choix passe maintenant par
  `router.push`.
- **Piège d'outillage** : la touche « Return » du navigateur intégré n'arrive
  pas comme `Enter` à cmdk. Le premier test de la production, fait avec elle,
  ne prouvait donc rien. Refait avec un vrai `KeyboardEvent` `key: "Enter"`
  sur les deux déploiements avant de conclure.
- **`useRequeteDebattue`** (`src/hooks/`) remplace quatre débounces recopiés
  (carte, home, `/recherche`). Le vidage est immédiat, seul l'envoi attend.
- **`CarteDemo` découpé** : `AideCarte` (un `Dialog` non contrôlé posé à côté
  de son bouton : `DialogContent` passe déjà par un portail, englober tout
  l'écran n'avait aucune raison d'être) et `PanneauContribution`.
- **`FichePublique`** habille village, prénom et désormais `/sources`, qui
  n'avait aucun chevron retour. `cn()` factorise les puces A-Z et le bouton de
  vote, dont la base avait dû être modifiée trois fois le 21/09.

**Vérifié** : `pnpm run typecheck` propre, `pnpm build` 966/966 (seul l'EPERM
symlink Windows connu suit). **À l'écran**, Chrome piloté avec la session de
John sur `dev` : zoom deux fois, filtre « heim » → 223 points, **même
conteneur Leaflet (marqué avant le filtre), même translation, un seul
chargement du topojson** ; recherche « bonjour » → liste au-dessus de la
carte, clic → panneau des quatre formes ; vote sur « buschur » → 1 point à
Mundolsheim, cadrage intact, puis vote retiré (retour à 0, rien laissé en
base) ; × → retour aux 223 villages filtrés ; « ? » → modale, Échap, focus
rendu au bouton. Mon espace : liste ouverte au focus, reclic dans le champ →
toujours ouverte, « mundol » + Entrée → « Mundolsheim (67) » choisi, puis
Annuler (aucune écriture).

**Resté ouvert, noté sans être corrigé** : les fiches publiques (et `/login`,
depuis plus longtemps) portent deux `<h1>`, celui de l'en-tête empilé et celui
de la page. L'en-tête empilé est le seul titre des écrans admin, donc on ne
peut pas le rétrograder partout. Il faudrait soit une prop dédiée, soit
retirer le grand titre de la page : c'est une décision de mise en page, pas un
correctif.

## PRODUCT.md et passe de copie (23/09/2026)

`/impeccable init` a produit `PRODUCT.md` avec John. Ce fichier résume pour
le travail de design et renvoie au doc 20 et à ce fichier, qui font foi.
Trois réponses de John y sont consignées : le membre construit et situe son
propre parler (les sources écrites sont le socle, plus la seule vérité) ;
**l'alsacien unifié reste le but final**, la carte en est la matière
première ; tutoiement partout et jamais de tiret long à l'écran. Deux points
restent **ouverts** : qui tranche entre apprenant et locuteur, et comment un
standard sera tiré de la carte.

`/impeccable clarify` a appliqué cette voix dans la foulée (PR #51,
`37181a5`) : plus aucun « — » dans le texte affiché ni dans les titres
d'onglet, tutoiement des trois messages de connexion qui vouvoyaient, une
consigne de reprise sur chaque échec d'enregistrement, et des descriptions
de fiches qui citent toutes les formes au lieu d'un « nom alsacien » au
singulier. Vérifié sur le HTML servi : zéro tiret long sur les pages
publiques.

**Tranché par John le même jour** : « Recoupé à partir de sources écrites
et de témoignages de locuteurs », qui décrivait la doctrine d'avant le 11/09,
devient « Tiré de sources écrites et des Alsaciens qui le parlent » (home et
meta-description). **Reste ouvert** : « En continuant, tu acceptes nos
conditions » sur `/login` ne renvoie à rien, The Elsassisch n'a pas encore de
CGU (seulement mentions légales, CGV, retours, cookies). John a créé la page, commune à toutes les apps.

### CGU publiées, `/login` relié (23/09/2026)

Texte rédigé avec John et publié sur https://www.theelsassisch.com/cgu (vue
Odoo `ir.ui.view` 6479, bloc « Texte »), vouvoiement comme les autres pages
légales du site. Trois choix de John : **licence non exclusive** sur les
contributions ; **contributions gardées sous forme anonyme** à la suppression
d'un compte ; **aucune gestion de l'âge** (une phrase renvoie l'accord
parental des moins de 15 ans à l'utilisateur, l'éditeur ne vérifie rien).
`/login` relie « conditions générales d'utilisation » à cette page
(`URL_CGU`, `src/lib/odoo.ts`).

**Écart à combler avant la première demande de suppression** : les CGU
promettent l'anonymisation, mais le code efface encore les témoignages d'un
membre en cascade (`Temoignage.membre`, `onDelete: Cascade`), et le CHECK
`chk_temoignage_source_ou_locuteur` exige un membre pour un témoignage de
locuteur. Aucune suppression n'est possible depuis l'app aujourd'hui (elle
passe par un email), donc rien ne casse, mais la migration doit précéder la
première demande. **Décidé par John : « on fera la modif de la DB après ».**

### Anonymisation faite (24/09/2026)

Écart comblé le lendemain, à la demande de John. Migration
`20260924120000_anonymiser_temoignages` : la clé étrangère témoignage → membre
passe de `CASCADE` à `SET NULL`, et `chk_temoignage_source_ou_locuteur`
reconnaît un témoignage parlé à sa **commune**, avec ou sans membre (sans =
un membre parti). Les variantes créées étaient déjà en `SET NULL` ; les
signalements restent en `CASCADE` (messages à motif libre, pas des
contributions au dictionnaire).

- **Suppression sur demande** : `scripts/supprimer-membre.mts <email>`, à
  blanc par défaut, `--confirmer` pour écrire. Transaction qui annule tout si
  un seul témoignage disparaît au lieu d'être anonymisé ; refuse de supprimer
  le dernier admin. **Le compte Odoo reste à supprimer à la main**, sinon la
  personne peut se reconnecter et un membre vierge est recréé. Sa session en
  cours (30 min au plus) n'est pas révoquée, mais toute écriture relit le
  membre en base et échoue.
- `scripts/verifier-derivation.mts` compte les témoignages parlés par
  `commune_id`, plus par `membre_id`.
- **Vérifié sur la base réelle** : migration appliquée au démarrage du
  conteneur `dev` (base partagée avec `main`, changement compatible avec le
  code déjà en production) ; `confdeltype = 'n'` ; test dans une transaction
  annulée (membre créé, témoignage, membre supprimé → témoignage gardé,
  `membre_id` nul, village intact, rien d'écrit) ; `verifier-derivation`
  entièrement vert (42 135 écrits, 1 parlé, 0 hybride) ; le script de
  suppression à blanc refuse bien le seul membre, dernier admin.

## Un seul titre par page, A-Z complet, le locuteur prioritaire (24/09/2026)

- **Plus de `<h1>` dans l'en-tête** (décision de John) : les fiches village et
  prénom, `/sources` et `/login` en portaient deux, celui de l'en-tête empilé
  et celui de la page. Le titre de l'en-tête est désormais un `<span>`, comme
  la variante racine l'a toujours été. Conséquence acceptée : les écrans
  admin et « Signaler » n'ont plus de `<h1>`, comme la carte ou le
  dictionnaire (ils ne sont pas indexés). Vérifié sur l'HTML servi par `dev` :
  un seul `<h1>` par page publique.
- **L'A-Z ignore la ponctuation de tête.** `(espèce de) tordu`, le seul lemme
  injoignable (mesuré en base), se range maintenant sous E. La lettre, le tri
  et le saut « Aller à un mot » passent tous par la même expression
  (`cleParcours()`, `src/app/actions/navigation.ts`) : si l'un s'en écartait,
  le saut tomberait sur une page qui n'affiche pas le mot. Vérifié en faisant
  tourner les vraies actions contre la base : page 12 de E, entre `espèce` et
  `espérance`, et `cytise`/`bricoler`/`ça` tombent toujours juste.
- **Le locuteur est l'utilisateur prioritaire** (décision de John) : priorité à
  sauvegarder et accumuler les parlers. Remplace l'apprenant du 02/09.
- **L'unification ne s'impose pas** (décision de John) : elle doit se faire
  naturellement et dans le temps, aucune méthode viable n'amène aujourd'hui des
  locuteurs à trancher. **Se préparer techniquement, ne rien imposer.** Piste
  notée dans Odoo 883, pas engagée : un vote retiré supprime son
  `Temoignage`, donc on perd la trace d'un village qui change de forme.
- **Consigné dans Odoo 882 et 883**, qui font foi depuis leur réécriture du
  même jour (l'exception du doc 20 est close, cf. `documentation/README.md`),
  puis dans `PRODUCT.md`.

## Préparation technique de l'unification : le journal des contributions (24/09/2026)

Suite directe de la décision du même jour (« se préparer techniquement, ne rien
imposer »). Plan validé par John, commit `0fb1eef`. Deux trous comblés, **rien
ne change à l'écran** et les compteurs restent calculés sur `Temoignage`.

- **L'historique se perdait.** Retirer un vote supprimait le témoignage,
  modifier une forme l'écrasait. Or un village qui quitte une forme pour une
  autre est le signal même d'une convergence. Table `evenements_contribution`
  (migration `20260924180000_journal_contributions`), en ajout seul : `pose`,
  `retrait`, `creation`, `modification`, écrits **dans la même transaction**
  que le geste (`votes.ts`, `variantes.ts`). `temoignageId` sans clé étrangère
  apparie une pose et son retrait ; `communeId` est le village au moment du
  geste ; `membreId` en SET NULL comme les témoignages. Un CHECK fixe la forme
  de chaque type. Rattrapage : la seule pose existante (Mundelse).
  **Journal plutôt qu'une colonne `retireLe`** sur les témoignages : celle-ci
  aurait obligé à filtrer chaque requête de comptage, et en oublier une aurait
  gonflé un compteur en silence.
- **Les contributions ne vivaient qu'en base**, en contradiction avec « la
  source de vérité est le dépôt » (12/09) : une reconstruction à neuf les
  aurait effacées. `scripts/exporter-contributions.mts` écrit
  `data/contributions/journal.jsonl` (clés naturelles, **aucun membre, dates
  au jour**, le dépôt est public) ; `scripts/importer-contributions.mts` le
  rejoue après `deriver.mts`, idempotent. **À lancer à chaque clôture de
  session qui a vu des contributions**, et avant toute opération lourde sur la
  base.
- `supprimer-membre.mts` contrôle aussi que le journal est anonymisé.
- **Vérifié** : migration validée d'abord dans une transaction annulée sur la
  vraie base, puis appliquée au démarrage du conteneur `dev`. À l'écran (session
  de John) : vote et retrait sur `buschur`, création puis modification d'une
  forme de test, six événements exacts. Reconstruction : forme de test
  supprimée en base puis recréée par l'importeur (forme actuelle, témoignage
  actif anonyme, trois événements, le vote retiré non recréé), second rejeu
  sans effet. Tout le test nettoyé ensuite (1 événement, 1 témoignage parlé,
  4 formes pour « bonjour »). `verifier-derivation` entièrement vert.
- **Fusionné dans `main` (PR #56)** : la migration était déjà dans la base
  partagée, la fusion fait journaliser aussi les gestes de la production.
- **Sauvegardes Coolify quotidiennes** (`0 3 * * *`, réglées par John), et
  **une restauration vérifiée** : la sauvegarde du jour restaurée dans une base
  VIDE (Postgres 18 jetable dans Docker, `pg_restore --exit-on-error`, code 0)
  est identique à la production table par table (nombre de lignes et empreinte
  md5 du contenu des 11 tables, extensions, 31 contraintes).
  **Piège rencontré** : un premier essai de John a restauré DANS la
  production (port 5444, ce poste n'a pas de Postgres local). Sans dégât, parce
  que tout existait déjà et que chaque `COPY` a échoué dès sa première ligne,
  mais sans rien prouver non plus. Avec `--clean`, le même geste aurait d'abord
  supprimé les tables. **Une restauration de test se fait toujours dans une
  base vide, jamais vers la production.**
- **Pas de mesure de convergence** tant qu'il n'y a pas de données : un seul
  témoignage réel à ce jour.

## Premier parcours du membre, et le faux « bug Chrome » (24/09/2026)

`/impeccable onboard`, suite de la décision « le locuteur est prioritaire ». Un
nouveau membre arrivait dans « Mon espace » devant deux compteurs à zéro et un
choix de village sans suite ; le refus « choisis d'abord ton village » était
une impasse partout ailleurs.

- **« Mon espace » devient un parcours en deux gestes** tant que le membre n'a
  rien fait (`src/app/dashboard/premiers-pas.tsx`) : choisir son village, puis
  reconnaître une forme de *bonjour*, *merci* ou *au revoir*
  (`premiersMotsAction()`, clés naturelles, formes lues en base). Chaque clic
  est un vrai vote. Le premier affiche « *märsi* se dit maintenant à
  Mundolsheim » et ouvre **`/carte?mot=<id>`**, nouveau lien direct vers la
  carte d'un mot. Décidé d'après les données, une fois par visite (le parcours
  ne disparaît pas sous les yeux au moment de la réussite), rien de stocké.
  `?premiers-pas` le force : le seul compte de la base a déjà contribué.
- **Le refus « village requis » porte un bouton** « Choisir mon village »
  (`REFUS_VILLAGE_REQUIS`, `signalerEchecContribution()`), sur la fiche et sur
  la carte.
- **Vérifié à l'écran** (session de John, `dev`) : parcours affiché, vote sur
  *märsi* → étape cochée, message de réussite, « Voir sur la carte » → carte de
  *merci* avec 1 point à Mundolsheim ; rendu 375 px vérifié dans un cadre de
  cette largeur (`resize_window` inerte). Vote retiré et ses deux événements
  effacés du journal ensuite. **Non vérifié** : l'étape 1 à vide (le seul
  compte a déjà un village), qui réutilise `VillageProfil` tel quel.

### « L'onglet Chrome qui dérive vers 0.0.0.0:3000 » était notre bug

Noté cinq fois depuis le 14/09 comme incident propre au navigateur, contourné
en ouvrant un onglet neuf. C'était `/api/session/refresh` : il redirigeait par
`new URL(chemin, request.url)`, et derrière le proxy de Coolify, `request.url`
d'une route vaut l'adresse d'écoute interne. Prouvé en `curl -I` sur le site
servi (`Location: https://0.0.0.0:3000/login`). **Tous les membres étaient
touchés** au premier chargement après 30 min d'inactivité ; le nouveau cookie
était quand même posé, d'où l'onglet neuf qui « réglait » tout. Corrigé par une
redirection relative (`0bddf8c`), vérifié servi par `dev` (`Location: /login`).
Le middleware, lui, n'a pas ce défaut : Next y reconstruit l'URL publique.
**En production le 24/09 (PR #57, avec le premier parcours)** : la sonde est
passée de `Location: https://0.0.0.0:3000/login` à `Location: /login` trois
minutes après la fusion, sans régression sur `/`, `/recherche` et une fiche
village. Parcours réel vérifié avec la session de John : le renouvellement
dépose sur `elsass-dico.theelsassisch.com/dashboard`. Reste à constater en
usage : plus de page d'erreur au retour après 30 min.
**Leçon** : un « caprice » qui revient à chaque première visite se reproduit en
`curl -I` avant d'être classé incident.

## Clôture de session (24/09/2026)

Quatre PR fusionnées dans la journée (#55 à #58), **`main` et `dev` identiques
à la clôture**, tout constaté en production. Livré : un seul `<h1>` par page et
un A-Z complet ; les décisions de John (le locuteur est prioritaire,
l'unification émerge sans s'imposer), consignées dans Odoo 882/883 et
`PRODUCT.md` ; le journal des contributions et son export ; les sauvegardes
quotidiennes, restauration vérifiée ; le premier parcours du membre ; le
correctif de session `0.0.0.0:3000`.

- **Export des contributions** relancé à la clôture : inchangé (1 événement,
  la pose Mundelse). Les seuls votes du jour étaient des tests, effacés.
- **Base à la clôture** : 25 864 lemmes, 41 646 variantes, 42 136 témoignages
  (dont 1 parlé), 1 membre, 1 événement au journal.
- **Reste à constater par John** : plus de page d'erreur au premier chargement
  après 30 min d'inactivité.
- **Ouvert** : faire venir des locuteurs (la priorité) ; mesure de
  convergence quand il y aura des données ; auto-inscription Odoo, aire du 57,
  gameplay, attribution Azimut (John).

## Le jeu « Quel village dit ça ? » (25/09/2026)

Premier gameplay, cadré avec John par `/impeccable shape` (brief en mémoire,
`gameplay-quel-village-dit-ca`). On montre **toutes** les formes attestées d'un
village, le membre le retrouve parmi quatre voisins. Pas de nom de jeu (un
onglet « Jeu »), pas de marque dans le partage, **membres seulement** : le jeu
attire par ce que les membres partagent, le résultat renvoie vers la home.

- **Défi du jour** (5 manches, le même pour tous, déduit de la date par un
  générateur à graine, rien de stocké pour le tirer) et **partie libre**. Défi
  n° 1 = le 25/09/2026 (`LANCEMENT`, `src/lib/jeu.ts`).
- **Difficulté mesurée, pas devinée.** Distance d'édition entre le nom français
  et la forme la plus proche, après normalisation. Sous 0,2 le village est
  écarté (`Lembach` ← `Lämbàch`, `Hœrdt`, `Colmar` ← `Colmer`) : **539
  jouables sur 819**, cinq tranches de 97 à 124, une manche par tranche. Une
  première version en trigrammes (pg_trgm) a été **démentie à l'écran** : elle
  laissait `Herdt` et classait `Süfflum` parmi les plus durs.
- **Distracteurs** : voisins attestés à 15 km (13 au minimum, mesuré), sans
  aucune forme commune avec la réponse ni même nom — 21 formes sont partagées
  (`Arelse` = deux Ernolsheim), deux Bouxwiller existent.
- **La réponse ne quitte le serveur qu'après la réponse du membre**
  (`repondreAction`). Table `parties_jeu` (migration `20260925120000_jeu`) :
  unicité (membre, jour), CHECK « seul le défi porte une date », cascade à la
  suppression d'un membre (ses parties, pas des contributions).
- **Fin de partie** : « et chez toi, on dit comment ? » sur un mot de base
  (`src/lib/mots-de-base.ts`, sorti de `accueil.ts`), facultatif, jamais compté.
- Les 3 transcriptions phonétiques entre crochets sont écartées du jeu
  seulement ; elles restent sur la fiche.
- **Trouvé en passant** : `neutre-200` n'existe pas dans les tokens, une classe
  qui ne peint rien. Corrigé dans le jeu ; reste utilisé au survol d'un bouton
  de `/admin/signalements`, non touché.
- **Vérifié** : tirage rejoué contre la base (97 jours sans répétition ni
  distracteur ambigu, même résultat à chaque appel), migration rejouée dans une
  transaction annulée, `typecheck`, `build` 967/967. À l'écran (session de John,
  `dev`) : onglet et invitation de « Mon espace », une partie libre complète au
  clavier (1 à 4, Entrée), révélation avec sources et carte, bilan et mot de fin,
  et le rendu 375 px (cadre, `resize_window` inerte). La révélation remonte
  seule dans la vue sur téléphone, où elle tombait sous le pli.
  **Le défi du jour n'a pas été joué**, pour laisser le n° 1 à John ; une partie
  libre de test reste dans ses parties.
- **En production le 25/09 (PR #60, `ec47815`)** : `main` redéployé trois
  minutes après la fusion (`updated_at` 23:46:24). Constaté à l'écran sur
  `elsass-dico.theelsassisch.com/jeu` : John avait déjà joué le défi n° 1
  (5 sur 5), ce qui valide aussi les deux états que Claude n'avait pas pu
  exercer, le défi terminé et la série (« 1 jour de suite »).
- **Titre global « Le défi du jour »** (décision de John, même soir) : le jeu
  accueillera d'autres types de manches (mots, prénoms), et « Quel village dit
  ça ? » n'en décrit qu'un. Il reste la consigne de ce type ; le titre de
  l'écran et le partage (« Le défi du jour n° 12 · 4/5 ») deviennent communs.

## Point ouvert fermé : apprenant et locuteur ne sont pas deux profils (25/09/2026)

`PRODUCT.md` listait depuis le 23/09 un point ouvert : « qui tranche entre
apprenant et locuteur ». **Tranché par John : il n'y en a qu'un.** Le membre
qui découvre l'alsacien et celui qui le parle depuis toujours ont les mêmes
droits et les mêmes possibilités, rien ne les sépare côté produit — ce
n'était jamais une question d'arbitrer entre deux catégories, il n'y en a
qu'une. Remplace la formulation du 24/09/2026 (« le locuteur est
prioritaire »), qui laissait entendre une hiérarchie entre deux profils
distincts ; elle-même remplaçait la désignation de l'apprenant / du curieux
du 02/09/2026. `PRODUCT.md` (§ Users) mis à jour dans la foulée.

## Route d'automatisation pour la publication sociale du jeu (25-26/09/2026)

John veut faire venir des locuteurs via des posts réseaux sociaux qui
s'appuient sur « Le défi du jour », en réutilisant la chaîne N8N existante
(qui publie déjà l'agenda, le blog et les recettes de cuisine sous la marque
The Elsassisch, gérée par une session Claude Code séparée, « The Elsassisch
World »). Rapport de reconnaissance en lecture seule d'abord (chaîne N8N :
`MET_AGENDA_HEBDO` → `MET_PUBLICATION` → `MET_VALIDATION_PUBLICATION` (mail
Publier/Modifier/Laisser de côté) → `OP_META_POST`), puis implémentation
côté dico une fois les points validés par John.

- **`GET /api/automatisation/defi-du-jour`** (`src/app/api/automatisation/defi-du-jour/route.ts`),
  ajoutée au préfixe `/api/automatisation/` dans `PUBLIC`
  (`src/middleware.ts`) — publique au sens du middleware, mais protégée par
  son propre jeton porteur (`AUTOMATISATION_API_TOKEN`, comparaison à temps
  constant, secret lu hors du `try` comme `SESSION_SECRET`). Lecture seule,
  aucune nouvelle logique métier : n'assemble que `lib/jeu.ts`,
  `lib/lemmes.ts`, `lib/dictionnaire.ts`, déjà écrits et vérifiés.
- **Ne révèle jamais un défi en cours.** `defiVeille` ne se remplit que si
  une vraie veille existe déjà (`indiceDuJour`) — sans ce garde-fou, le tout
  premier jour du jeu (`LANCEMENT`) aurait recalculé la veille comme étant le
  défi du jour lui-même, encore en cours pour tout le monde. Vérifié en
  conditions réelles le jour du lancement (`defiVeille: null`) puis le
  lendemain, une fois qu'une vraie veille a existé (le défi n°1 s'est révélé
  correctement, numéro passé à 2).
- **Étendue le lendemain** pour le format de post que John voulait (question
  + 4 choix, comme l'app, pas un teaser vague) : `?reveler=<numero>` révèle
  un défi précis avec le même garde-fou (`jourDuDefi()`, l'inverse de
  `numeroDefi()`, `lib/jeu.ts`) — nécessaire parce que N8N publie 2-3×/semaine
  et doit rappeler le défi précédemment *teasé*, pas « hier » au sens
  calendaire. `defiDuJour.manche` expose une manche du jour en clair (les
  formes du village mystère + les 4 villages proposés, mélangés) —
  **`formes` est l'indice, `choix` sont des villages, pas l'inverse** :
  premier échange avec The Elsassisch World inversait les deux, corrigé
  avant qu'ils écrivent le node de rédaction. Toujours la même position
  (tranche la plus facile, indice 0), donc `revelation.manches[0]`
  correspond toujours à ce qui a été teasé ce jour-là — pas d'identifiant
  supplémentaire nécessaire, avec une réserve honnête : ça ne tient que tant
  que la modération n'a pas fait bouger le pool de villages entre-temps.
- **Un faux positif dissipé** : John a signalé un décalage (N8N « au défi
  n°5 », l'app encore au défi n°1). Vérifié en direct contre l'heure réelle
  du serveur et l'API — le vrai numéro était bien 1, rien côté dico ne
  pouvait dériver comme ça. Cause réelle, confirmée par The Elsassisch
  World : leur outil de test simule les appels HTTP avec des données
  forgées, les numéros 2-5 étaient fictifs, jamais un vrai appel à l'API.
- **PR #62** (`dev` → `main`), fusionnée par commit de merge (`f311eaa`),
  même méthode que les précédentes. Déployé et vérifié sur
  `elsass-dico.theelsassisch.com` en conditions réelles.
- **Verrou de John, indépendant du déploiement technique** : le workflow N8N
  (`MET_DEFI_DICO_HEBDO`, construit et testé de bout en bout côté The
  Elsassisch World — mail de validation réel, image générique fixe fournie
  par John, jamais une vraie publication) **ne sera activé qu'au lancement
  public du jeu**, pas à la disponibilité de la route en `main`. Les deux
  sessions Claude Code communiquent en direct par messages inter-sessions
  pour cette coordination — cf. mémoire `automatisation-n8n-defi-dico`.

## Route d'automatisation vérifiée en production, bascule N8N faite (25-26/09/2026)

Suite de la reconnaissance du 25-26/09 : `elsass-dico:main` a redéployé
(Build Variable `AUTOMATISATION_API_TOKEN` déjà identique à `dev`, confirmé
par John), et la route a été testée en conditions réelles par la session
« The Elsassisch World » via son credential N8N, pas par un `curl` local —
je n'ai jamais eu ni besoin d'avoir la valeur du jeton, cohérent avec la
doctrine « un secret ne transite pas entre sessions ».

- **Faux positif d'abord** : un premier test annonçait un succès (exécution
  N8N 2250) mais le nœud HTTP était épinglé sur des données de test, jamais
  parti en réel — aucun appel authentifié n'avait donc jamais eu lieu, ni sur
  `dev` ni sur `main`, malgré ce que l'historique N8N laissait croire.
- **Vrai 401 ensuite, sur les deux environnements identiquement** : la cause
  n'était pas une divergence de jeton entre `dev` et `main` (la piste
  d'abord suivie, éliminée par John), mais `MET_DEFI_DICO_HEBDO` câblé sur le
  mauvais credential N8N (« Bearer Auth account », générique, au lieu d'un
  credential dédié `AUTOMATISATION_API_TOKEN`). Corrigé côté N8N par l'autre
  session.
- **Vérifié en production** : `GET
  https://elsass-dico.theelsassisch.com/api/automatisation/defi-du-jour`
  (sans `?reveler=`) → 200, `defiVeille` révèle le défi n°1 (5 villages,
  formes et sources), `defiDuJour` expose le n°2 (manche en clair, 4 choix,
  sans réponse). L'URL de prod est basculée dans le nœud HTTP de
  `MET_DEFI_DICO_HEBDO`.
- **Le workflow reste inactif** : la disponibilité technique confirmée ici
  n'est pas le feu vert de lancement public, toujours entre les mains de
  John (cf. section du 25-26/09 plus haut).

## Le défi du jour se joue sans compte (26/09/2026)

Demande relayée par « The Elsassisch World », **tranchée par John ici** : les
vidéos et posts du défi affichent `elsass-dico.theelsassisch.com/jeu`, et un
visiteur y tombait sur `/login`. Remplace le « membres seulement » du 25/09
pour le seul défi du jour.

- **Un invité joue les 5 manches du jour, rien n'est enregistré.** Le tirage
  se déduit de la date (`manchesDuJour()`), donc `repondreInviteAction()` le
  recalcule à chaque réponse : pas de ligne `parties_jeu`, pas de table
  nouvelle. La règle du jeu tient : la bonne réponse d'une manche ne sort
  qu'après la réponse. Un jour **à venir** est refusé ; un jour passé est
  accepté (défi clos, et une partie commencée avant minuit doit se finir).
- **Restent aux membres** : la série, la partie libre, « et chez toi, on dit
  comment ? ». Une invitation (« Avec un compte ») les remplace, sur l'accueil
  et au bilan. Pas de rail de navigation pour un invité : tous ses onglets
  mènent à des pages réservées. Chevron vers la home, comme les fiches
  publiques.
- **`/jeu` a le compte facultatif**, pas public (`COMPTE_FACULTATIF`,
  `src/middleware.ts`) : sans session mais avec un jeton de renouvellement
  valide, le middleware passe quand même par `/api/session/refresh`. Mis dans
  `PUBLIC`, un membre revenu après 30 minutes aurait joué en invité sans le
  savoir, et perdu sa série.
- **Limite connue, acceptée** : un membre peut voir les réponses du jour en
  invité (fenêtre privée) avant de jouer son défi. Inhérent à un invité sans
  stockage, et sans enjeu hors du score qu'il partage lui-même.
- **Vérifié sur `dev`** : sans cookie, `/jeu` → 200 ; `/recherche`,
  `/dashboard`, `/carte` → toujours 307 vers `/login`. Partie d'invité
  complète dans un cadre sans cookies (`iframe credentialless`, 375 px) :
  5 manches, révélations justes, bilan « 2 sur 5 » cohérent, invitation au
  compte. La manche 1 est celle que l'API d'automatisation expose. Vue membre
  inchangée (rail, série, partie libre), sans jouer le défi de John.
  `typecheck` et `build` (968/968) propres.

### Le partage devient une image de résultat (26/09/2026)

John croyait que « Partager mon résultat » ouvrait un vrai panneau de partage.
Il copiait en fait trois lignes de texte (sur ordinateur, un simple toast), et
le lien menait à la home.

- **Un panneau** (`src/app/jeu/partage.tsx`) montre l'image du résultat et
  propose « Partager » (panneau du téléphone, avec l'image en fichier),
  « Télécharger l'image » et « Copier le texte ». Le lien pointe vers `/jeu`.
  L'image est chargée à l'ouverture du panneau : le partage du téléphone
  doit partir juste après le clic, sans attendre le réseau.
- **Pourquoi une image** : depuis un site, Facebook et Instagram n'acceptent
  ni texte pré-rempli ni image par lien. Tout ce qui donne envie de jouer est
  donc DANS l'image : numéro, score en cases, la question de la manche 1 sans
  sa réponse (déjà publique par la route d'automatisation), « À toi de jouer »
  et l'adresse. **Aucun village n'y est nommé.**
- **`/api/partage/defi`** dessine l'image avec `next/og` (bibliothèque du
  bundle, aucun service). `?n=` ne sert jamais un défi à venir : au-delà du
  jour, il retombe sur le défi du jour. `?format=og` donne l'aperçu 1200×630
  que `/jeu` déclare dans ses balises Open Graph, pour qu'un lien collé sur un
  réseau s'affiche avec le défi du jour.
- **Police Archivo versionnée** dans `src/assets/polices/` (six fichiers
  WOFF, licence OFL jointe), téléchargée une fois : c'est la police de l'app,
  et Azimut reste écartée tant que sa licence n'est pas réglée.
  `outputFileTracingIncludes` (`next.config.ts`) l'embarque dans l'image
  Docker : lue sur le disque à l'exécution, le traçage ne la voyait pas.
- **Vérifié sur `dev`** : images portrait et aperçu relues à l'œil ; panneau
  ouvert après une partie d'invité, à 390 px. **Non vérifié** : le bouton
  « Partager » du téléphone (pas de vrai téléphone ici, et un cadre de test
  n'y a pas accès), à confirmer par John.

## Clôture de session (26/09/2026)

Deux PR fusionnées (#64, #65), **`main` et `dev` au même contenu**, tout
constaté en production. Livré : la route d'automatisation vérifiée en prod
(le 401 venait d'un mauvais credential côté N8N), le défi du jour jouable
sans compte, et le partage par image de résultat avec l'aperçu Open Graph de
`/jeu`. La session « The Elsassisch World » a reçu le récap complet et les
adresses de l'image.

- **Export des contributions** non relancé : aucune contribution dans la
  session (aucun vote, aucune forme).
- **Reste à constater par John** : le bouton « Partager » sur un vrai
  téléphone, et son propre bilan du défi (non joué par Claude).
- **Décisions ouvertes pour John** : remplacer l'image générique fixe des
  posts N8N par l'image du défi ; le feu vert du lancement public, qui active
  le workflow.
- **Ouvert, inchangé** : faire venir des locuteurs ; mesure de convergence ;
  auto-inscription Odoo, aire du 57, attribution Azimut.

## Le partage du défi refait : un bouton, une image signée (26/09/2026)

Retour de John après l'avoir essayé sur téléphone : « l'UX est complètement
affreuse ». Vérifié dans un cadre de 375 px avant de toucher au code. **Ce
n'était pas un bug, c'était la conception.** Le panneau d'aperçu prenait tout
l'écran sans coins arrondis, et l'image affichée était une réduction de l'écran
du jeu, sans cadre (même titre, mêmes cartes, faux bouton rouge « À toi de
jouer »). On croyait la page rechargée et plantée. Il fallait aussi partager
deux fois : le bouton, puis « Partager » dans le panneau.

- **Un seul bouton, plus de panneau** (`src/app/jeu/partage.tsx`). Sur écran
  tactile, il ouvre le menu de partage du téléphone avec l'image en fichier.
  Sur ordinateur, il télécharge l'image et copie le texte, et un toast le dit.
  L'image est préparée dès l'affichage du bilan : le téléphone refuse d'ouvrir
  son menu si le toucher attend le réseau.
- **Le texte partagé est en lignes.** D'un seul bloc, il était illisible une
  fois collé dans une publication.
- **L'image porte la signature The Elsassisch** (décision de John, qui remplace
  le « pas de marque dans le partage » du 25/09) : sans elle, on ne comprenait
  pas d'où venait l'image. La signature fournie par John est convertie une fois
  en PNG recadré (`src/assets/marque/signature.png`, 1600×201), embarquée par
  `outputFileTracingIncludes`, comme la police. L'original de 10 300 px ne
  vit pas dans le dépôt.
- **L'image ne contient plus aucune forme alsacienne.** Le cadre « Quel village
  dit » montrait les formes de la manche 1, dont la réponse s'affichait juste
  au-dessus, dans le bilan. Restent : la signature, avec sous elle autant d'air
  qu'au-dessus, le numéro, le score en grand (« 3/5 »), les cases sur toute la
  largeur, « À toi de jouer → » en texte simple (dans une image rien n'est
  cliquable) et l'adresse de `/jeu`. La route ne lit donc plus la base.
- **Le bilan affiche les cases**, pour que l'écran et l'image se ressemblent.
- **Rien n'est stocké, et aucun nettoyage à prévoir** (question de John). L'image
  est dessinée à chaque demande et n'est écrite nulle part, ni fichier ni cache
  serveur. La route est absente des pages pré-rendues. Il en existe au plus 33
  par défi. Les seules copies sont chez les gens : le cache de leur navigateur
  (24 h), leur galerie, leurs publications.
- **Les workflows N8N n'utilisent pas cette image** (John) : rien à signaler à
  « The Elsassisch World ».
- **Vérifié** : `typecheck`, `build` (969/969, seul l'EPERM symlink Windows
  connu suit). L'image servie par `dev` est identique à l'octet près au rendu
  local. Partie sans compte dans un cadre de 375 px : cases dans le bilan, un
  clic télécharge l'image, copie le texte et affiche le toast. Le nouveau texte
  est bien présent dans le script servi. **Le menu de partage natif est à
  constater par John sur son téléphone** : le navigateur piloté se comporte
  comme un ordinateur.

## La home publique montre enfin l'app (26/09/2026)

Retour de John : un visiteur ne comprenait pas qu'il y a, derrière le compte,
tout le dictionnaire, la recherche et la carte, ni que le défi du jour se joue
sans compte. Cadré par `/impeccable shape`, puis deux retours de John sur le
texte (« les gens débarquent et ne savent strictement rien du projet, évite
les phrases robot »).

- **Titre** : « L'alsacien, village par village ». Sous-texte en phrases
  simples, sans vocabulaire interne (forme, attester, témoin).
- **Deux portes de même poids** (décision de John) : « Défi du jour » (rouge,
  avec sa vraie manche 1 dans un encart blanc, choix en étiquettes rouges sur
  fond clair, jamais la réponse) et « Participer au dictionnaire » (sombre,
  vers Odoo). La manche 1 vient de `mancheOuverteDuJour()` (`lib/jeu.ts`),
  désormais partagée avec la route d'automatisation : la home et les posts
  montrent la même.
- **« Connecte-toi pour découvrir tout le dictionnaire »** : trois aperçus
  réels et non cliquables (un clic qui tombe sur `/login` sans prévenir est le
  défaut corrigé). La carte des villages est dessinée **en SVG côté serveur**
  (`lib/apercu-accueil.ts`) depuis notre topojson : contour, limites de
  département, un point par village groupé par couleur (`M x y h0`, trait
  rond). Environ 17 Ko, ni Leaflet ni script sur la home. Chiffres comptés en
  base (mots, formes, villages) et *bonjour* avec toutes ses formes. Le tout est
  gardé en cache une heure, comme la réserve du jeu.
- **Piège** : `toLocaleString("fr-FR")` sépare les milliers par U+202F, que la
  police ne dessine pas (« 41646 » à l'écran). Remplacé par une espace
  insécable. Espaces insécables aussi avant les deux-points, sinon « : chaque »
  tombe en début de ligne sur mobile.
- **Vérifié sur `dev`** (cadres sans cookies, 1100 et 375 px) : les deux
  portes, la carte, l'exemple, aucun défilement horizontal ; `/recherche` et
  `/carte` → 307, `/jeu` et les fiches village → 200 ; un membre connecté est
  toujours renvoyé vers `/recherche`. **En production le 27/09 (PR #74, `c47d756`)**, redéploiement de `main`
confirmé par `updated_at` (19:35:40Z) ; `/` → 200, `/recherche` → 307.

## Le jeu relu par John (26/09/2026)

Six retours après avoir joué, tous appliqués (`58fbaa3`) :

- **Les formes en rouge**, et sous elles « Quel est le nom français de ce
  village ? » au lieu de « Quel village dit ça ? ».
- **Après la réponse, la page descend tout en bas** : « Manche suivante » est
  le dernier élément et doit être à l'écran. Remplace le placement « à 40 % de
  la hauteur », qui laissait le bouton sous le pli.
- **« 2 formes : »** au lieu de « Ses 2 formes, et ce qui les fonde » (« ce qui
  fonde » ne veut rien dire pour un humain, cf. `feedback-pas-de-jargon`), et
  **« Voir la fiche de X »**.
- **Plus de bouton Rejouer ni Partie libre au bilan** : rejouer un défi dont on
  vient de voir les réponses n'a pas de sens. « Retour » devient « Terminer la
  partie », qui ramène à l'accueil du jeu, où la partie libre reste.
- **Le mot à dire chez soi** est posé en grand au-dessus des formes, hors de la
  phrase, sous le titre « Pour finir : comment dis-tu ce mot dans ton
  village ? ».
- **Vérifié sur `dev`** (partie d'invité complète, cadre sans cookies de
  375 px) : formes en `rgb(194, 0, 0)`, nouvelle question, descente jusqu'au
  bouton après un vrai clic, « 1 forme : », « Voir la fiche de », bilan sans
  « Rejouer ». **Piège de test** : un clic simulé en JavaScript dans un onglet
  que le navigateur ne dessine pas ne fait pas défiler en mode fluide ; un
  vrai clic, si. **Non vu à l'écran** : le bloc « Pour finir », réservé aux
  membres (il aurait fallu jouer le défi de John).

## « Mon espace » sort de la barre mobile (26/09/2026)

Retour de John : six onglets chez un admin, trop petits. Sur mobile, « Mon
espace » devient une icône ronde à droite de l'en-tête (`BoutonCompte`,
`src/components/app-header.tsx`), rouge quand on y est. Le rail tablette et
desktop le garde avec son libellé. Vérifié sur `dev` dans un cadre de 375 px :
cinq onglets de 72 px, l'icône mène à `/dashboard` et s'y allume (`198c0a6`).

## `/recherche` réduite à la barre (26/09/2026)

Retour de John : plus de « Salut ! Cherche un mot… », plus de puces de
caractères accentués sous la barre. La barre seule, bordure rouge de 2 px,
20 % plus grande (48 → 58 px, texte 16 → 19 px). Le texte d'exemple devient
« Français ou alsacien… », l'ancien était coupé à 375 px une fois agrandi.
Vérifié sur `dev` dans un cadre de 375 px (`e4fd171`, `ebe7af0`).

## Clôture de session (27/09/2026)

**PR #68** (`dev` → `main`), fusionnée par commit de merge (`4e29acf`), même
méthode que les précédentes. Elle portait la home publique (deux portes,
aperçus réels), le jeu relu par John, « Mon espace » en icône dans l'en-tête
mobile et `/recherche` réduite à la barre. Déploiement de `elsass-dico:main`
confirmé par `updated_at` (23:42:18Z, trois minutes après la fusion). Sonde
`curl` : `/` → 200 et sert la nouvelle home (« village par village », « Défi
du jour », « Participer au dictionnaire ») ; `/recherche` → 307 ; `/jeu` et
`/village/colmar-68066` → 200. **`main` et `dev` au même contenu.**

- **Export des contributions** non relancé : aucun vote ni aucune forme dans
  la session.
- **Reste à constater par John** : le bouton « Partager » sur un vrai
  téléphone, et le bloc « Pour finir » du jeu (réservé aux membres).
- **Ouvert, inchangé** : faire venir des locuteurs ; feu vert du lancement
  public (workflow N8N) ; mesure de convergence ; auto-inscription Odoo, aire
  du 57, attribution Azimut.

## Le dico dans les deux sens : l'inverseur bleu/rouge (27/09/2026)

Retour de John : la recherche rendait le français puis l'alsacien, « pas très
clair ni pratique », alors que tout était pensé français → alsacien. La
recherche mélangeait en fait les deux sens (`par_francais` UNION
`par_alsacien`) sans dire ce qui avait correspondu : taper `Tàg` rendait une
carte « bonjour ». Le dictionnaire A-Z et la carte ne connaissaient qu'un sens.

**Décisions de John** : un inverseur tout en haut de l'app, pleine largeur,
à la même place sur **tous les écrans connectés** ; deux boutons, « Français »
à gauche et « Alsacien » à droite, et au milieu une flèche qui part de la
langue de départ ; **bleu = français, rouge = alsacien**, et **toute
l'interface suit** (onglet actif, boutons, barre de recherche, lettres A-Z).
La recherche mélangée est supprimée. Les pages actuelles changent de sens, il
n'y a pas de pages en double. La carte suit aussi le sens.

- **Mesuré avant d'écrire** : 34 047 formes distinctes une fois l'article
  élidé de tête retiré (`d'r`, `d'`, `s'`, `z'`). Sans ce retrait, D portait
  11 003 formes et S 6 199, parce que 14 000 formes de culture_alsace
  commencent par leur article sans avoir été décomposées. 86 % des formes
  n'ont qu'un sens, le maximum est 11 (`Lohn` : salaire, paie, paye, gage,
  Salaire).
- **Migration `20260927120000_sens_inverse`** : trois fonctions SQL,
  `forme_inverse` (sans article, un fragment contigu de la forme, jamais une
  réécriture), `cle_inverse` (regroupe sans casse, **avec les accents** :
  `Barr`/`Bàrr`), `parcours_inverse` (range et donne la lettre, seule à passer
  par `unaccent`). Plus deux index : une page de S passe de 281 ms à 55 ms.
  **Piège rencontré** : Postgres 18 construit un index avec un `search_path`
  restreint à pg_catalog, donc les appels imbriqués sont préfixés `public.`
  (« function forme_inverse(text) does not exist » sinon). Validée dans une
  transaction annulée, puis appliquée par `prisma migrate deploy` depuis ce
  poste (additive, compatible avec le code de `main`).
- **Couleurs** : échelle `--bleu-*` (bleu-500 mesuré à 7,54:1 sur blanc, au
  niveau de rouge-500) et tokens `--sens-*`, basculés par `data-sens` sur
  `<html>`. Cookie `ed_sens`, lu par RootLayout comme la session, donc aucun
  flash de la mauvaise couleur. Le rouge de marque (home publique, jeu,
  partage, `/login`, wordmark) ne passe pas par `--sens-*`.
- **Place réservée** par une seule variable, `--hauteur-inverseur` (0 sans
  session) : en-tête sticky, rail et hauteur de la carte s'en décalent.
  L'inverseur porte la marge de l'encoche à la place de l'en-tête.
- **Côté alsacien** (`src/app/actions/formes.ts`) : recherche groupée par
  forme, A-Z paginé avec « Aller à une forme », et fiche d'une forme
  (`/forme?c=`, en paramètre et pas en segment : des formes contiennent une
  barre oblique). Chaque sens y porte les témoins de SA variante, et on y
  vote. Sur la carte, une forme montre ses villages avec **une couleur par
  sens français** (`pointsFormeAction`).
- **Aucun résultat** : un bouton « Chercher « x » en alsacien » (ou en
  français) retourne le livre en un geste.
- **Un lien partagé porte son sens** (`?sens=als`) et le fait adopter à
  l'arrivée.
- **Vérifié** : `typecheck`, `build` 970/970 (seul l'EPERM symlink Windows
  suit). Actions rejouées contre la base : `Tàg` en alsacien rend
  `güata Tàg → bonjour`, et plus « bonjour » en français ; « Aller à une
  forme » tombe juste sur `lohn`, `d'r Lohn`, `schtàbil`, `güata`. **À
  l'écran** (session de John, `dev`, en passant par la nav) : bascule des
  couleurs et de la flèche, recherche et fiche de `Lohn`, A-Z (L page 10/12
  avec `Lohn`), carte de `Mundelse` (1 point à Mundolsheim), retour au
  français, bouton « aucun résultat », rendu 375 px dans un cadre sans
  débordement. Sans compte, la home, `/jeu`, les fiches village et `/login`
  n'ont pas d'inverseur.
- **Limites vues, laissées telles quelles** : 4 variantes réduites à un
  article seul (`d'`, `s'`, `d'r`) ne sont joignables que par la recherche.
  L'A-Z alsacien s'ouvre sur des formes précédées de l'article indéfini `a`
  (`a Äbmägerungskür mache`), qui n'est pas retiré parce qu'il est ambigu
  (c'est aussi un mot). `/dictionnaire` ouvert par la nav ne porte `?sens=`
  dans son URL qu'après le premier choix de lettre.

### Trois retours de John sur l'inverseur, corrigés le même jour (27/09/2026)

1. **« L'article ne compte pas, on ne compte pas le, la, les pour le
   français. »** Migration `20260927180000_articles_inverse` : côté
   alsacien, `forme_inverse` retire aussi l'article en toutes lettres
   (`de` ouvrait encore 1 219 formes, `a` 153, `en` 152, `e` 23, plus `à`,
   `a’`, `ein`, `eine`, `dr'`). Côté français, `cleParcours()` retire `le`,
   `la`, `les`, `un`, `une`, `l'` : `la maison` passe sous M. **Un article
   seul reste un mot** (demande de John) : on ne retire que s'il reste
   quelque chose derrière. Les 7 formes réduites à un article sont désormais
   dans l'A-Z. Un seul article retiré : dans `en a Kurva geh`, `en` est la
   préposition « dans », et c'est ce qui reste sous A.
2. **« La barre passe sous le header », global.** Mesuré : chaque écran
   dépassait de la fenêtre de 52 px exactement, même vide (`min-h-screen` +
   le `padding-top` réservé à l'inverseur). La page défilait donc toujours
   un peu, et la barre de recherche glissait sous l'en-tête. Nouvelle
   hauteur `min-h-ecran` (`100dvh - --hauteur-inverseur`) sur les 13 écrans.
   Vérifié en mesurant chaque écran connecté : plus aucun débordement à vide.
   Au passage, la bordure de l'inverseur mordait d'un pixel sur l'en-tête.
3. **« Si je change de sens, la liste n'est pas chargée. »** Cause :
   inverser relançait le chargement des lettres (une Server Action), puis
   l'effet du sens réécrivait l'URL par `router.replace()` dans la foulée.
   Une navigation du routeur fait abandonner l'action en vol, dont la
   promesse ne se résout jamais. **C'est aussi la vraie cause du blocage
   intermittent de « Aller à un mot » du 14/09**, contourné à l'époque par
   un pré-remplissage du cache. Les écrans réécrivent désormais leur URL par
   `remplacerUrl()` (`history.replaceState`, synchronisé par Next 15 avec
   `useSearchParams`), sans rien interrompre.
   - **Trouvé en vérifiant** : une fois débloqué, l'alphabet alsacien prenait
     4,2 s et une page de S 1,3 s. L'index trouvait les lignes en 3 ms, mais
     recalculer `cle_inverse()` coûtait 100 µs par ligne (la fonction ne
     s'intègre plus à la requête). Migration
     `20260927200000_cles_inverses_stockees` : deux colonnes **générées par
     Postgres**, `cle_inv` et `parcours_inv`, indexées et absentes du schéma
     Prisma exprès (le client ne doit jamais les écrire). 37 ms et 29 ms en
     base. La migration réécrit la table (~17 s de verrou).
- **Vérifié à l'écran** (session de John, `dev`) : bascules répétées sur le
  dictionnaire (W : 108 mots / 1 620 formes, Q dans les deux sens), sur la
  recherche (`kolmer`) et sur la carte, toutes chargées sans rechargement.
- **Vu en passant, corrigé ensuite** : un contexte de source qui porte déjà
  ses parenthèses s'affichait doublé (`salaire ((le))`), dans l'A-Z comme
  dans les suggestions de la carte. `entreParentheses()` (15 000 contextes
  sont un article entre parenthèses).

### Problèmes découverts, corrigés à la demande de John (27/09/2026)

- **Gloses de tête** : 23 formes de culture_alsace portent en tête la glose
  française de l'article (`(le) d'Àrwet`, `l') d'Meschschtuwa`), et une
  dizaine de la ponctuation avant un article élidé. L s'ouvrait sur
  `l') d'Meschschtuwa`. Migration `20260927220000_glose_inverse` : la glose
  est reconnue à sa parenthèse FERMANTE ; la ponctuation n'est retirée que
  si un article élidé la suit (sinon `(être) brait` perdait sa parenthèse
  ouvrante). **Les colonnes générées ne se recalculent pas quand leur
  fonction change**, d'où un `UPDATE … SET cle_forme = cle_forme` limité aux
  34 lignes concernées. Écrit `[)]` et non `\)` : ce serveur ne lit pas
  l'antislash comme un échappement.
- **URL du dictionnaire** : ouvert par la nav, il ne portait pas `?sens=als`.
  L'URL suit maintenant lettre, page et sens depuis un seul effet. Un lien
  partagé garde sa page quand l'écran adopte son sens.
- **« Tout se charge sauf A »** (retour de John pendant la vérification) :
  pas reproduit à froid, ni sur `dev` ni sur `main`, mais un **503 du VPS**
  est apparu sur la première Server Action d'un dictionnaire ouvert par la
  nav, et A est justement la lettre chargée à ce moment-là. Le hook partagé
  `useListeMemorisee` ne faisait qu'une reprise : deux 503 à 1,2 s d'écart
  laissaient l'écran sur son squelette pour toujours, sans rien dire. Il
  tente maintenant trois fois (0, 1 s, 3 s) puis expose `echec`. Le
  dictionnaire, la recherche et la carte affichent alors `EchecChargement`
  (« Le chargement n'a pas abouti », bouton « Réessayer »). **Vérifié en
  simulant les 503** (`window.fetch` patché) : deux échecs → la lettre charge
  à la troisième tentative ; échecs continus → le message, puis la lettre au
  clic sur « Réessayer ».
- **La vraie cause de « tout sauf A »**, trouvée avec la séquence exacte
  de John (français, C, alsacien, A, français) : A restait vide au retour en
  français, **sans aucune requête émise**. Next intercepte aussi
  `history.replaceState`, et une réécriture d'URL lancée dans le même rendu
  qu'une Server Action la faisait encore abandonner. `chargerAvecCache`
  resservait ensuite cette promesse morte (`EN_VOL`) à chaque nouveau clic
  sur A. **Prouvé** : même départ, bloqué à chaque fois avec `replaceState`
  actif, chargé avec `replaceState` neutralisé. Corrigé deux fois :
  dictionnaire et recherche ne réécrivent leur URL qu'**une fois le
  chargement fini**, et `chargerAvecCache` abandonne un appel sans réponse
  après 8 s et le retire d'`EN_VOL`. Vérifié sur `dev` : la séquence
  complète, deux fois de suite, charge chaque liste. Le 503 vu plus haut
  était une piste réelle mais secondaire.
  **Règle générale** : une Server Action en vol ne survit ni à
  `router.replace` ni à `history.replaceState`. Réécrire l'URL après, jamais
  pendant.

### « Les listes commencent toutes par des articles » (27/09/2026)

Retour de John après les corrections ci-dessus. Relevé des six premières
formes de chaque lettre côté alsacien, en base : il en restait bien.
L'article était écrit avec une autre apostrophe (`d"`, `s"`, `d&`, `Z´`,
`s-`, `d(`, souvent un encodage abîmé à la source), ou sans apostrophe (`d `,
`s `, `r `, `'r`), ou bien il y avait deux mots en tête (`en a Kurva geh`,
`e …`), ou l'article était lié (`a-n-aigna`), ou encore c'était un article
français recopié (`l'Àmpär`, `la Poliklinik`). Migration
`20260927230000_articles_variantes` : jusqu'à deux articles retirés, toutes
ces graphies reconnues, et 124 lignes recalculées. **Vérifié à l'écran** : A,
D, E, L, R et S s'ouvrent sur des mots ; `d`, `d'`, `d'r`, `s`, `s'` seuls
restent en tête de D et S, puisqu'un article seul compte comme un mot.
**Laissés exprès** : `z` (« zu »), `f'r` (« für »), `g'` et `b'` (préfixes
verbaux), qui ne sont pas des articles, et `à) làngschteelig` (glose abîmée,
un seul cas).

Côté français, les listes commencent bien par le mot. La forme alsacienne
affichée sous chaque mot garde son article (`d'r Lohn`) : c'est la forme
telle que la source l'écrit.

## Clôture de session (27/09/2026)

**PR #70** (`dev` → `main`) : le dico dans les deux sens (inverseur
bleu/rouge, recherche sans mélange, fiche de forme, A-Z et carte côté
alsacien), les articles ignorés dans l'ordre alphabétique, `min-h-ecran`, les
clés alsaciennes stockées, la résilience du chargement et le correctif
`replaceState`. Décision de John consignée dans Odoo 882 (section « Les deux
sens de lecture ») et `PRODUCT.md`.

- **Six migrations appliquées à la base partagée depuis ce poste**
  (`20260927120000` à `20260927230000`), toutes additives, le code de `main`
  d'avant la fusion ne s'en servait pas.
- **Export des contributions** non relancé : aucun vote ni forme dans la
  session (les votes de test des sessions précédentes avaient été retirés).
- **Reste à constater par John** : A et les bascules de sens sur son propre
  navigateur, et le bouton « Partager » du jeu sur téléphone (en attente
  depuis le 26/09).
- **Tranché par John dans la foulée** : sous un mot français, la forme
  alsacienne s'affiche comme dans un dictionnaire papier, `Lohn (d'r)` et non
  `d'r Lohn` (`formeDictionnaire()`, dictionnaire A-Z et recherche). Seul
  l'ordre d'affichage change, les deux morceaux sont ceux de la source ; un
  article seul reste tel quel. Fusionné par la PR #71. **Non vérifié à
  l'écran** : John partait, le PC s'éteignait ; vérifié par `typecheck`,
  `build` et un jeu d'exemples (`d'r Lohn` → `Lohn (d'r)`, `de` → `de`,
  `buschur` inchangé).

## Le sens est global d'un écran à l'autre (27/09/2026)

Retour de John : recherche en français, dictionnaire passé en alsacien,
retour à la recherche, et le sens repassait en français. Chaque écran écrit
son sens dans son URL (`?sens=als`), la barre de nav rouvre la dernière URL de
chaque onglet, et `useSensDepuisUrl()` adoptait ce paramètre à chaque montage :
la page revenait dans le sens où on l'avait quittée. Le paramètre n'est plus
lu qu'une fois par chargement de l'app, sur le premier écran, et jamais après
un choix du membre (`src/components/sens-provider.tsx`). Un lien partagé garde
son sens à l'arrivée. **Vérifié sur `dev`** (session de John) : le parcours de
John, son inverse, le bouton retour, et un lien `?sens=als` ouvert à froid.
**Pas encore fusionné dans `main`.**

## « Ça se dit autrement chez moi ? » refait, dans les deux sens (28/09/2026)

Retour de John : le champ unique ne savait ni l'article, ni l'existant, ni le
côté alsacien. Rapport de solutions, option B retenue, cadrée par
`/impeccable shape`. Commit `4c096fd`.

- **Une feuille par étapes** (`src/components/contribution/`) : tiroir vaul sur
  mobile, fenêtre dès la tablette. Village s'il manque (choisi dans la feuille,
  plus de renvoi vers Mon espace) → mot français (côté alsacien, ou création)
  → ta forme → **vérification toujours montrée** → récapitulatif. Un seul
  déclencheur, `BoutonContribuer` : fiche d'un mot, carte, jeu, fiche d'une
  forme (« Ce mot veut aussi dire… ») et « aucun résultat » (« Ajouter « x »
  au dictionnaire »). `nouvelle-variante.tsx` est supprimé.
- **Décisions de John** : seule précision = l'article, facultatif ; un mot
  français se crée **toujours avec sa forme alsacienne** et un type à choisir
  (mot, expression, proverbe ; jamais toponyme ni prénom) ; comparaison aux
  formes **de ce mot seulement** ; `/admin/mots` liste les mots ajoutés.
- **Mesuré avant d'écrire** : `d'` et `s'` sont aussi souvent collés
  qu'espacés (1 843 / 1 488 et 1 038 / 764), `de` ouvre 1 218 formes. Les
  boutons collent `d'`/`s'`, un article tapé garde l'espacement tapé.
  `s' Bigudi` / `de Bigudi` sont deux genres, donc « proches », jamais des
  doublons. Seuil « proche » (≤ 2 lettres et ≤ 25 %) calé sur 21 314 paires :
  9 % des paires d'un même mot, dont les vraies quasi-copies.
- **L'article est enfin stocké décomposé** pour les formes de membres
  (`src/lib/saisie-forme.ts`, CHECK de reconstruction vérifié). **Bug latent
  corrigé** : `modifierVarianteAction` réécrivait `forme` sans l'article, le
  CHECK aurait refusé la modification de toute forme à article.
- **`lemmes.cree_par` et `lemmes.par_membre`** (migration
  `20260928100000_contribution_mots`) : `par_membre` survit à l'anonymisation,
  c'est lui qui fait recréer le mot par `importer-contributions.mts` (le
  journal exporte alors son libellé, jamais son auteur).
- **Piège évité** : les utilitaires partagés vivent dans
  `src/lib/contribution-serveur.ts`, pas dans un fichier `'use server'`, où
  `villageDuMembre(id)` serait devenu une action publique lisant le village de
  n'importe qui.
- `cleFrancais()` vit maintenant dans `src/lib/dictionnaire.ts` (réexportée
  par `scripts/lib/base.mts`) : un mot créé doit avoir la clé que la
  dérivation aurait calculée.
- **L'export porte aussi l'article** d'une forme de membre : sans lui, une
  forme recréée à la reconstruction perdait sa décomposition.
- **Vérifié à l'écran** (session de John, `dev`, par la nav) : `d'r Lohn` sur
  « salaire » → « Elle existe déjà » ; `Loon` → « Tu penses à celle-ci ? » ;
  forme de test publiée avec son article, puis modifiée vers `s'` (le CHECK
  tient) ; « aucun résultat » → mot créé, fiche ouverte ; fiche d'une forme →
  « Ce mot veut aussi dire… » → rattachée à « salaire » ; `/admin/mots`.
  **Reconstruction** : mot de test exporté, supprimé en base, réimporté
  (anonyme, forme, témoignage, 2 événements, article), second import sans
  effet. Tout le test nettoyé ensuite (« salaire » = `Lohn`, 0 mot de membre).
  Le journal réexporté contient une vraie pose d'un second membre, versionnée.
- **Vérifié** : logique de saisie (23 cas), écriture réelle dans une
  transaction annulée (`d'r Zzztestwort` → article `d'r `, 1 témoignage,
  2 événements, colonne absente après rollback), `typecheck`, `build`
  974/974, détecteur impeccable vide.
- **En production le 27/09 au soir (PR #75, `30d5ed4`)**. Redéploiement de
  `main` confirmé par `updated_at` (21:11:18Z, après la fusion de 21:08), puis
  à l'écran avec la session de John : le bouton remplace l'ancien champ sur la
  fiche de « salaire », `/admin/mots` répond. **Piège de sonde** : sans session,
  le middleware renvoie 307 sur TOUTE route, même inexistante ; un 307 sur une
  nouvelle page ne prouve donc pas qu'elle est déployée.

## Clôture de session (27-28/09/2026)

Une PR fusionnée (#75), le parcours de contribution refait, en production et
vérifié à l'écran avec la session de John. `main` et `dev` alignés après la
PR de clôture.

- **Livré** : feuille « Ça se dit autrement chez moi ? » par étapes, dans les
  deux sens ; création d'un mot français avec sa forme ; article facultatif,
  stocké décomposé ; vérification toujours montrée ; `/admin/mots` ; mots et
  articles des membres recréés à la reconstruction de la base.
- **Export des contributions** relancé à la clôture : inchangé depuis le
  commit `a220419` (2 poses, dont la première d'un second membre réel).
- **Base à la clôture** : 25 864 lemmes (0 créé par un membre), 41 646
  variantes, 42 137 témoignages (dont 2 parlés), 2 membres, 2 événements au
  journal.
- **Reste à constater par John** : le tiroir sur un vrai téléphone (vu
  seulement dans un cadre de 375 px) ; le bouton « Partager » du jeu, en
  attente depuis le 26/09.
- **Ouvert, inchangé** : faire venir des locuteurs ; feu vert du lancement
  public (workflow N8N) ; mesure de convergence ; auto-inscription Odoo, aire
  du 57, attribution Azimut. À surveiller à l'usage : le seuil « proche »
  (≤ 2 lettres et ≤ 25 %), trop large ou trop strict selon les retours.

## « Chez moi aussi » passe par une feuille (28/09/2026)

Piste B choisie par John dans la nuit du 27 au 28/09 (commit `3204924`). Le
bouton votait ou retirait dès le premier toucher, sans dire quel village :
un toucher de trop écrivait un retrait au journal. **Il ouvre maintenant une
feuille**, la même que l'ajout d'une forme (tiroir sur mobile, fenêtre dès la
tablette) :

- **pas de vote** → « Ça se dit comme ça chez toi ? » (côté alsacien : « Ça
  veut dire ça chez toi ? Au sens de … »), village nommé, « Changer » ;
- **vote de mon village** → « Retirer ton village ? », Retirer / Garder ;
- **vote d'un ancien village** → « Tu l'as dite pour X », « La dire pour Y à
  la place » (`remplacerVillageVoteAction`, retrait + pose au journal dans une
  transaction), Retirer X, Garder X.

`monVote` porte désormais le village du témoignage et s'il est encore le mien
(`mesVotes()`), au lieu d'un booléen qui disait « chez moi » pour un ancien
village. `BoutonChezMoi` remplace `VoteVariante` partout (fiche d'un mot,
fiche d'une forme, carte où toute la pastille se touche, premiers pas, bilan
du jeu). L'habillage commun des feuilles est dans
`src/components/contribution/habillage.tsx`.

- **Le PC de John a coupé juste après le push** : le commit était poussé et
  déployé sur `dev` (04:03), mais ni vérifié à l'écran ni documenté.
- **Vérifié le 28/09 sur `dev`** (session de John) : fiche de « salaire »,
  Annuler n'écrit rien, vote → « 1 village », « Dit à Mundolsheim » ; feuille
  de retrait → Garder ; village passé à Colmar → « Tu l'as dite pour
  Mundolsheim » → « La dire pour Colmar à la place » → « Dit à Colmar » ;
  village remis à Mundolsheim → « Retirer Colmar » → retour exact à l'état
  d'origine. Carte (`/carte?mot=`) : vote et retrait par la pastille ;
  `/forme?c=lohn` : formulation côté alsacien ; `?premiers-pas` : la feuille
  s'ouvre au lieu de voter. Tiroir vaul à 375 px : pleine largeur, 476 px de
  haut, aucun débordement. `typecheck` propre.
- **Nettoyé** : les 6 événements de test sur `d'r Lohn` supprimés du journal,
  aucun témoignage laissé, village de John remis à Mundolsheim.
- **Resté au journal, pas de moi** : une pose puis un retrait de *viaräckig*
  (« quadrangulaire ») à Mundolsheim, à 1,4 s d'écart, le 28/09 à 13:32 UTC.
  C'est le toucher de trop que cette feuille supprime, fait sur la production
  qui avait encore l'ancien bouton. Confirmé par John : une erreur de sa part,
  gardée à sa demande.
- **Faux positif, commit annulé** (`7e3af57`, annulé par `34eb418`) : la liste
  des villages de « Mon espace » semblait rester ouverte par-dessus « Valider »
  après un choix. C'était le navigateur piloté : **l'onglet est caché
  (`visibilityState: hidden`), les animations de sortie de Radix ne finissent
  jamais**, et un contenu déjà fermé (`data-state="closed"`) reste dans la
  page. Même mesure sur la production, ancien code : fermée aussi. **Avant de
  conclure qu'un élément reste ouvert, lire son `data-state`, pas sa
  présence.** Le tiroir, lui, reste sous l'écran pour la même raison.
- **Export des contributions** relancé : 3 poses, 1 retrait (la paire
  *viaräckig* ajoutée).
- **En production le 28/09 (PR #77, `ef96b4e`)** : `main` redéployé trois
  minutes après la fusion (`updated_at` 14:28:43Z). Constaté avec la session
  de John sur la fiche de « salaire » : le bouton ouvre la feuille, Annuler
  n'écrit rien. `main` et `dev` alignés.

## Clôture de session (28/09/2026)

Reprise après la coupure du PC de John dans la nuit : le travail de la nuit
(feuille « Chez moi aussi ») était sauf, poussé et déployé sur `dev`. Vérifié
à l'écran, documenté et fusionné (PR #77 et #78). **`main` et `dev`
identiques**, production constatée.

- **Export des contributions** à jour (3 poses, 1 retrait), versionné.
- **Constaté par John sur son smartphone** : la feuille « Chez moi aussi »
  fonctionne.
- **Reste à constater par John** : le bouton « Partager » du jeu, en attente
  depuis le 26/09.
- **Ouvert, inchangé** : faire venir des locuteurs ; feu vert du lancement
  public (workflow N8N) ; mesure de convergence ; auto-inscription Odoo, aire
  du 57, attribution Azimut ; seuil « proche » de la contribution à surveiller.

## Revue avant publication : critique impeccable et corrections (28/09/2026)

`/impeccable critique` sur toute l'app, avant sa publication sur le site The
Elsassisch : deux évaluations séparées (revue de design, détecteur + mesures
dans le navigateur), **25/40**, archivée dans `.impeccable/critique/`. Le
détecteur ne trouvait rien dans le code source ; tout est venu du rendu. John
a retenu les P0 et P1, corrigés dans `dad86de`, `23bd8e2` et `bf916ad`.

- **Home mobile** : « Jouer le défi du jour » et « Créer mon compte » ne
  faisaient que 20 px de haut, `flex-1` dans un conteneur en colonne écrasait
  leur `h-12`. `sm:flex-1`. Aucun détecteur ne le voyait : trouvé en mesurant
  dans une iframe de 375 px.
- **Badge « 1 source » en gris** (décision de John, qui révise la règle du
  02/09 « 1 = rouge ») : la plupart des formes n'ont qu'une source, et le
  rouge d'alerte couvrait l'écran d'un « douteux » contraire à « peu attesté
  est publiable », en plus de se confondre avec le rouge de l'alsacien. 2 =
  jaune et 3+ = vert restent. Le jaune était à **2,8:1** (`attention-500`
  foncé à 30 %), le vert à 4,24 (`succes-500` à 31 %) : les trois niveaux
  passent 4,5:1. Les niveaux s'appellent `une`/`deux`/`plusieurs`, plus
  d'après une couleur.
- **Fiches village et prénom** : ces portes d'entrée depuis Google ne
  disaient ni le nom du site ni ce qu'il est. En-tête avec « Elsass Dico »
  cliquable, encart « Et chez toi, comment on le dit ? » (défi du jour,
  compte, connexion). « aire alsacienne » retiré, et « Personne n'a encore dit
  d'où vient cette forme » ne s'affiche plus que là où on peut y répondre
  (absurde sur la fiche d'un village, dont c'est le nom).
- **Carte** : les villages étaient colorés par un hachage de leur forme, des
  couleurs sans signification ni légende. Désormais une seule couleur sans
  recherche ; sur la carte d'un mot ou d'une forme, une couleur **par rang**
  dans le panneau, qui sert de légende (pastille devant chaque forme), sans
  rouge ni bleu. La home dessine ses villages en rouge de marque. **« Voir sur
  la carte »** sur la fiche d'un mot et d'une forme (`?forme=` s'ajoute à
  `?mot=`). Un mot sans aucun village le dit dans le panneau.
- **Trouvé en vérifiant** : `?mot=`/`?forme=` étaient retirés de l'URL au
  montage, ce qui abandonnait la Server Action du mot : la carte restait ~10 s
  sur « Chargement… », jusqu'à la reprise. Même piège que le 27/09 ; l'URL
  n'est nettoyée qu'une fois le chargement fini.
- **Textes** : plus de « attestée(s) » à l'écran, aide de la carte juste
  (« au-dessus », plus « sous la carte »), `/login` dit « Connecte-toi »,
  les tirets longs des fiches de source rendus en point médian à l'affichage
  (la donnée n'est pas touchée), « Retour à la carte » retiré de `/sources`,
  espace avant les parenthèses des suggestions de la carte, champs de la
  carte raccourcis pour le mobile, « Aller à un mot » en 16 px (l'iPhone
  zoomait).
- **Vérifié sur `dev`** : boutons à 48 px et fiche Colmar (en-tête,
  invitation, badges) dans une iframe sans cookies de 375 px ; fiche de
  *bonjour* → « Voir sur la carte » → panneau et message sans village ;
  *Mundolsheim* → pastille verte devant *Mundelse*, point vert à Mundolsheim.
- **Laissés pour plus tard (P2)** : fiche de mot condensée, contribution
  remontée sous le titre, « Copier » rétrogradé, article demandé après la
  forme dans la feuille de contribution, état vide de `/recherche`.
- **En production le 28/09 (PR #81, `ea7c1e0`)** : la fiche Colmar sert
  l'encart d'invitation, `/` et `/jeu` → 200, `/recherche` → 307, plus aucun
  tiret long sur `/sources`. `main` et `dev` alignés.

### Les P2 dans la foulée (28/09/2026)

Commit `ef56098`, à la demande de John.

- **Carte de variante sur une ligne par provenance** (« Écrit dans : … »,
  « Dit à : … ») au lieu d'un intertitre et d'une ligne par source. La phrase
  « Personne n'a encore dit… » ne se répète plus sous chaque forme : la fiche
  le dit une fois, quand aucun village n'est rattaché.
- **Fiche d'un mot et d'une forme** : « Ça se dit autrement chez moi ? » et
  « Voir sur la carte » sous le titre, redits en bas seulement quand la liste
  est longue (plus de deux formes ou sens). Copier et Signaler deviennent deux
  liens discrets : « Copier » pesait plus que la contribution.
- **Feuille de contribution** : le champ de la forme d'abord, l'article
  ensuite, replié derrière « + Préciser l'article (facultatif) ». Il s'ouvre
  seul dès qu'un article existe (tapé dans le champ, ou forme pré-remplie).
- **Vérifié sur `dev`** : fiche de *bonjour*, sur ordinateur et à 375 px. Le
  bouton de contribution est à 198 px du haut sur téléphone, la page fait
  1 201 px. « d'r Test » tapé dans la feuille → « Test (d'r) », article
  ouvert sur `d'r`. Feuille fermée sans envoi.
- **`/recherche` reste la barre seule** (confirmé par John le 28/09) : la
  revue proposait des mots d'exemple sous la barre, John garde son choix du
  26/09. Ne pas le reproposer.
- **En production le 28/09 (PR #83)** : fiche Colmar avec « Écrit dans »,
  `/` et `/jeu` → 200, `/recherche` → 307.
- **Mis à jour dans la foulée** : `PRODUCT.md` (badge gris, barre seule),
  Odoo 882 (même chose), `documentation/10-VISION-PRODUIT.md`, mémoires.
  Export des contributions non relancé : aucun vote ni forme dans la session.

## Plan en attente : automatiser l'export des contributions (28/09/2026)

**Validé par John, à faire à la prochaine session.** Aujourd'hui,
`scripts/exporter-contributions.mts` ne tourne que si Claude le lance à une
clôture de session. La base est toujours à jour ; seul le fichier
`data/contributions/journal.jsonl` peut prendre du retard. Il ne sert qu'à une
régénération volontaire du dictionnaire (`deriver.mts` puis
`importer-contributions.mts`). Contre une perte de la base, c'est la sauvegarde
Coolify de 3 h qui protège.

1. **Route protégée** `GET /api/automatisation/contributions`, même jeton
   `AUTOMATISATION_API_TOKEN` et même forme que `/api/automatisation/defi-du-jour`.
   Elle rend le contenu exact de l'export actuel (clés naturelles, aucun
   membre, dates au jour : le dépôt est public). Le code d'export passe dans
   `src/lib/` et le script l'appelle aussi, pour n'avoir qu'une seule version.
2. **Workflow N8N quotidien** (vers 4 h, après la sauvegarde de 3 h) : appelle
   la route, lit le fichier actuel par l'API GitHub, **ne commite sur `dev`
   que si le contenu a changé**. Construit et testé par Claude, activé par
   John.
3. **Coolify** : exclure `data/contributions/` des chemins surveillés de
   `elsass-dico:dev`, sinon chaque export relance un build.

**À faire par John** : un credential GitHub dans N8N (jeton en écriture sur le
seul dépôt `Elsass-dico`), et le réglage des chemins surveillés dans Coolify
(le MCP Coolify est en lecture seule). Écarté : GitHub Actions, qui devrait
atteindre Postgres et donc ouvrir le port 5444 en permanence.

## Clôture de session (28/09/2026, soir)

Revue `/impeccable critique` avant publication (25/40), P0, P1 et P2 corrigés
et en production (PR #81, #83), documentation à jour (PR #84, Odoo 882).
**`main` et `dev` identiques.** Export des contributions non relancé : aucun
vote ni forme dans la session.

- **Prochaine session** : le plan ci-dessus.
- **État de la base relu le 29/09** (lecture seule) : 2 membres, tous deux
  avec un village ; 2 villages rattachés (*Mundelse* à Mundolsheim, *zö* à
  Illkirch-Graffenstaden) ; 4 événements au journal (3 poses, 1 retrait), 0 mot
  créé par un membre. **`journal.jsonl` est identique** : l'automatisation
  n'aura rien à rattraper.
- **Constaté par John sur son téléphone** (28/09) : le bouton « Partager » du
  jeu fonctionne, dernier point en attente depuis le 26/09.
- **Ouvert, inchangé** : faire venir des locuteurs ; feu vert du lancement
  public (workflow N8N du défi) ; mesure de convergence ; auto-inscription
  Odoo, aire du 57, attribution Azimut ; seuil « proche » de la contribution à
  surveiller.

## Ménage du dépôt (30/09/2026)

Vu par John sur GitHub : des restes d'avant la refonte. Retirés (l'historique
git les garde) : `supabase/` (18 migrations SQL, remplacées par `prisma/`
depuis le 12/09), `design_handoff_mobile_app/` (implémenté le 28/08),
`.design-sync/` avec ses entrées `.gitignore`, et `AI_RULES.md`, qui imposait
encore un guide « Supabase self-hosted » avant toute opération en base. Le
README est réécrit (carte des parlers, Prisma, pnpm, variables
d'environnement, chaîne de reconstruction). Les commentaires de code qui
citaient le dossier du handoff renvoient à l'historique git. Aucun fichier du
build ni du `Dockerfile` ne s'en servait ; `typecheck` propre.

`temp_dict_analysis.html` (copie de 2015 de la page du dictionnaire de
culture_alsace, lue par aucun script) retiré aussi, sur décision de John.

## Audit de sécurité : Next.js monté en urgence (02/10/2026)

Premier audit de sécurité du projet (`/impeccable audit`, qui ne couvre pas la
sécurité : audit fait à part, code + `pnpm audit` + sondes sur la production).

- **P0 corrigé : Next 15.3.4 → 15.5.27, React 19.1 → 19.3.0** (`74c8f93`).
  15.3.4 portait trois failles d'exécution de code à distance sans compte,
  dont GHSA-9qr9-h5gf-34mp (« React2Shell », protocole des Server Actions,
  exploitée en masse depuis décembre 2025) et une faille de l'optimiseur
  d'images (`/_next/image` répond en production). Le site a tourné des
  semaines avec : **le conteneur est à considérer comme possiblement
  compromis.** À faire par John : changer `SESSION_SECRET`, le mot de passe
  Postgres (`DATABASE_URL`, deux applications Coolify) et
  `AUTOMATISATION_API_TOKEN` (et son credential N8N), regarder les journaux du
  conteneur.
- **Piège de test** : avec React 19.3, la page ne s'hydrate pas tant que
  l'onglet n'a pas peint. L'onglet piloté est caché (`visibilityState:
  hidden`) : le dictionnaire restait sur son squelette, sans aucune requête,
  jusqu'à une capture d'écran. Pas un bug, un vrai visiteur a un onglet
  visible. **Faire une capture avant de conclure qu'un écran ne charge pas.**
- `node_modules` pointait encore vers l'ancien emplacement du projet
  (`App/Elsass_dico`), d'où `ERR_PNPM_UNEXPECTED_VIRTUAL_STORE` : réinstallé.
- **Lecture du dictionnaire verrouillée** (décision de John, `bf140d8`). Next
  expose sur chaque page toutes les Server Actions que ses composants
  importent, et `/jeu`, ouvert sans compte, embarque le parcours de
  contribution : un `POST /jeu` avec l'identifiant de `rechercherAction`
  (lisible dans le JS public) rendait le dictionnaire à un anonyme, vérifié en
  production. `estConnecte()` (`session-serveur.ts`) garde désormais les douze
  actions de lecture (recherche, A-Z et saut de page dans les deux sens, fiche
  d'un mot et d'une forme, trois actions de la carte). La home dessine sa
  carte par `chargerPointsCarte()` (`lib/villages.ts`), plus par l'action.
  **Vérifié sur `dev`** : sans cookie, `rechercherAction` rend `[]` et
  `chargerLemme` `null` ; la home dessine toujours ses villages ; avec la
  session de John, « salaire » rend ses résultats.
  **Règle** : une Server Action de lecture se garde elle-même, le middleware
  ne protège que la page d'où part le `POST`.
- **Restent ouverts** : redirection ouverte dans `/api/session/refresh`
  (`?suite=/%09/site` passe le filtre) ; aucun en-tête de sécurité (HSTS,
  `frame-ancestors`, `nosniff`) ; aucune limite de tentatives sur la
  connexion ni les signalements ; proxy `/api/proxy/*` du gabarit, à retirer.

## Clôture de session (02/10/2026)

Audit de sécurité, deux correctifs poussés sur `dev` : Next 15.5.27
(`74c8f93`) et lecture du dictionnaire réservée aux membres (`bf140d8`).

- **PR #90 fusionnée dans `main`** (`daab432`, par John). Production
  redéployée et sondée sans cookie : `/`, `/jeu`, `/sources`, une fiche
  village → 200 ; `/recherche`, `/admin` → 307 ; automatisation → 401 ;
  `POST /jeu` avec `rechercherAction` → `[]` (rendait les résultats le
  matin même) ; la home dessine toujours ses villages.
- **À faire par John après la fusion** : changer `SESSION_SECRET`, le mot de
  passe Postgres (`DATABASE_URL`, deux applications Coolify),
  `AUTOMATISATION_API_TOKEN` et son credential N8N ; lire les journaux du
  conteneur.
- **Prochains correctifs prêts** : redirection ouverte de
  `/api/session/refresh`, en-têtes de sécurité dans `next.config.ts`, retrait
  du proxy `/api/proxy/*`, limite de tentatives sur la connexion.
- **Export des contributions** non relancé : aucun vote ni aucune forme dans
  la session.

## Marketing : le public a 60 ans, le parcours d'inscription est le vrai frein (06/10/2026)

Session ouverte sur le marketing, et tout de suite ramenée au produit par un
retour de John : **le public a plutôt 60 ans que 40**. Toutes les personnes de
plus de 60 ans à qui il a fait tester l'app l'ont regardée sans comprendre, et
la moitié n'a pas su naviguer. Consigné dans Odoo 882, `PRODUCT.md` et la
mémoire (`public-60-ans-clarte`).

- **Textes du jeu réécrits** (« Le jeu te montre un nom en alsacien. Tu as 4
  réponses en français : à toi de trouver la bonne. », « Aujourd'hui, 5
  villages à retrouver. Le même défi pour tout le monde. »). Trois
  propositions refusées avant celle-là, et c'est la leçon : **pas de
  préambule** (« En Alsace, chaque village a aussi un nom en alsacien » a été
  rejeté), pas de tournure littéraire (« du plus transparent au plus
  coriace »), la règle du jeu directement, avec des chiffres.
- **Le partage passe par un lien, plus par un fichier** (`0d0f2ce`). Vu sur
  les captures de John (`documentation/Screenshot_1.png` et `_2.png`) : quand
  l'image n'était pas chargée avant le toucher, seul le texte partait, Android
  renvoyait parfois vers la galerie, et l'aperçu tiré du lien montrait le
  défi du jour (n° 5) et non celui joué (n° 4). Le texte partagé porte
  maintenant `/jeu?n=4&r=11110`, et `generateMetadata` de `/jeu` en tire un
  aperçu Open Graph avec le score. L'écran ignore ces paramètres : on joue le
  défi du jour. **Vérifié sur `dev`** en `curl` (`og:title` « Le défi du jour
  n° 4 : 4/5 », image du score, nouvelle invitation sans « Quel village dit
  ça ? »). L'image de l'aperçu est servie par le domaine de production
  (`metadataBase`), qui savait déjà dessiner un score. **Reste à constater par
  John sur son téléphone.** Pas encore fusionné dans `main`.
- **Le vrai frein est le parcours d'inscription.** Après le défi, un invité
  doit trouver le retour (pas de menu), comprendre sur la home que le dico
  demande un compte, le créer sur theelsassisch.com, comprendre qu'il doit
  revenir, se connecter. Rien ne l'explique.
- **Décisions de John** : le dictionnaire reste réservé aux membres (sinon
  personne ne découvre la carte ni la contribution) ; **pas de création de
  compte depuis le dico** : un seul compte pour tous les projets, et le
  passage par le site est l'entonnoir de la marque ; le retour après
  inscription va vers **`/application`**, la page de l'univers, jamais vers un
  projet (un client de la boutique ou d'Elsass Game ne doit pas se voir
  proposer Elsass Dico).
- **Vérifié en lecture seule sur Odoo** : version 19, inscription libre
  (`auth_signup.invitation_scope = b2c`) et immédiate, le formulaire garde le
  champ `redirect`. Le retour ne demande donc aucune modification d'Odoo :
  seul le lien du dico (`/web/signup?redirect=/application`) le porte. **Non
  prouvé** : qu'Odoo envoie bien sur `/application` après l'inscription, il
  faut une vraie inscription test (par John, adresse jetable). La session
  n'est pas partagée entre le site et le dico : chaque étape doit dire « même
  email, même mot de passe ».
- **`/application` n'est pas publiée** (404 public). Défauts relevés, à
  corriger avec John avant publication : carte Elsass Dico avec l'ancienne
  phrase « Salut ! Cherche un mot… » et un bouton vers la home plutôt que la
  connexion ; section « En phase de TEST » qui expose `elsass-dico-dev` et
  `elsass-game-dev` ; boutons Elsass Chat et « Vos idées » vers `/contactus`
  avec des libellés copiés-collés ; images partagées entre cartes. **John veut
  comprendre ce qu'on peut faire sur Odoo avant de toucher au site.**

**Prochaine session, dans l'ordre** : (1) l'écran de fin de défi qui explique
les deux étapes, bouton vers l'inscription avec retour ; (2) l'inscription
test par John ; (3) les textes de `/application`, proposés avant toute
modification ; (4) l'inventaire de tous les textes de l'app, présenté avant
d'y toucher. Odoo 882 et 883 mis à jour (le 883 porte le plan).
Export des contributions non relancé : aucun vote ni aucune forme.

## Règles de travail

- Ne jamais inventer de traduction alsacienne, même pour un exemple ou un test.
- Ne jamais afficher une forme sans dire ce qui la fonde — combien de sources
  écrites, combien de villages. Peu attesté est publiable ; le faire passer pour
  bien attesté ne l'est pas. **Ne jamais additionner des sources et des villages
  dans un même chiffre** : c'est la confusion qui a produit le bug de la PR #41.
- Toujours demander avant de supprimer des données existantes.
- Mesurer avant d'écrire. Deux chantiers ont été annulés par la mesure préalable
  (04/09, 09/09) : c'est un succès de la méthode, pas du temps perdu. Et le
  12/09, une mesure a démenti une affirmation de notre propre documentation —
  « plusieurs Mo, indéfendable en mobile-first » valait 97 Ko.
- **L'app ne dépend d'aucun service extérieur** (12/09/2026). Une bibliothèque
  dans le bundle et des données versionnées sont à nous ; un serveur qu'on
  interroge à l'exécution ne l'est pas, quelle que soit la qualité du
  fournisseur.
- **Respecter les licences des données qu'on réutilise**, y compris quand rien
  ne nous y oblige en pratique. Le projet a écarté trois sources lexicales sur
  ce motif ; une mention de paternité peut changer de place, jamais disparaître.

## Le 404 à la réouverture de l'app (07/10/2026)

Retour de John : en rouvrant l'app, une page « n'existe pas », puis un
rechargement, puis l'app. **Cause non établie** : sa session était encore
valide pendant le contrôle, donc pas de reproduction. Deux pistes : session
expirée, ou version déployée depuis la dernière ouverture (ancienne app en
mémoire qui demande des fichiers ou des actions disparus).

**Défaut réel trouvé en chemin, corrigé (`92835b7`)** : avec une session courte
expirée, le middleware redirigeait aussi les Server Actions vers
`/api/session/refresh`. Un 307 garde la méthode POST, la route n'accepte que
GET : 405, et le premier chargement d'un écran resté ouvert échouait. Le
middleware laisse désormais passer une action (en-tête `next-action`) quand le
jeton de renouvellement est valide, et `sessionActuelle()` renouvelle sur place
(cookies posés quand Next le permet). Effet de bord voulu : `/`, adresse de
démarrage de l'app installée, renvoie un membre à la session expirée vers
`/recherche` au lieu de lui montrer la présentation.

Vérifié : typecheck, build 974/974, sondes sur `dev` (pages publiques 200,
`/recherche` 307, action anonyme ou à faux jeton → `/login`). **Non vérifié** :
le cas réel d'une session expirée, à constater par John après 30 minutes.

## Retour vers `/application` après l'inscription (08/10/2026)

`URL_INSCRIPTION_ODOO` porte désormais `?redirect=/application` (`256915e`) :
les cinq boutons « Créer un compte » passent par cette constante. John a publié
`/application` (`website.page` 29), auparavant en 404. **Testé de bout en bout
par John** depuis `dev` (`theelsassisch+test@gmail.com`) : inscription, arrivée
sur `/application`, connexion au dico avec les mêmes identifiants, membre créé.
Membre de test supprimé ensuite (`supprimer-membre.mts`, aucune contribution) ;
le compte Odoo reste à supprimer par John. La section « phase de TEST » de
`/application` expose encore l'adresse `-dev`.

## Clôture de session (08/10/2026)

**PR #91** (`dev` → `main`), fusionnée par commit de merge : retour vers
`/application`, correctif du 405 sur les Server Actions, partage du défi par
lien, `CLAUDE.md` réduit et ce journal créé. Odoo 883 mis à jour (inscription
faite, `/application` publiée). Export des contributions non relancé : aucun
vote ni forme dans la session (le membre de test n'a rien contribué).

### `/application` réécrite (08/10/2026)

Textes proposés par Claude, appliqués par John dans l'éditeur du site
(vouvoiement, comme le reste du site). En-tête : « Votre compte The Elsassisch
vous ouvre tous ces projets. Le même email et le même mot de passe partout. »
Carte Elsass Dico : « Le dictionnaire français-alsacien, village par village »,
bouton « Ouvrir le dictionnaire » vers `/login`. Section test : plus aucun lien
`-dev`, boutons « Me proposer comme testeur » vers `/contactus`. Relu sur la
page servie : un point final collé à l'URL (`/login.`, 404) et une phrase
coupée, corrigés par John dans la foulée. **Restent** : les boutons d'Elsass
Chat et de « Vos idées » (libellés copiés-collés), et « Connectez-vous… » sous
Cours et Forum, peut-être trompeur s'ils se lisent sans compte.
**Piège** : des « � » vus dans le texte venaient de la console Windows qui
décodait mal l'UTF-8, pas de la page (aucun U+FFFD dans le HTML). Lire les
octets avant de signaler un caractère cassé.

### Fin de défi : l'invitation au compte (08/10/2026)

- **`InvitationCompte`** (`src/app/jeu/bilan.tsx`) réécrite. Elle s'affiche en
  fin de défi et sur l'accueil du jeu, pour les invités seulement. Un membre
  voit à la place, en fin de défi, la question « comment dis-tu ce mot dans ton
  village ? » et, sur l'accueil du jeu, « Partie libre ».
- Une version en deux étapes numérotées (commit `a16b590`) a été jugée trop
  lourde par John. Elle est remplacée.
- **Texte final de John** : titre « Avec un compte The Elsassisch », puis « Tu
  accèdes au dictionnaire, à la carte et tu joues autant que tu veux. Surtout,
  tu peux contribuer à la sauvegarde de l'alsacien, là où il se parle et comment
  il se parle. » Boutons « Créer mon compte » (plein) et « Me connecter »
  (bordé). Puis : « Le compte se crée sur theelsassisch.com. Reviens ensuite ici
  et connecte-toi avec le même email et le même mot de passe. »
- **Ne pas écrire qu'un compte sert à « jouer tous les jours »** : le défi du
  jour se joue sans compte.
- **Accueil** : « 5 questions, sans compte » devient « 5 questions à la suite ».
  **John : inutile de dire « sans compte »**.
- Vérifié sur dev, en ordinateur et dans une iframe de 375 px, sans défilement
  horizontal. PR #93 mergée par John, vérifiée en production (updated_at + code
  servi).
- **Méthode** : depuis le 08/10, une session Opus (« Elsass Dico Orchestrateur »)
  planifie et relit, une session Haiku (« Elsas Dico Operateur ») exécute.
- **Restent** : le constat de John sur téléphone ; les clics « par référence » de
  Chrome piloté, qui ne naviguent pas toujours au premier coup (probable
  artefact de l'outil, non prouvé).
- Export des contributions non relancé : aucun vote ni forme dans la session.

### Inventaire et correction des textes, retour depuis la carte (08/10/2026)

- **Inventaire** : 577 textes relevés dans le code (`documentation/24-INVENTAIRE-TEXTES.md`, état AVANT corrections). Aucun tiret long, aucun vouvoiement.
- **Le jeu était décrit faux à deux endroits** (« Quel village dit ça ? », « tu devines de quel village il vient ») : une seule phrase partout, « On te montre le nom d'un village en alsacien. Tu retrouves son nom en français parmi 4 réponses. » Métadonnées et image de partage inchangées.
- **Décision de John : « forme » disparaît du texte affiché** : « façon de dire » pour la chose, « mot alsacien » pour ce qu'on tape, cherche ou parcourt. « Revendiquer » disparaît aussi. Les pages `/admin` gardent leur vocabulaire (lues par John seul ; restent « forme alsacienne » dans Mots ajoutés et « une forme précise » dans Signalements).
- Pages introuvable et erreur en français (`src/app/not-found.tsx`, `src/app/error.tsx`) : avant, texte anglais par défaut de Next. **Peut-être le « 404 à la réouverture » vu par John** : non établi.
- Titre « Traducteur » devient « Dictionnaire français-alsacien » (un traducteur évoque la traduction automatique). « Sans témoin » devient « 0 source, 0 village ». « Compte indisponible, contacte un administrateur » devient « Connexion impossible, réessaie dans un instant » (c'était une erreur de base). Population du village : espace fine U+202F remplacée. Libellés unifiés : « Jouer le défi du jour », « Me connecter », « Créer mon compte ».
- **Carte : « Revenir à la fiche de « … » »** quand on arrive par « Voir sur la carte » (paramètre `retour=1` posé par `LienCarte` seul). **Piège** : un `<Link>` vers la fiche empilait une entrée, et le chevron de la fiche ramenait à la carte vidée ; c'est un `router.back()` (bug vu par John, corrigé dans `08d36c4`). Testé : Dictionnaire → B → Babette → carte → fiche → chevron → liste B. Non retesté : depuis une fiche `/forme`, et disparition du lien en tapant un autre mot.
- PR #94 mergée, vérifiée en prod (updated_at + code servi).
- Export des contributions non relancé : aucun vote ni forme.

### Les quatre failles de l'audit du 02/10 (08/10/2026)

- **Redirection ouverte de `/api/session/refresh`** (`ddbbce8`) : `destinationSure()` vit dans `src/lib/destination-sure.ts`. Elle refuse les caractères de contrôle et l'antislash, résout l'URL sur une origine fictive, et renvoie la forme normalisée. **Piège** : `/./../..//site` se normalise en `//site`, qui est une URL absolue pour le navigateur ; une garde l'a ajouté. 14 entrées testées hors dépôt. Non rejouable en direct sans session expirée.
- **En-têtes de sécurité** (`c92a535`) : HSTS sans preload, `nosniff`, `strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` avec `frame-ancestors 'self'` (nos tests mobile chargent l'app en iframe de même origine), `Permissions-Policy` (`geolocation=()` aussi par doctrine), et plus de `X-Powered-By`. **Pas de CSP complète** : elle demanderait des nonces pour les scripts inline de Next, chantier à part. Vérifié par `curl` sur `/`, `/jeu`, `/login` et l'image de partage ; la carte fonctionne.
- **Proxy `/api/proxy/*` du gabarit retiré** (`3afab26`), aucun usage dans le dépôt. `EXTERNAL_API_URL` dans Coolify : non vérifiable par le MCP, à regarder par John.
- **Limite de tentatives** (`8b1e463`) : en mémoire du process (`src/lib/limite-tentatives-serveur.ts`), remise à zéro à chaque déploiement, accepté. Connexion : **5 échecs par email, 20 par IP, sur 15 min**, vérifiés avant tout appel à Odoo ; seuls les refus comptent. **`lib/odoo.ts` distingue désormais un refus (`null`) d'une panne (`ErreurOdoo`)** : une panne d'Odoo affiche « Connexion impossible, réessaie dans un instant » au lieu de « mot de passe incorrect ». IP : `x-real-ip`, sinon la valeur la plus à droite de `x-forwarded-for`. **IP inconnue : pas de limite par IP** (sinon une clé partagée par tous les membres). Signalements : 10 par membre et par heure. Testé : limiteur seul (11 vérifications, hors dépôt) ; un refus réel sur dev avec un compte inexistant affiche bien « Adresse email ou mot de passe incorrect ». **Non constaté** : que le proxy pose `x-real-ip`.
- Export des contributions non relancé : aucun vote ni forme.
- PR #95 mergée, vérifiée en production (en-têtes par curl).
- John a changé `SESSION_SECRET` (main et dev) et révoqué « Claude Full » ; le MCP Coolify utilisait ce jeton, il est coupé jusqu'à un nouveau jeton en lecture seule.

### Liste d'insultes de dj.fabz.free.fr : en attente (08/10/2026)

John propose d'importer http://www.dj.fabz.free.fr/insultes.htm. La page compte
848 entrées en trois colonnes : l'alsacien, une traduction mot à mot et parfois
le sens. C'est la page perso de « DJ Fab'z » sur free.fr (dernière mise à jour
en 2005), sans auteur nommé, sans provenance, sans licence et sans village.
Quelques ajouts récents sont visiblement des blagues (« deux chvaux frotz »).

On n'importe pas telle quelle. Un badge « 1 source » ferait passer la page pour
une source écrite (règle 2). La reprise en bloc d'une compilation sans accord
ne respecte pas la règle des licences. Et les sens ne peuvent pas être écrits
par un LLM. Trois voies ont été proposées : A, retrouver le livre d'origine
(piste : un dictionnaire alsacien-français des jurons) ; B, écrire à l'auteur ;
C, s'en servir sans rien publier pour croiser avec les lemmes existants et
viser les entrées qu'une source reconnue ou un locuteur confirme.
Recommandation : C, puis A. **Décision reportée à la prochaine session.**

### Liste d'insultes de dj.fabz.free.fr : intégrée (09/10/2026)

- **Croisement d'abord (voie C)**, en lecture seule : la page compte 874
  entrées (pas 848). Environ 7 seulement existaient déjà en base (bleed, essel,
  klowe, lüsbüe, simbel, vüjel, wäckes), environ 39 sont des graphies voisines
  et environ 828 sont absentes. Piège : `cleDeForme` tient compte des
  majuscules (la base écrit « Lüsbüe », la liste « lüsbüe »).
- **Piste du livre d'origine (voie A)** : *Le petit dictionnaire des injures
  alsaciennes*, Raymond Matzen (Le Verger, 13e éd. 2010, ISBN
  978-2-84574-089-1). Que la page le recopie n'est pas prouvé. Martin &
  Lienhart (déjà source, 5 toponymes) : sens en allemand, couche numérique de
  Trèves toujours sans licence (dépôt CLARIN.SI 11356/1642 : ni licence ni
  fichier).
- **Décision de John** : on intègre, sans démarche d'autorisation, « peu
  importe le nombre de sources ». La page devient la source `dj_fabz`,
  traitée comme `culture_alsace` (site perso sans licence) : brut versionné,
  parseur rejouable `scripts/extract/dj_fabz/insultes.py`, formes verbatim,
  crédit sur `/sources`, badge 1 source. `francais` = le sens de la page,
  sinon son mot à mot ; `contexte` = « insulte » ; fiabilité 4 (l'échelle va
  de 1, ouvrage de référence, à 3, `culture_alsace`). 11 lignes sans aucun
  français omises. Résultat : 863 attestations, 668 fiches.
- **Fiches en double corrigées** : typé d'abord par l'alsacien (espace =
  expression), « alcoolique (insulte) » donnait deux fiches, puisque le type
  entre dans la clé du lemme. Typé désormais par le français (`28094fb` sur
  `data`). La base a été nettoyée par un script jetable lancé par John
  (garde-fous : aucun vote, signalement ni contribution de membre sur ces
  formes ; retrait des seules données `dj_fabz`), puis importer + deriver.
  Base : 26 526 lemmes, 42 510 variantes. Vérifié à l'écran : une seule
  fiche « alcoolique (insulte) », 17 formes, « Écrit dans : Insultes
  alsaciennes (page de DJ Fab'z…) » ; `/sources` affiche 863 entrées sur main
  et dev.
- **Commit sur `data` depuis Windows** : la branche contient un nom de fichier
  avec « ? », invalide sur NTFS. Ni checkout, ni reset, ni index possibles.
  Les commits `fbddb54` et `28094fb` ont été construits par plumbing
  (`hash-object`, `mktree`, `commit-tree`, `update-ref`), sans index ni
  disque, et sans désactiver `core.protectNTFS`.
- L'écriture en base de production est refusée à Claude par le garde-fou
  automatique : c'est John qui lance `importer-data.mts` / `deriver.mts`.

### Mot de passe Postgres changé (09/10/2026)

- Avertissement Coolify : la case mot de passe de la ressource Postgres ne
  change pas le rôle en base ; elle sert aux automatisations (sauvegardes) et
  doit être resynchronisée à la main après tout changement en base.
- `\password` dans le terminal web Coolify : impossible de coller, abandonné
  sans effet (vérifié : ancien mot de passe toujours valide).
- Méthode retenue : script jetable lancé par John depuis son PC via le port
  5444 (`ALTER ROLE`, vérification avec le nouveau mot de passe, réécriture de
  `.env.local`, copie dans le presse-papiers, jamais affiché). Puis John a
  collé le mot de passe dans Coolify (ressource Postgres, `DATABASE_URL`
  runtime + build sur dev et main) et redéployé.
- Vérifié : `/`, `/sources`, `/jeu`, `/village/strasbourg-67482` en 200 sur
  main et dev, slug inconnu en 404 (lecture en base, pas 500). Sauvegarde
  manuelle Coolify réussie (constatée par John).
- `AUTOMATISATION_API_TOKEN` changé ensuite par John (main, dev, credential
  N8N du même nom) ; faux jeton refusé en 401 sur les deux. Rotation des
  secrets de l'audit terminée. Reste : port 5444 toujours public.

### CSP complète avec nonce (09/10/2026)

- Dernier point de l'audit du 02/10. Le middleware pose à chaque page une CSP
  avec un nonce neuf (`3ea953b`) : `script-src 'self' 'nonce-…'
  'strict-dynamic'`, rien d'extérieur (aucun service extérieur, doctrine),
  `style-src 'unsafe-inline'` (Leaflet, sonner, attributs `style`),
  `frame-ancestors 'self'` (tests en iframe), `form-action 'self'`
  (l'authentification Odoo se fait côté serveur), `object-src 'none'`.
- Possible sans coût parce que toutes les pages sont déjà rendues à la
  demande (`Cache-Control: no-store` partout, y compris `/village`) : le
  `generateStaticParams` ne produit aucune page servie telle quelle. Si une
  page devenait statique un jour, elle perdrait son JavaScript.
- Chrome n'atteint pas le serveur local (`pnpm dev`) : testé sur dev.
  Vérifié par la nav, avec écoute de `securitypolicyviolation` : accueil,
  jeu (défi lancé), fiche village, tableau de bord, carte Leaflet,
  recherche, fiche, inverseur de sens, dictionnaire, admin. Zéro blocage,
  aucune ressource extérieure.
- En production par la PR #96 (merge). Vérifié sur main par la nav : accueil,
  jeu (défi lancé), zéro blocage.

### Export automatique des contributions (09/10/2026)

Plan du 28/09, devenu urgent avec la fermeture du port 5444 (le script
d'export demande maintenant d'ouvrir la base).

- **Route** `GET /api/automatisation/contributions` (`0858fa7`) : rend le
  contenu exact de `data/contributions/journal.jsonl`, même jeton que la
  route du défi. Requête et format sortis du script vers
  `src/lib/journal-contributions.ts` (le script et la route les partagent,
  `scripts/lib/journal.mts` devient un relais) ; garde du jeton mise en commun
  dans `src/lib/automatisation-serveur.ts`.
- **Workflow N8N** `OP_EXPORT_CONTRIBUTIONS_DICO` (`O2DJ7R3WMhTtGMi8`),
  inactif : chaque nuit à 4 h, lit la route sur main, lit le fichier sur `dev`
  par l'API GitHub, ne commite que s'il a changé. **Refuse d'écrire si la base
  a moins de lignes que le fichier** (le journal est en ajout seul : une base
  vide ou en reconstruction n'écrasera jamais le dépôt). Toute erreur part au
  workflow d'alerte habituel (`5VIeHpxV1Ve1QwY0`).
- **À faire par John** : credential GitHub (jeton à granularité fine, dépôt
  `Elsass-dico` seul, droit Contents en écriture) nommé « GitHub Elsass-dico
  (contenu) » ; vérifier que les nœuds ont leurs credentials ; watch paths
  Coolify de `elsass-dico:dev` (`**` puis `!data/contributions/**`, la
  dernière règle gagne) ; activer.
- **Fait par John** : credential GitHub, watch paths Coolify de dev
  (`**` puis `!data/contributions/**`), workflow activé. PR #97 fusionnée
  (route sur main, 401 sans jeton).
- **Testé** : premier passage manuel = commit `8f2c252` sur `dev`, 8
  événements dont 4 jamais exportés (28/09 au 04/10), aucun membre dans le
  fichier. Second passage : rien à écrire, aucun commit. Le script
  d'export reste utilisable en secours (port 5444 à rouvrir).

## Clôture de session (09/10/2026, soir)

Audit de sécurité du 02/10 soldé : secrets changés (mot de passe Postgres,
jeton d'automatisation, jeton Coolify), port 5444 fermé, CSP avec nonce en
production (PR #96). Export des contributions automatisé (PR #97, workflow
N8N actif). MCP Coolify rétabli : le 401 venait d'un jeton révoqué dans
`~/.claude.json`, commun à toutes les sessions.

- **Prochaine session** : rien d'imposé.
- **Reste côté John** : feu vert du défi hebdomadaire ; boutons de
  `/application` ; vérifier qu'un commit `data:` de N8N ne redéploie pas dev.
- **Mise à jour (09/10, plus tard)** : boutons de `/application` faits par
  John, point fermé (CLAUDE.md, Odoo 883). Lancement public prévu « très
  bientôt », toujours en attente de son feu vert.

## Icônes du menu, notifications du défi du jour, installation (09-10/10/2026)

- **Icônes du menu** agrandies de 50 % (20 → 30 px), rail et barre du bas
  (demande de John).
- **Notifications du défi du jour** (plan Odoo 930, écrit avec la session
  « The Elsassisch World », même mécanique que l'app marketing, Odoo 929).
  Décisions de John : exception à « aucun service extérieur » acceptée
  (l'envoi passe par Google ou Apple, c'est le serveur qui leur parle) ;
  10 h, une fois par jour ; membres seulement ; prêt AVANT l'annonce
  publique ; texte « Défi du jour : 5 villages », sans durée (la forme
  « <nombre> <ce qu'on devine> » servira à « 5 mots » plus tard).
  - Table `abonnements_push` (endpoint, membre en cascade, `dernier_defi`).
  - `public/sw.js`, exclu du matcher du middleware (lui seul, pas tous les
    `.js`) ; **`worker-src 'self'` obligatoire** : `'strict-dynamic'` annule
    `'self'` dans `script-src`, sur lequel `worker-src` retomberait.
  - `POST /api/automatisation/notifier-defi` (jeton d'automatisation) :
    rien à qui a FINI le défi (une partie est créée dès qu'on le commence),
    une fois par jour même si N8N déclenche deux fois (réservation de
    `dernier_defi` avant l'envoi), 404/410 = abonnement supprimé,
    `?simuler=1` pour le workflow d'essai. N8N n'appelle que `main` : dev
    partage la base, donc les abonnés, et la même paire VAPID.
  - Clés VAPID générées dans un fichier du Bureau, collées par John dans
    Coolify (dev et main), fichier supprimé.
  - Workflows N8N `DEFI_DICO_NOTIF_10H` et `TEST_NOTIF_DEFI_DICO` construits
    par l'autre session, en brouillon jusqu'à la PR sur main.
- **Installation du Dico** (retours de John, 10/10) : une consigne iPhone
  lue d'une traite perdait les gens sur Android. Deux gros boutons Android
  et iPhone ouvrent chacun leur marche à suivre ; quand Chrome le permet,
  un seul bouton « Installer » (`beforeinstallprompt`). Puis un **tiroir
  après la connexion**, sur téléphone : « Étape 1 sur 2 · Mets le Dico sur
  ton téléphone » (trois avantages), puis dans le même tiroir « Étape 2 sur
  2 · Reçois le défi chaque matin », puis « C'est prêt ». Une fois par
  visite, « Plus tard » = une semaine, `?tiroir` le force.
- **Testé par John sur son Android** (dev) : installation, notification
  d'essai reçue, parcours du tiroir.
- **PR #98** (`dev` → `main`), fusionnée par commit de merge (`36afa80`).
  Vérifiée en production : `/sw.js` 200 sans session, `notifier-defi` 401
  sans jeton, CSP avec `worker-src 'self'`. Odoo 883 à jour. Reste D4
  (plan 930) : essai simulé N8N, publication de `DEFI_DICO_NOTIF_10H` sur
  accord de John, trois matins sans raté avant l'annonce publique.

## Clôture de session (10/10/2026, nuit)

Notifications du défi du jour en production (PR #98) et en service :
`DEFI_DICO_NOTIF_10H` publié par la session « The Elsassisch World » sur
accord de John (10 h, main seulement). Essai simulé avant publication :
200, défi n° 16, 2 abonnés, 2 seraient prévenus. Odoo 930 tenu par l'autre
session (section 0 « Avancement »), 883 à jour.

- **Prochaine session** : rien d'imposé.
- **D4 à constater par John** : notification à 10 h les 10, 11 et 12/10,
  rien les matins où il a déjà fini le défi. Si elle manque ou arrive deux
  fois : lire le bilan de `notifier-defi` (exécution N8N).
- **Puis** : feu vert du lancement public (`MET_DEFI_DICO_HEBDO`) ; John
  réinstalle le Dico depuis le site public (l'icône installée depuis dev
  ouvre dev).

## Le tiroir d'accueil demande aussi le village (10/10/2026)

- **D4, matin du 10/10** : `DEFI_DICO_NOTIF_10H` a tourné à 10 h (succès) ;
  John a reçu la notification, l'appui ouvre bien le défi dans l'app.
- **Demande de John** : tout demander en une fois après la connexion :
  installer, activer les notifications, **choisir son village**. Le tiroir
  devient une file des seules étapes qui manquent (« Étape N sur M » si
  plusieurs) : installer (pas installé), notifications (inactives, et Dico
  installé ou en passe de l'être), village (profil sans village). « Plus
  tard » remet l'étape une semaine **et passe à la suivante** ; glisser le
  tiroir vers le bas ne remet que l'étape affichée. « C'est prêt » ne
  conclut que si quelque chose a été fait dans le tiroir, et dit quoi.
- La recherche de village de la contribution est sortie en
  `RechercheVillage` (`habillage.tsx`), partagée avec `EtapeVillage`. Dans
  le tiroir, pas d'`autoFocus` : le clavier cacherait l'explication.
- Toujours téléphone seulement : sur ordinateur, « Mon espace » demande le
  village.
- **Puis, à la fin** (demande de John, même jour) : « C'est prêt » propose
  un gros bouton « Faire le défi du jour » vers `/jeu`, sauf si le Dico
  vient d'être installé (le texte dit d'ouvrir l'icône) ou si on est déjà
  sur `/jeu`. Écrit par la session « Operateur Elsass Dico » (Haiku), relu.
- **PR #99** fusionnée par commit de merge (`57f19d4`), vérifiée en
  production : code servi contenant les deux changements, `/sw.js` 200,
  `notifier-defi` 401 sans jeton.
  Odoo 883 à jour (livré, D4 du 10/10 reçue, point fermé).

## Les notifications se demandent dans l'app installée (10/10/2026)

- **Constat de John sur Android** : après l'installation depuis le tiroir,
  l'étape 2 (notifications) se faisait encore dans le navigateur. La
  notification arrivait, mais dans l'app installée « Mon espace » affichait
  « désactivé » ; rouvert depuis l'icône, le tiroir reproposait l'étape, qui
  marchait cette fois. Le navigateur et l'app installée n'ont **pas la même
  autorisation** : l'hypothèse du code (« l'abonnement pris dans le
  navigateur vaut aussi pour l'app ») était fausse.
- **Correctif** : l'étape notifications n'apparaît que dans l'app installée.
  Dans le navigateur : installer, puis village ; « C'est prêt » dit d'ouvrir
  le Dico depuis sa nouvelle icône, « Là, tu pourras recevoir le défi chaque
  matin ». Écrit par « Operateur Elsass Dico », relu.
- **Risque à constater le 11/10 à 10 h** : la déduplication se fait par
  abonnement (`dernier_defi`), pas par membre. Si le téléphone de John garde
  deux abonnements (navigateur et app), il reçoit la notification deux fois.
  Pas mesurable en base (port 5444 fermé).
- Non touché : l'encart de fin de défi et « Mon espace » proposent toujours
  les notifications dans le navigateur, ce qui reste juste pour qui
  n'installe pas le Dico.
- **Vérifié à l'écran sur dev** (compte de test, connecté par John) : dans
  le navigateur, « Étape 1 sur 2 · Mets le Dico sur ton téléphone » sans
  étape notifications ; « Plus tard » ; « Étape 2 sur 2 · Choisis ton
  village » (Sélestat) ; « C'est prêt · Ton village : Sélestat » ; « Faire
  le défi du jour » ouvre le défi n° 16 et ferme le tiroir. Le compte de
  test garde Sélestat (aucun écran ne retire un village).
- **Défaut trouvé pendant la vérification** : « Mon espace » ouvert derrière
  le tiroir demandait encore le village, et au retour par le menu le champ
  de recherche restait ouvert sous l'étape cochée (cache peint d'avant le
  choix, `VillageProfil` ouvert en édition qui ne se refermait pas).
  Correctif (« Operateur Elsass Dico », relu) : le tiroir invalide le cache
  de « Mon espace » et envoie `ed-village-defini`, que la page écoute pour
  se relire ; `VillageProfil` referme l'édition quand le village passe de
  rien à une valeur. Vérifié sur dev : le signal relance le chargement,
  « Sélestat · Changer » s'affiche. Le cas complet (compte sans village)
  n'a pas pu être rejoué.
- **PR #101** (`dev` → `main`), commit de merge. Odoo 883 à jour avant.

## La carte d'un mot attendait 9 s depuis la fiche (10/10/2026)

Retour de John : depuis une fiche, « Voir sur la carte » montrait « « » » et
« Chargement des façons de dire… » plusieurs secondes. Mesuré sur dev :
**9,1 s** par la fiche, 0,7 s en ouvrant l'adresse directement.

- **Cause** : dans `carte-demo.tsx`, l'effet qui retire `?mot=` de l'URL
  tourne dans le même passage que celui qui lit le paramètre. Sa garde
  regardait `motActif`, encore nul à ce moment : l'URL était réécrite avant
  le chargement, Next abandonnait l'action, et le mot n'arrivait qu'au
  délai de `chargerAvecCache` (8 s) plus la reprise (1 s). Le piège du
  27/09, revenu par l'ordre des effets.
- **Correctif** (`d1428bc`) : la garde attend les données elles-mêmes et la
  fin du chargement des villages. Le lien porte aussi le mot français
  (`&titre=`, fiche et premiers pas), comme celui d'une forme : plus de
  guillemets vides ; un vieux lien sans titre n'affiche rien au lieu de « ».
- **Vérifié sur dev** par la fiche : 0,49 s et 0,57 s sur deux mots, URL
  nettoyée après coup, « Revenir à la fiche de « à bon droit » » affiché.
- **PR #102** (`dev` → `main`), commit de merge. Odoo 883 et CLAUDE.md à
  jour avant.

## Boucle de redirections à la première ouverture du jour (10/10/2026)

Retour de John (capture) : en ouvrant l'app le matin, sur l'ordinateur comme
sur le téléphone installé, `ERR_TOO_MANY_REDIRECTS`, puis « Actualiser »
règle tout. Session courte expirée, renouvellement valide. **Non reproduit**
dans un onglet sur dev : `/` → `/recherche` → `/api/session/refresh` →
`/recherche`, 3 redirections, puis la page. Sans cookie, rien ne boucle sur
main. Cause non établie ; probablement le même incident que le « 404 à la
réouverture » du 07/10.

**Suite (10/10, soir)** : John n'a eu aucun souci sur main, seulement sur
dev, qu'il est le seul à ouvrir chaque jour. Il pense à un cache propre à dev
(dev redéploie souvent). Classé comme réglé pour main, **à rouvrir** si la
boucle apparaît sur main (adresse complète à copier avant « Actualiser »).

## Revue avant le lancement public (10/10/2026, soir)

À trois (John, Opus orchestrateur, Haiku opérateur). Parcours d'un nouveau
venu sur main, sans compte puis connecté, ordinateur et 375 px ; l'opérateur
relit les textes du code (aucun tiret long, aucun vouvoiement, pas d'anglais
monté, U+202F déjà neutralisé ; restent « Attestations », « Témoignages »,
« forme » dans l'admin, laissés).

- **Défi** : « Voir la fiche de X » en cours de partie faisait repartir de la
  manche 1. État du défi du jour gardé en `sessionStorage` (clé avec le
  numéro du défi, effacé par « Quitter » / « Terminer la partie »), et la
  flèche de la fiche revient au défi (`?depuis=jeu`, seule valeur reconnue).
  **Testé par John sur dev**, connecté et sans compte.
- **Connexion** : formulaire étiré sur 1 856 px sur ordinateur, `max-w-sm`.
- **`/sources`** : licence Martin & Lienhart réécrite à l'affichage (donnée
  intacte), paternité © Kompetenzzentrum / Trier gardée.
- **Fiche d'un mot sans village** : « Aucun village n'est encore indiqué
  pour ce mot… », au singulier ou au pluriel.
- **Carte d'un mot sur ordinateur** : `fitBounds` arrondissait le zoom vers
  le bas (`zoomSnap` 0,1 sur `/carte` à partir de md), puis le bloc du mot
  apparu au-dessus rétrécissait le conteneur sans que Leaflet le sache
  (il ne suit que `window.resize`) : le Sundgau sortait du cadre.
  `ResizeObserver` qui recadre tant qu'on n'a pas touché la carte. Vérifié
  sur dev.
- **Ouvert, sans urgence** : sur l'accueil public, « maison » montre aussi
  « s' Unternamma » (sens « entreprise », de Culture Alsace). John : à
  changer plus tard.
- **PR #103** (`dev` → `main`), commit de merge.

## « pain » remplace « maison » dans les mots de base (11/10/2026)

L'accueil public montrait « s' Unternamma » (entreprise) sous « maison » :
Culture Alsace range les deux sous la même entrée. Plutôt que toucher la
donnée (verbatim, règle 3), le mot de vitrine change : `pain (le)`, une seule
forme (`s' Brot.`, Culture Alsace). Candidats relus dans les JSONL de la
branche `data` : « eau » écarté (`d'r Gansaschnàps`), « chat » douteux
(`d'r Kàder`). Même liste pour la fin de partie du jeu.

D4 : notifications de 10 h reçues les 10 et 11/10.

Note : la branche `data` garde encore « Raymond Matzen » dans
`data/sources/culture_alsace.json` ; `dev`, `main` et la base disent
« André Nisslé » depuis le 18/09. Laissé (archive, non lue par le site).

## Prénoms : nouvelle source `projet_babel` (11/10/2026)

Demande de John : d'autres sources pour les prénoms (131 lemmes, tous de
Culture Alsace, plus 16 du Wiktionnaire). Recherche web (OLCA, Heimetsproch,
Wikipédia alémanique et allemande, généalogie, Lexilogos) : une seule liste
nouvelle, « Prénoms alsaciens » de Dany Rigal sur projetbabel.org. Lexilogos
ne renvoie qu'à elle et au miroir Nisslé. Rien d'autre en ligne.

- Indépendante de Culture Alsace (autres graphies : Berri / Bäri,
  Schossef / Säpp). 50 lignes, 51 prénoms français, **62 attestations**,
  17 prénoms absents jusque-là (Catherine, Bernard, Madeleine…). 5 couples
  identiques chez les deux auteurs (Georges → Schorsch, Jeanne → Schann…) :
  ils passent à 2 sources.
- Fiche `data/sources/projet_babel.json` (fiabilité 4, comme `dj_fabz`),
  brut, parseur `scripts/extract/projet_babel/prenoms.py` (rejeu identique),
  JSONL. Page en UTF-8 mêlant entités et caractères littéraux (« Nàndel ») :
  décodage UTF-8 puis `html.unescape`. Formes séparées par une espace
  (« Schossef Sepp Seppel », « Madel Len », « Roll Rolles ») découpées,
  signalé dans la fiche.
- Commit `4c00042` sur `data`, par plumbing (outil jetable : `hash-object`,
  `mktree` récursif, `commit-tree`), 4 fichiers ajoutés, rien d'autre.
- **Ingestion** (port 5444 ouvert par John, scripts lancés à sa demande) :
  `importer-data.mts` passe, 62 attestations `projet_babel`. `deriver.mts`
  s'arrête sur « 1 variantes sans lemme » **après** avoir créé les lemmes :
  les slugs de prénoms étaient recalculés sur tout l'ordre alphabétique, et
  le nouveau « Josephine » prenait `josephine`, déjà tenu en base par
  « Joséphine » (culture_alsace, clé distincte : pas d'`unaccent` dans une
  clé). `skipDuplicates` écartait le lemme. 16 fiches prénom sont restées
  quelques minutes sans forme. Correctif : un slug déjà en base reste à son
  lemme, seuls les nouveaux en reçoivent un. Rejeu : 148 prénoms, aucun sans
  forme, « Josephine » → `josephine-2`. Georges → « Schorsch » a 3 sources.
  `/prenom/catherine` (Katel) et `/sources` vérifiés sur main et dev.
- **unprenom.fr, catégorie « Prénoms alsaciens » (proposée par John) :
  écartée.** 120 prénoms sans aucune forme dialectale en regard : la moitié
  reprend dans le même ordre la colonne française de Babel (Albert, Alexis,
  Alfred…), le reste mêle prénoms allemands et anglais (Ludwig, Siegfried,
  Ronald, Jack). Les fiches donnent étymologie et chiffres INSEE ; celle de
  « Katel » n'indique pas Catherine. Rien à attester.

## Second audit de sécurité, avant le lancement public (11/10/2026)

Code relu (16 fichiers d'actions, 5 routes, middleware, `sw.js`), `pnpm
audit --prod`, sondes `curl` sur main. Rien corrigé, rapport seulement.

- **P1, notifications** : `abonnerAction` accepte n'importe quelle adresse
  `https://` comme abonnement, et le serveur y envoie un `POST` (`essaiAction`
  à la demande, sans limite ; l'envoi de 10 h pour toutes les lignes, en
  parallèle sans plafond). Un membre (compte Odoo libre) fait donc appeler par
  le VPS l'adresse qu'il veut, et la réponse distingue 404/410, autre refus et
  succès. Aucune limite du nombre d'abonnements par membre. Correctif proposé :
  liste blanche des services de push (`fcm.googleapis.com`,
  `*.push.apple.com`, `updates.push.services.mozilla.com`,
  `*.notify.windows.com`), 5 abonnements par membre, limite sur l'essai.
  Lu dans le code, pas rejoué (dev et main partagent la base).
- **P2** : aucune limite sur les contributions (formes, mots, votes), publiées
  tout de suite ; les signalements en ont une (10/h).
- **P3** : invité peut lire les réponses du défi par `repondreInviteAction`
  avant de jouer sa partie enregistrée (série) ; parties libres illimitées en
  base ; `rechercherAccueilAction` (publique) sans longueur maximale ; `sw.js`
  ouvre l'URL du message sans vérifier l'origine ; jeton de renouvellement
  (30 j) non révocable ; `x-real-ip` du proxy toujours non constaté ; 42
  avis `pnpm audit`, tous dans des dépendances de build ou de Prisma, aucun
  sur Next 15.5.27.
- **Tient** : les 12 lectures et toutes les écritures se gardent elles-mêmes,
  rôle admin relu en base, désabonnement limité à ses propres lignes, CSP avec
  nonce et en-têtes en production, jeton d'automatisation à temps constant,
  `/entree/x.json` et `/admin.txt` (hors matcher) en 404.
- **P1 et P2 corrigés** (`597c3a0`, fait par la session Opérateur, relu) :
  `endpointAccepte()` (Google, Mozilla, Apple, Microsoft seulement, https,
  port 443, sans identifiants), 5 abonnements par membre (les plus anciens
  remplacés), 5 essais par heure, l'envoi de 10 h ignore les adresses
  refusées (`ignores` au bilan). Contributions : 30 formes ou mots par heure,
  100 votes par heure, et **5 formes au plus par membre sur un même mot**
  (demande de John, masquées comprises). Compteurs en mémoire, comme la
  connexion. Typecheck passe ; `pnpm build` local bloque sur
  `generateStaticParams` (port 5444 fermé) : le build de Coolify fera foi.
- Déployé sur dev (Coolify 21:16). Abonnement puis essai de notification
  reçus sur l'Android de John : le filtre d'adresses laisse passer FCM. PR
  #106 `dev` → `main`.

### Points mineurs du second audit (11/10/2026)

Fait par la session Opérateur (`d738ea6`), relu.

- Défi : un membre connecté qui n'a pas fini sa partie ne lit plus les
  réponses par `repondreInviteAction`. Parties libres : 30 par heure.
- Recherches (accueil, dictionnaire dans les deux sens, vérification d'un
  mot) : au-delà de 100 caractères (`RECHERCHE_MAX`), résultat vide.
- `sw.js` : une adresse hors du domaine ouvre `/jeu`.
- **Jeton de renouvellement révocable** : `ed_refresh` porte un `jti`, id
  d'une ligne `sessions_refresh` (migration additive
  `20261011220000_sessions_refresh`, écrite à la main, non rejouée sur une
  base). La déconnexion supprime la ligne ; le renouvellement garde le même
  `jti` (pas de rotation, deux onglets ne se déconnectent pas l'un l'autre).
  Les anciens jetons, sans `jti`, sont refusés : **chacun se reconnecte une
  fois.** Le jeton court (30 min) reste sans état.
- `x-real-ip` : Traefik 3.7 sans `trustedIPs`, qui écrase les en-têtes
  `X-Forwarded-*` et `X-Real-Ip` venus du client (comportement documenté,
  non observé directement). Tableau de bord Traefik (8080) fermé depuis
  Internet (vérifié).
- **Dépendances : mise à jour écartée.** `pnpm update` faisait passer les
  alertes de 42 à 21 mais montait Radix, react-hook-form, TypeScript, etc.
  Les 42 alertes sont toutes dans des outils de build ou des dépendances
  internes de Prisma, aucune à l'exécution : pas de risque d'écran cassé
  avant le lancement pour un gain nul en production. À refaire après.
- Déployé sur dev. Testé par John sur son téléphone : reconnexion demandée
  (ancien jeton refusé), connexion, déconnexion vers `/login`, reconnexion,
  essai de notification reçu (abonnement intact). PR #107 `dev` → `main`.

### D4 tenu, notifications prêtes pour le lancement (12/10/2026)

- `DEFI_DICO_NOTIF_10H` a réussi les trois matins (10, 11 et 12/10, 10 h).
  Bilan du 12/10 : défi n° 18, 4 abonnements, 4 envois, 0 supprimé, 0 ignoré,
  aucune erreur.
- John a reçu la notification les trois matins, **une seule fois** le 11 et
  le 12 : pas de double abonnement sur son téléphone.
- **D4 est clos.** Le lancement public (`MET_DEFI_DICO_HEBDO`) n'attend plus
  que le feu vert de John. Odoo 883 à jour.
- Aucun commit `data:` cette nuit (pas de contribution) : le non-redéploiement
  de dev après un tel commit reste à constater.
- Bande-annonce du Dico (session « Orchestrateur The Elsassisch World »,
  lecture seule) : « sanglier à six moteurs » = `sechsmotorigewildsaü` et
  « chieur de papier peint » = `dàpéteschiesser`, une forme, source
  `dj_fabz`, contexte « insulte ». « sechsmotorigi Wildsau » n'est pas dans le
  Dico. Lu dans les JSONL de la branche `data` ; capture sur main à faire par
  cette session avant de figer la vidéo.

### Filtre du dictionnaire, barre mobile, insultes, thèmes (16-17/10/2026)

Fait par la session Opérateur (Haiku), relu par l'Orchestrateur.

- **Filtre par catégorie au dictionnaire A-Z** (`9c47ca6`), dans les deux
  sens : Tout, Mots, Expressions, Insultes, Villages, Prénoms. Mesuré sur la
  branche `data` : ~19 100 mots, ~6 300 expressions, ~1 460 toponymes,
  ~160 prénoms ; « proverbe » n'a aucune fiche, donc pas de bouton.
  **Insultes = `contexte = 'insulte'`**, pas un type : Mots et Expressions
  gardent leurs insultes. Prédicat unique `correspondAuFiltre()`
  (`lib/dictionnaire.ts`) et son miroir SQL `conditionFiltre()`
  (`lib/filtre-dico-serveur.ts`). URL `?filtre=`. Côté alsacien, l'aperçu
  d'une forme ne garde que les sens du filtre ; la fiche reste complète.
  Pas de phrase d'avertissement sous « Insultes » (John : trop d'info).
- **Barre du haut retirée sur mobile** (`a67f5d2`) pour les écrans racine
  (inverseur 52 px + en-tête 56 px, trop haut). L'inverseur reste et porte
  l'encoche ; les écrans à chevron retour gardent leur en-tête. « Mon
  espace » revient dans la barre du bas, **Admin en sort sur mobile** (le
  piège du 26/09 : six onglets trop petits) et reste par le bouton
  « Membres » de Mon espace et par le rail dès la tablette.
- **Case « C'est une insulte »** à la création d'un nouveau mot (`70f7b3d`) :
  `contexte = 'insulte'`, que l'export et l'import du journal transportent
  déjà.
- **Fiches jumelles mot/expression** (`0d4b791`) : 3 cas seulement (« aller
  chercher », « au revoir », « frapper à la porte »). `deriver.mts` type
  désormais en expression une (cle, contexte) attestée sous les deux types.
  `scripts/fusionner-jumeaux.mts` (dry-run par défaut) : passage à blanc
  lancé par Claude (3 couples, 1 variante chacun, aucun vote, signalement
  ni événement), puis `--appliquer` lancé par John le 16/10, port ouvert.
  Revérifié : 0 jumeau restant. Journal des contributions inchangé.
  Réserve connue du script : un même membre votant sur les deux fiches
  donnerait un `retrait` au journal qui, au rejeu, pourrait retirer aussi
  le vote gardé ; sans objet ici, à revoir si le script resert.
- `pnpm build` complet passé (993 pages) pendant que le port était ouvert.
- **Thèmes classés par IA** (décision de John) : pilote de 300 mots, deux
  passes, puis **mis de côté** le 17/10. Détail et chiffres dans
  `documentation/themes-pilote/README.md`. Rien en base, rien publié.
- Code servi par dev vérifié (« Aucune insulte » dans les chunks) ; pas de
  capture d'écran faite par Claude. PR `dev` → `main`.

## Remise à zéro des défis pour le lancement public (26/10/2026)

Coordonné avec l'Orchestrateur World ; accord de John (« oui, oui », puis
confirmé directement).
- **Défi n° 1 = mardi 27/10/2026** : `LANCEMENT` passe du 25/09 au 27/10
  (`lib/jeu.ts`, `7af3b22`). Numéros, villages tirés, mot de base, route
  `defi-du-jour` et notification de 10 h suivent seuls. Le 26/10 au soir,
  l'indice plafonné à 0 donne déjà « n° 1 » (autres villages que le 27) :
  accepté, aucun joueur public encore.
- **54 parties effacées** (`parties_jeu`, tous modes), à la demande de John,
  port 5444 ouvert : John 30, Carine Zaug 11, Fernand Zaug 13. Les séries se
  recalculent des parties, donc repartent à 0. Script jetable supprimé.
- La base compte **6 membres** (et non 2 comme l'indiquait l'état).
- `MET_DEFI_DICO_HEBDO` reste inactif ; World vide sa table de rotation
  avant toute activation (il lit `?reveler=` dans cette table).
- Preuve attendue par World le 27/10 au matin : `defi-du-jour` avec
  `numero: 1`.

## Un seul jeton de 30 jours, fin de la boucle de redirections (28/10/2026)

Fait par l'Orchestrateur World, décision de John (« comme Racing », un seul
jeton long, sans détour). **Ne pas remettre le détour de renouvellement.**
- La boucle `ERR_TOO_MANY_REDIRECTS` (« Cette page ne fonctionne pas ») à
  l'ouverture n'avait pas disparu : John l'avait à chaque ouverture (PC et
  téléphone installé), des membres publics s'en plaignaient (capture du
  28/10 sur dev, `/dictionnaire?lettre=C`). C'est celle du 10/10, classée à
  tort « cache de dev ».
- `c0a2424` sur dev, PR #110 dev → main (merge `2ecad3e`), en production à
  20 h 00 :
  - `src/lib/session.ts` : `DUREE_SESSION_S` = 30 jours (au lieu de 30 min) ;
  - `src/middleware.ts` : plus de redirection vers `/api/session/refresh` ;
    sans jeton valide → `/login` (sauf `/jeu`, compte facultatif) ;
    `/api/session/` retiré de `PUBLIC` ;
  - `src/app/api/session/refresh/route.ts` supprimé ;
  - `sessionActuelle()` garde son repli sur `ed_refresh` (pages publiques,
    Server Actions) ; `adminExige()` relit toujours le rôle en base ;
  - commentaires à jour (`membres.ts`, `session-serveur.ts`,
    `scripts/supprimer-membre.mts`).
- Conséquences : chaque membre se reconnecte une fois ; un changement de rôle
  n'atteint le jeton qu'à la reconnexion (sans effet sur la sécurité,
  `adminExige()` relit la base) ; un membre supprimé garde l'affichage de
  ses pages jusqu'à l'expiration du jeton, mais ses actions échouent.
- Vérifié après déploiement (dev et main) : pages publiques 200, pages
  réservées 307 → `/login`, `/api/session/*` 307 → `/login`.
- **Pas encore vérifié** : l'ouverture le lendemain matin avec un vrai compte
  (John teste le 29/10).
- Cause exacte de la boucle jamais établie (dans un onglet neuf, le détour
  marchait).
- Retour arrière : `git revert -m 1 2ecad3e` sur main.

## L'insulte du week-end : un post, pas un défi (28/10/2026)

- Idée d'un défi des insultes « comme pour les villages » écartée par John :
  les insultes n'ont aucun village (source `dj_fabz`), et beaucoup de sens se
  recoupent. À la place, **un post le samedi** sur les réseaux, fait par
  World (N8N), prévenu.
- Inventaire en lecture seule depuis la branche `data`
  (`documentation/insultes-inventaire/`) : 662 fiches ; **241 seulement ont
  un sens donné par la page**, les 421 autres n'ont qu'un mot à mot et ne
  sont pas publiables (il faudrait inventer le sens). 6 ont une seconde
  source. `a-choisir.csv` : les 241, John choisit (colonne `garder`).
- Post : forme, mot à mot, sens, tout repris de la page. **Lien : l'adresse
  du Dico seule** (décision de John). Pas de crédit dans le post (règle de
  World pour les réseaux, 14 et 20/10) : la mention de DJ Fab'z reste sur
  `/sources`, publique. Rien à construire dans le Dico.
- En attente : la sélection de John, puis l'envoi de la liste à World.

## « Vu le » remis en marche (04/11/2026)

- Point d'après lancement avec John : la colonne « Vu le » de `/admin` ne
  bougeait plus qu'à la connexion. Depuis le jeton de 30 jours (PR #110),
  `sessionActuelle()` rend la session sans toucher la base, et
  `preparerSession()`, seul à écrire `vu_le`, ne passe plus au quotidien.
  Impossible donc de savoir si un membre revient.
- Correctif : `marquerVu()` (`session-serveur.ts`), appelé par le layout
  seulement, jamais par `sessionActuelle()` que les actions relisent sans cesse.
  Au plus une écriture par heure et par membre, sans `await` : la page n'attend
  pas la mesure.
- Limite connue : le layout ne passe qu'au chargement complet d'une page. Une
  app restée ouverte en arrière-plan puis reprise ne compte pas tant que le
  téléphone ne l'a pas rechargée.
- Les dates d'avant ce correctif restent celles de la dernière connexion : la
  mesure du retour commence le jour du déploiement.

## Point d'après lancement (04/11/2026)

- Pub « sanglier » du 26/10 au 04/11 : 18,69 €, 309 clics sur le lien (Facebook
  265 à 0,04 €, Instagram 44 à 0,21 €). Objectifs réglés sur les visites de la
  page Facebook et les interactions, pas sur le Dico.
- 17 comptes créés sur le site depuis le 27/10 (toutes origines), membres du
  Dico de 6 à 15, 4 nouveaux membres ont contribué. Journal : 18 événements
  exportés au 03/11.
- Tourne sans panne : notifications de 10 h (6 abonnés), défi sur les réseaux
  (3 publications sur 3), sauvegardes de nuit, et aucun déploiement de dev
  derrière les 3 commits `data:`.
- Reste à voir avec John : nombre de parties (port 5444), réglage de la pub,
  sauvegardes sur le même VPS, mot ajouté « Grand est », boucle de redirections
  à confirmer.
- PR #111 : le correctif de « Vu le » ci-dessus.

## Gérer les contributions : étape 1 (04/11/2026)

- Décisions de John : un texte de membre reste **publié tout de suite** ; John
  voit tout et agit à tout moment ; une contribution de membre **n'entre dans le
  défi que validée par lui**. L'ancien `/admin/arbitrage` (validation avant
  publication, supprimé le 13/09) n'est pas remis.
- Constat : `masquee` existait et était respecté partout, mais rien ne
  l'écrivait. « Marquer traité » ne faisait que vider la file. Une façon de dire
  ajoutée à un mot existant n'apparaissait sur aucun écran.
- `/admin/contributions` : gestes des membres et de l'admin dans une liste,
  20 par page. Masquer, réafficher, retirer un vote, valider pour le défi.
- Table `moderations` à part : `TypeEvenement` n'est pas touché, car dev et main
  partagent la base et le client Prisma de main ne connaîtrait pas ses nouvelles
  valeurs. Le journal exporté ajoute ces gestes, sans dire qui les a faits, et
  `importer-contributions.mts` les rejoue.
- **Tirage du défi sur les seules formes de source** : écart, tranches et
  distracteurs. Sinon masquer ou valider une forme change la tranche d'un
  village, donc la cible de tous les jours de cette tranche, y compris des défis
  déjà publiés. Une forme de source ne se masque donc pas.
- Reconnaître une forme de source : un témoignage avec `source_id`, jamais
  `cree_par` nul (un compte supprimé le met à nul).
- Limites acceptées : une forme validée peut être identique à celle d'un village
  proposé dans la même manche (réponse ambiguë, rare, sous le contrôle de John).
  Intégrer une nouvelle source peut toujours changer le tirage, comme avant.
- Le même soir, décisions de John après son test (Masquer et Réafficher marchent) :
  **pas de votes sur cet écran**, ils alourdissent la liste, donc plus de bouton
  pour en retirer un (`retrait_vote` reste dans l'enum, sans effet) ; et **tout ce
  qui est public ou dans le défi ne montre que les formes de source et les formes
  validées** (accueil, `/village`, `/prenom`, jeu, posts N8N). Seul un membre
  connecté voit tout de suite un texte non validé (`FORME_PUBLIQUE`,
  `src/lib/visibilite-serveur.ts`, règle par défaut : un écran oublié ne montre
  rien de trop).

- **Tests sur dev (04/11, soir)**, faits sur la session admin de John :
  - Liste : aucun vote ; filtres type et membre OK ; « Voir plus » non testé
    (moins de 20 lignes).
  - Validation de « Stetskopf » (forme de « têtu », Mundolsheim) : le badge
    « Validée : publique et dans le défi » apparaît, puis l'annulation le
    remet à « Visible par les membres seulement ».
  - **Deux lignes `moderations` restent sur la base partagée** (dev et main),
    faites par John : `validation_defi` et `annulation_validation_defi` sur
    cette forme, le 04/11 à 23:25. Port 5444 fermé : pas de nettoyage. L'état
    d'origine est retrouvé (non validée, non masquée).
  - Aucune page publique n'affiche « Stetskopf » : « têtu » n'est ni dans la
    vitrine (`MOTS_DE_BASE`) ni sur une fiche village. La visibilité publique
    d'une forme validée de mot n'a donc pas pu être vérifiée.
  - Sans compte : accueil, `/jeu` et `/village/strasbourg-67482` répondent 200.
    La page d'un village sans nom validé (« Pas encore de nom alsacien
    validé ») n'a pas été testée : aucune commune sans forme n'a été trouvée.
  - Membre connecté : « laanger steehl » reste visible dans la recherche
    (« longue tige »).
  - Défi du jour : même n° 9 et mêmes choix sur dev et main.
  - « Grand est » n'a pas été touchée.

- **Correctifs après le test de l'étape 1 (04/11, soir)**, demandés par
  l'orchestrateur après relecture :
  - Carte et chiffres de l'accueil : un village ne met un point, et ne compte,
    que s'il a une forme publique (de source ou validée). Les compteurs passent
    aussi en formes publiques (`MOT_PUBLIC`, `FORME_PUBLIQUE`). La carte des
    membres (`pointsCarteAction`) garde le dictionnaire :
    `chargerPointsCarte({ dictionnaire: true })`.
  - Libellés : bouton « Valider : peut être montrée sans compte », état
    « Validée : peut être montrée sans compte et dans le défi ». Le tirage ne
    change pas : il ne lit que les formes de source, et une validation ne
    déplace aucun défi.
  - Texte « Pas encore de nom alsacien validé pour X. » vérifié sans compte par
    l'orchestrateur sur `/village/metz-57463` et `/village/thionville-57672`.
  - Stetskopf absente des pages publiques : normal. Il n'y a pas de page publique
    de mot, le dictionnaire reste réservé aux membres.

- **Étape 2 : « Ajouté par Prénom Nom » (04/11/2026, soir)**, décisions de
  l'orchestrateur après le plan :
  - Un membre n'écrit un texte (mot, expression, forme alsacienne) qu'après avoir
    confirmé son prénom et son nom. La trace est `membres.nom_confirme_le`, posée
    par `enregistrerNomAction` (`src/app/actions/nom.ts`) et nulle part ailleurs.
    Garde-fou côté serveur dans `creerMotAction`, `creerVarianteAction` et
    `modifierVarianteAction` (retour `nomRequis`). Le vote reste permis sans nom.
  - La feuille de contribution ouvre le champ du nom quand il n'est pas confirmé,
    avec la phrase « Ton nom sera affiché à côté de ce que tu ajoutes. » Le texte
    reste dans la feuille, rien ne renvoie vers Mon espace.
  - Connexion : `auth.ts` ne réécrit plus `nom` à chaque login. Odoo ne fournit le
    nom qu'à la création du compte.
  - Affichage (`lemmes.ts`, `nomAffiche`) : le nom sort seulement si la page le
    demande (`auteurs`, fiches membre, village et prénom), si le membre l'a
    confirmé, si la forme ne vient pas d'une source, et, sans compte, si la forme
    est validée pour le défi. Le défi, le jeu et l'API N8N ne reçoivent aucun nom.
  - Changer de nom garde l'ancien dans `noms_membre`, daté. Maximum 3 changements
    par 24 h. Admin > Membres affiche les anciens noms avec leur date.
  - `supprimer-membre.mts` efface les anciens noms et le nom avec le compte.
  - Le journal public ne contient aucun nom : `journal-contributions.ts` ne lit
    ni `nom` ni `email` (vérifié à la lecture).
  - Migration `20261104130000_nom_membre` : additive (une colonne nullable, une
    table neuve). Aucun nom n'existe encore : tout est à confirmer.
  - **Non fait, décision attendue : « Ajouté par un ancien membre ».** L'importeur
    ne recrée ni `creeParId` ni la table des membres. Sur une base reconstruite,
    les textes de membres n'ont donc pas d'auteur, et aucun nom ne s'affiche. Ce
    n'est pas une fuite, c'est une perte d'attribution.
  - **Précaution** : l'ancien code de `main` réécrit encore `nom` à chaque
    connexion. Tant que `main` n'a pas ce code, un membre qui se connecte sur
    `main` peut voir son nom confirmé remplacé par le nom Odoo.

- **Clôture de l'étape 2 (05/11/2026)**, avec l'accord de John :
  - Le point « Ajouté par un ancien membre » ci-dessus est tranché : un texte
    dont `cree_par` est nul affiche « Ajouté par un ancien membre » (commit
    `24bc49c`). Le texte n'est pas réécrit.
  - John a enregistré « Johnny Zaug » dans Mon espace. Vérifié à l'écran sur dev :
    « Ajouté par : Johnny Zaug » sur Stetskopf, et les anciens noms dans
    Admin > Membres.
  - CGU (`ir.ui.view` 6479) art. 7 et 9, et confidentialité (6480) art. 5, 6 et 7,
    publiées le 05/11 avec l'accord de John, date de mise à jour 5 novembre 2026.
    Deux erreurs anciennes corrigées au passage : la durée du cookie de session
    (30 jours depuis la PR #110, et non 30 minutes), et la mention de Google et
    Apple pour les notifications.
  - Piège rencontré : écrire `arch_db` sur une vue Odoo traduite laisse l'ancienne
    phrase française quand la nouvelle lui ressemble (appariement approché des
    traductions). Vérifier la page servie avec curl ; corriger par
    `update_field_translations` avec `field_name: arch_db` et `fr_FR`.
  - Pas testé à l'écran, relu dans le code seulement : le bloc du nom dans la
    feuille de contribution (le refus serveur est en place), le nom sur une page
    publique (se contrôlera à la première validation réelle), la limite de 3
    changements par jour.
  - Message aux membres (CGU art. 3) : lancé par John le 05/11 depuis Email
    Marketing d'Odoo (mailing 28, liste 5), signé « L'équipe The Elsassisch ».
  - `documentation/insultes-inventaire/a-choisir.csv` rempli par John le 04/11 :
    173 oui, 68 non.

- **Correctif mobile de la page Contributions (07/11/2026)** :
  - Cause : la liste « Type de geste » prenait la largeur de son choix le plus long (« Forme validée : peut être montrée sans compte et dans le défi », 484 px sur un écran de 375), et les boutons à long texte ne revenaient pas à la ligne (`whitespace-nowrap` de `Button`). La page faisait 525 px de large.
  - Correction (`src/app/admin/contributions/page.tsx`) : liste en `w-full min-w-0`, grille en `grid-cols-1` sur mobile, boutons en `h-auto min-h-11 whitespace-normal`.
  - Vérification sur dev, dans une iframe de 375 px : la page tient en 360 px (aucun défilement horizontal), les listes font 319 px, aucun bouton ne déborde.
  - Commit `8321b44`.

- **Étape 2 terminée : bloquer, catégorie insulte, notification du soir, messages (07/11/2026)** :
  - **Bloquer un membre** (`a239a85`) : bouton « Bloquer » dans Admin > Membres, avec confirmation. Colonne `membres.bloque_le`. Le membre bloqué lit le dictionnaire et fait le défi, mais chaque écriture refuse avec le même message (mot, forme, modification, vote, retrait, changement de village, signalement, nom) : garde commune `refusSiBloque()` dans `lib/blocage-serveur.ts`. Rien n'est masqué ni effacé. On ne bloque ni soi-même ni un admin. Choisir son village reste permis : ce n'est pas une contribution.
  - **Retirer la catégorie insulte** (`f8e8f91`) : bouton « Ce n'est pas une insulte » sur /admin/contributions, seulement pour un mot insulte qu'aucune source écrite ne porte. Refus si le même mot existe déjà sans la catégorie (« Masque plutôt ce texte »), pas de fusion. Chaque retrait est tracé dans `changements_categorie` (ancien et nouveau contexte, admin), dans la même transaction. Au journal : `categorie_insulte_retiree`, en fin de fichier. L'importeur recrée le mot sous son contexte final, puis écrit la trace.
  - **Notification du soir à John** (`9748017`, `8afbc28`) : `POST /api/automatisation/notifier-admin`, jeton Bearer, `?simuler=1` pour compter sans envoyer. Compte les textes de membres créés ou corrigés dans les 24 h, sans les votes ni les gestes des admins. Zéro : rien ne part. Sinon un message à chaque abonnement admin. Pas de dédoublonnage : N8N n'appelle qu'une fois par soir.
  - **Écrire à un membre** (`2028ad3`, `0309a45`) : table `messages_membre`. Depuis Admin > Membres (la fiche liste les messages envoyés, « Lu le … » ou « Pas encore lu ») et depuis /admin/contributions. Texte brut, 1 à 2000 caractères, 20 messages par heure et par admin. Le message arrive dans Mon espace, bloc en haut, signé « L'équipe The Elsassisch », et se marque lu à l'ouverture. Notification push si le membre est abonné ; son échec n'empêche rien. Supprimer un membre emporte ses messages reçus.
  - **Décisions** : pas d'e-mail aux membres, le Dico n'a aucun accès d'envoi Odoo (un secret serait à ajouter, à décider par John). Pas de point sur l'onglet Mon espace de la barre du bas : il faudrait un compte de non-lus à chaque page.
  - **Vérifié à l'écran sur dev**, en lecture seule : Admin > Membres (Bloquer, Écrire à ce membre, la fenêtre s'ouvre) ; /admin/contributions charge sans erreur, 360 px pour 375 sans débordement ; « Ce n'est pas une insulte » sur les deux lignes de « Grand est » seulement ; Mon espace charge.
  - **Pas vérifié** : bloquer, envoyer un message, retirer une catégorie, la notification. La base est partagée avec la production, donc aucun test d'écriture. L'importeur du journal n'a pas été rejoué, et la requête de liste n'a pas été exécutée contre une base vide avant le déploiement.
  - **PR #114** (dev → main), mergée par commit de merge `e55eb2e` le 07/11/2026.

- **Écran Contributions simplifié et essai de la notification (07/11/2026)** :
  - **La plainte** : John trouve l'écran trop lourd : des listes qui n'en finissent pas, trop de listes déroulantes, « têtu » affiché six fois de suite (une ligne par geste), et la crainte de voir arriver des milliers de lignes. Ce qu'il veut : arriver sur la page et voir tout de suite les nouveaux textes à valider ou non, avec une liste vide quand c'est fait, pour enchaîner.
  - **Ce qui a changé** (`dde4241`) : la vue par défaut est « À décider ». Elle ne montre que les mots qui ont une forme écrite par un membre, ni validée, ni masquée, ni de source, et seulement ces formes. Une carte par mot, avec ses formes dedans, au lieu d'une ligne par geste. Valider ou masquer sort la forme de la liste, qui finit sur « Rien à décider : tout est traité ». « Tout » remontre l'historique. Les listes déroulantes Type de geste et Membre, et le filtre « depuis ma dernière visite », sont retirés. Dix mots par page. La lecture se fait en deux temps dans `lirePageContributions()` (`lib/moderation-serveur.ts`) : la page de mots, puis leurs gestes.
  - **Mode d'essai de la notification** (`21af926`) : `POST /api/automatisation/notifier-admin?essai=1` n'arrête pas sur compte nul et envoie un message d'essai à chaque abonnement admin. Sans le paramètre, rien ne change.
  - **Essai réel** : exécution N8N 3173 sur dev, par un workflow temporaire à une seule requête, archivé ensuite. Réponse : `compte` 0, `abonnes` 3, `envoyes` 3, `supprimes` 0, `erreurs` vide. Accord de John.
  - **Vérifié sur dev à 375 px** (lecture seule) : « À décider » affiche « Rien à décider : tout est traité » ; « Tout » montre trois cartes, une par mot. Aucun débordement.
  - **PR #115** (dev vers main), mergée par commit de merge `e99812d` le 07/11/2026.
  - **Fausse alerte** : l'exécution N8N 3169 a appelé la route avant son déploiement sur main et a reçu un 404. Le nœud de vérification a donc déclenché le sous-workflow Alerter : une alerte de test est partie. Ce n'était pas une panne.
  - **Coupure signalée par John** vers 15 h 50 (heure de Paris), cause non établie. Sur le VPS, cinq déploiements en vingt minutes, dont deux sur dev pour de la doc seule. Serveur non saturé (CPU ~40 %, load ≤ 4). Recommandation à John : ajouter `!documentation/**` et `!*.md` aux watch paths de dev, pour que la doc ne redéploie pas.
  - **Watch paths de dev** : John a ajouté `!documentation/**` et `!*.md` le 07/11. Vérifié : le push de `0c35f21` (doc seule) n'a lancé aucun déploiement.

- **Référencement : sitemap, robots, CGU en noindex (30/11/2026)** :
  - **Le constat** : sur « dictionnaire alsacien », Google sortait la page des CGU de theelsassisch.com en 7e position, pas l'accueil du Dico. `/sitemap.xml` et `/robots.txt` répondaient 404.
  - **`src/app/sitemap.ts`** : l'accueil en premier, puis `/jeu`, `/sources`, les villages qui ont une forme publique (`slugsVillagesAttestes()`, 819) et les prénoms (`slugsPrenomsAttestes()`, 148). 970 adresses au 30/11, toutes en `https://elsass-dico.theelsassisch.com` (`lib/site.ts`). Rendu à la demande.
  - **`src/app/robots.ts`** : sur la production, tout est permis sauf `/admin` et `/api/automatisation/`, et le fichier pointe vers le sitemap. **Sur dev (tout autre hôte), `Disallow: /`** : même contenu, Google n'a rien à y prendre. L'hôte est lu à la requête. `.txt` et `.xml` étaient déjà exclus du matcher du middleware.
  - **Accueil** : titre « Elsass Dico · Dictionnaire alsacien-français, village par village », canonique `/`, et un paragraphe visible sous l'ouverture : « Elsass Dico est un dictionnaire alsacien-français gratuit : 26 545 mots, et le nom en alsacien de 819 villages d'Alsace et de Moselle » (chiffres comptés en base). `metadataBase` de production posé dans le layout.
  - **CGU** : page Odoo `website.page` 31 (`/cgu`), `website_indexed` passé à faux. Vérifié avec curl : `<meta name="robots" content="noindex"/>`. Le sitemap d'Odoo la listait encore juste après (cache) ; le `noindex` suffit.
  - **PR #116** (dev vers main), mergée par commit de merge `a323dcc` le 30/11/2026. Vérifié en production avec curl : robots.txt pointe vers le sitemap, sitemap 200 avec 970 adresses, nouveau titre servi.
  - **Search Console** (propriété de domaine `theelsassisch.com`, qui couvre le Dico ; il n'existe pas de propriété URL propre au Dico) : sitemap envoyé, lu le jour même, « Opération effectuée », 970 pages trouvées. Inspection de l'accueil : **« Explorée, actuellement non indexée »**, dernière visite le 21/10/2026, trouvée par Google depuis `www.theelsassisch.com/cgu`. Indexation demandée (« Indexation demandée »). À revoir dans une à deux semaines : l'accueil doit passer en « indexée ».
  - **Décision de John (30/11), transmise par la session World** : **pas de pages publiques par mot**. Le dictionnaire reste réservé aux membres : John veut que les gens créent un compte, c'est bénéfique pour The Elsassisch à tous les niveaux. Ne plus le reproposer comme levier de référencement.
  - Le lien de `theelsassisch.com/univers` pointe maintenant vers l'accueil du Dico (avant : `/login`), corrigé par John.
  - En attente du feu vert de John : données structurées (WebSite + Organization sur l'accueil, DefinedTerm sur villages et prénoms ; pas de SearchAction, la recherche exige un compte).

- **Données structurées (30/11/2026, feu vert de John)** :
  - `components/donnees-structurees.tsx` : un bloc `application/ld+json`, `<` échappé. Bloc de données non exécuté : la CSP ne s'y applique pas, pas de nonce.
  - **Accueil** : `WebSite` (Elsass Dico, « Dictionnaire alsacien-français », `fr` et `gsw`) publié par l'`Organization` The Elsassisch (logo `icone-512.png`). **Pas de `SearchAction`** : la recherche exige un compte.
  - **Village** : `Place` (nom français, noms alsaciens en `alternateName`, département en `containedInPlace`). **Prénom** : `DefinedTerm` dans le `DefinedTermSet` Elsass Dico.
  - Posé **sans compte seulement** : un membre connecté charge aussi les textes de membres, Google ne voit que les formes publiques. Vérifié sur dev : accueil, Altenheim (« Àltene ») et Marie (5 formes), chaque nom présent dans le bloc l'est aussi à l'écran.

- **Thèmes : « Parcourir par thème » en ligne sur dev, base remplie (30/11/2026)** :
  - **Migration** : la ligne d'échec `20261130120000_themes` (P3009, premier essai 50ea6e6) était dans `_prisma_migrations`. `migrate resolve --rolled-back 20261130120000_themes`, puis `migrate deploy` depuis le poste, port 5444 ouvert le temps du script et refermé par John. `migrate status` : « Database schema is up to date ».
  - **Import** : `scripts/importer-themes.mts --verifier`, puis l'écriture. 24 646 lignes lues, 0 introuvable (jamais créé). 12 114 lignes `lemme_themes` : 12 109 mots avec au moins un thème, 12 539 sans thème. Contrôle en lecture : les 19 thèmes présents, total identique à l'import. Par thème : Animaux 829, Argent et commerce 820, Armée 301, Caractère et sentiments 747, Corps et santé 1 519, Cuisine et nourriture 1 120, École 293, Famille et gens 359, Ferme et campagne 277, Religion et fêtes 551, Maison et objets 1 213, Métiers et travail 437, Nature et météo 773, Nombres 128, Plantes et jardin 648, Sport et loisirs 504, Temps et calendrier 234, Transport 781, Vêtements 580.
  - **Classement** : lots 1 à 25 dans `data/themes/classement/`, `ia.jsonl` régénéré. Le bilan est passé de 12 112 à 12 109 mots avec un thème : trois relectures ont ôté le thème de « gaz hilarant », « paver » et « pipe (la) ». Relecture par échantillon (six corrections, dcda860), puis relecture de la session pair sur 120 mots (cinq corrections, 3bb1f19). « Violoniste » reste en Sport et loisirs, faute de thème Musique : c'est discutable, décision de la session pair.
  - **Push** : `89d5f52..3bb1f19` sur dev, 20 commits. Le déploiement Coolify `qswrt3piy9s6t9l8wwa0mhns` s'est terminé le 30/11 à 22:46:08. Le 503 de dev venait de la migration en échec. Entre `96d105d` et `3bb1f19`, `src` et `prisma` ne changent pas : seuls les lots et `data/themes` ont changé.
  - **Vérifié à l'écran sur dev**, lecture seule, sans écriture en base : `/themes` (19 cases, nombres en face de chaque thème) ; `/themes/animaux` en A à Z (829 mots, 45 en A) ; le même thème au sens alsacien (65 mots en A) ; le filtre « Par thème » sur « Nombres » (algèbre, arithmétique en A) ; la fiche « abeille » : « Thème : Animaux » et le bouton « Ce n'est pas le bon thème » (non cliqué) ; `/themes` à 375 px dans une iframe : deux colonnes, barre du bas, aucun débordement horizontal.
  - **Pas vérifié** : le bloc « Thèmes signalés » de `/admin/contributions`. Il ne s'affiche que s'il existe un signalement (`return null` sinon). La page affichait « Rien à décider » sans ce bloc. Le signalement lui-même n'a pas été testé : la base est partagée avec la production, donc aucune écriture de test.
  - **Limite connue** : un mot créé par un membre n'a pas de thème. Après une reconstruction, un signalement anonymisé ne bloque pas la re-signalisation du même membre.
  - **PR #118** (dev vers main), mergée par commit de merge `528bd90` le 30/11/2026, sur le oui de John. La migration était déjà appliquée sur la base partagée : le démarrage de main n'a rien eu à migrer. Merge fait par la session de conception : John avait vidé par erreur la session d'exécution juste avant.

## Nouvelles sources et leurs thèmes (01/12/2026)

- **Cinq sources ajoutées sur la branche `data`, rien en base.** Commits `4c00042..b047fe2` : `fa502b9` (elsadico, olca, alsatext, dialecte_alsacien : brut, parseurs, attestations), `3a12c38` (olca : règle d'expression, doublons écrits par le parseur), `657925d` (ledermann, 29 pages), `a87842a` (ledermann : légendes exclues, décalages listés), `b047fe2` (ledermann : garde de l'article alsacien ou allemand). Le chargement attend le port 5444 (voir la fin).
  - **elsadico** (`elsadico.ami-hebdo.com`, fiabilité 2) : 3 699 entrées lues sur 26 lettres (199 pages, chaque lettre contrôlée contre son « N mots »), 18 doublons fusionnés, 3 681 attestations écrites. La nature de la page ne sert qu'au type (prénom, locution, le reste) et n'entre dans aucune colonne ; 366 entrées n'en ont pas.
  - **olca** (`olcalsace.org/fr/lexiques`, fiabilité 1) : 15 lexiques en tableau HTML. 8 375 attestations écrites (mot 8 201, expression 174), 877 doublons fusionnés. Omis : 3 titres de section, 1 entrée sans français, et 6 lignes dont une cellule tient sur deux lignes (`inspensable_2024` p00 L1266, `meteo_2024` p08 L719, `nature` p00 L480, `vin` p19 L717 et L1314, `vin` p20 L469). Les villes des auteurs vont dans `data/raw/olca/villes.jsonl` (12 832 lignes, 7 villes, 1 889 sans ville), hors attestations.
  - **alsatext** (`alsatext.eu`, fiabilité 3, région haut_rhin) : 2 601 mots lus (num 1 à 2601 ; le fichier annonce 2 602). 2 587 attestations écrites : 3 omis (num 1514, 1986, 1995), 12 doublons fusionnés. 2 599 couples avant fusion (« griller / brûler » en donne deux).
  - **dialecte_alsacien** (proverbes, copie Wayback du 07/12/2006, fiabilité 4) : 136 proverbes lus, 135 attestations écrites, 1 omis (P103, texte interrompu dans la source). Aucun auteur nommé ; Strasbourg n'est donné que pour l'auteur, `region` reste vide. Les « Drèckworter » de la même page doublent `dj_fabz` : non repris, jamais comptés comme deuxième source.
  - **ledermann** (`cercle-emile-storck.fr`, fiabilité 3) : 29 pages thématiques sur 30 listées (`le-quotidien.html` n'a pas d'instantané : omis et listé). 2 464 triplets lus, 2 365 attestations écrites (mot 2 345, expression 20), 100 doublons fusionnés. 128 blocs exclus (bandeaux du site, noms de légendes, et 41 légendes de photo d'une ou deux lignes), 1 légende de fin retirée.
- **Ledermann : blocs décalés et garde.** 14 blocs omis en entier : 13 dont le compte de lignes n'est pas multiple de 3 (`data/raw/ledermann/decalages.txt`), et `le-corps-humain-et-ses-maux` L154 (51 lignes, 17 triplets dont 4 à article), omis par la garde. Ce bloc avait un compte multiple de 3 (51 lignes, 17 triplets) : le contrôle du compte ne l'a pas vu. Le bloc a été repéré au classement des thèmes : ses quatre français alsaciens ou allemands sont ressortis dans les lots 1 à 3 (lignes 1969 à 1971 et 2030 de la liste 8db5c91), puis la garde a été écrite. La garde est dans le parseur (`lire_page`, `GARDE_ARTICLE`) : un français qui commence par `d'`, `d’`, `d'r`, `'s`, `’s`, `dr`, `der`, `die` ou `das`, suivi d'un espace, fait déclarer le bloc décalé. L'espace écarte « derrière », « droite », « dresser ». La garde ne sert qu'à omettre, jamais à réparer.
- **Codes de département dans l'alsacien** : un élément qui finit par `67` prend la région `bas_rhin`, par `68` la région `haut_rhin` ; le code est retiré, `graphie_origine` garde la ligne entière. Deux formes concernées : « 's Schwinahaxle 68 » et « Wäddele 67 », sur « le jarret de porc ».
- **Recoupement elsadico et alsatext** : 85 couples identiques (français et alsacien identiques, minuscules et espaces ignorés), et 1 204 mots français communs. C'est un recoupement, pas une addition : chaque source garde son propre compte.
- **Thèmes des nouvelles sources** (`data/themes/nouvelles-sources/`, dev : `e71f3b1`, `ab2de4b`, `265e09d`) :
  - **Schéma** : `a-classer.jsonl` (9 482 lemmes, le numéro est la ligne), `classement/lot-0001.tsv` à `lot-0010.tsv` (`numéro<TAB>thème`, `-` = aucun), `data/themes/ia-nouvelles-sources.jsonl` produit par `scripts/fabriquer-ia-themes.py --dossier nouvelles-sources`, contrôlé par `--verifier`.
  - **Résultat** : 9 482 sur 9 482 classés, 0 non classé, 6 132 avec un thème (64,7 %). Deux thèmes au plus permis (`data/themes/README.md`) ; aucune ligne n'en porte deux.
  - **Règles** : celles de `data/themes/README.md` (français et contexte seulement, `-` dans le doute, deux thèmes au plus). Décision de la session : instruments et musiciens en Sport et loisirs, comme dans la référence (30/11).
  - **Six lemmes passés de mot à expression** (`autour`, `bonjour`, `merci`, `midi`, `naître`, `quelques`) : ils reprennent leur thème de `ia.jsonl`. Seul `midi` en a un (Temps et calendrier) ; `naître` (expression) reste sans thème, comme dans la référence.
  - **Référence et classement corrigés** (`265e09d`, puis commit suivant) : violon, violoncelle et violoneux passent de Vêtements à Sport et loisirs (`data/themes/classement/lot-0024.tsv`, lignes 23462 à 23464 ; `ia.jsonl` change sur ces trois lignes). Chanteurs et chanteuses (10 lignes des nouvelles sources : 1286, 4724 à 4732) et « Tambour » (8532, sans contexte) passent aussi en Sport et loisirs.
- **Ce qui reste** : PDF OLCA `artisans`, `équitation` et `automobile` (à traiter à part) ; `le-quotidien` (Ledermann, sans instantané) ; seconde passe Ledermann (dictionnaire, dico p.2 à 4, animaux exotiques, lieux d'Alsace, spécialités, zahle, veh-watter, holz, noms d'oiseaux, proverbes p.1 à 5) ; les 6 lignes OLCA à cellule sur deux lignes ci-dessus.
- **Chargement, à faire par John** (port 5444 ouvert le temps du script, puis refermé), dans cet ordre :
  1. `pnpm exec tsx scripts/importer-data.mts` : attestations de la branche `data`.
  2. `pnpm exec tsx scripts/deriver.mts`.
  3. `pnpm exec tsx scripts/fusionner-jumeaux.mts` (dry-run par défaut), puis `--appliquer`.
  4. `pnpm exec tsx scripts/exporter-contributions.mts`.
  5. `pnpm exec tsx scripts/importer-themes.mts --verifier`, puis sans `--verifier` pour écrire.
  6. `pnpm exec tsx scripts/importer-contributions.mts`.
  Les comptes de lemmes et de variantes seront mesurés après ce chargement, pas avant.

## Chargement des nouvelles sources (01/12/2026)

Port 5444 ouvert par John le temps des scripts, puis à refermer. Tous les scripts sont sortis en exit 0, dans l'ordre ci-dessous.

- **1. `importer-data.mts --ref origin/data`** : 11 sources retenues, 45 247 attestations lues. 7 absorbées par la clé unique (répétitions internes à une même source, jamais un recoupement). 390 anomalies en base, aucune chargée ce jour (`--anomalies` non fourni). Les fiches `freelang_alsacien` et `runneburger_benfeld` ne sont pas créées : aucune attestation.
- **2. `deriver.mts`** : dérivé 36 018 lemmes, 60 205 variantes, 61 740 témoignages. En base : 36 032, 60 229 et 61 796. L'écart (14, 24, 56) vient des contributions des membres déjà en base, que `deriver.mts` n'efface pas.
- **3. `fusionner-jumeaux.mts`** : dry-run, puis `--appliquer`. 6 couples mot / expression réunis en expression : `bonjour`, `merci`, `autour`, `midi`, `naître`, `quelques`. 6 fiches « mot » supprimées, 12 témoignages déplacés, 12 doublons de source supprimés, 0 retrait au journal, 0 variante déplacée.
- **4. `exporter-contributions.mts`** : 78 événements dans `data/contributions/journal.jsonl`, commit `72e2f49`. Diff : les 12 lignes « pose » de `bonjour` et `merci` sont réécrites sans type « mot », 5 nouveaux événements de membres s'ajoutent. Aucune ligne perdue.
- **5. `importer-themes.mts --verifier`, puis écriture** : 18 245 lignes `lemme_themes`. Un lemme introuvable : « midi » en « mot » (fusionné en « expression » par l'étape 3). Son thème vient de la ligne « expression » de `ia-nouvelles-sources.jsonl`, qui est trouvée.
- **6. `importer-contributions.mts`** : 78 lignes lues, 0 créé (tout existait déjà : rejeu idempotent), 12 formes remises à leur état, 0 geste de thème.

**Comptes après chargement** (mesure en lecture seule, script jetable supprimé) :
- 36 026 lemmes : mot 28 156, expression 6 501, toponyme 1 084, prénom 150, proverbe 135.
- 60 218 variantes, 61 784 témoignages.
- 18 245 lignes de thèmes, 18 240 lemmes avec un thème.
- 11 sources en base.

**Vérifications après chargement** :
- Page `/sources` de production (lecture) : les 5 nouvelles sources apparaissent avec leur nom et leur mention. Elsadico : « 2007 · © 2026 · Tous droits réservés ». OLCA : « Tous les droits de reproduction sont réservés ». alsatext : « CC BY-SA 4.0, attribution : alsatext ». Le Dialecte Alsacien : « non précisée, site personnel ». Ledermann : « non précisée, site associatif ». Aucun tiret long dans la page.
- « la mer » a bien la variante « 's Meer » (mot).
- « bonjour » et « merci » (contexte vide) n'existent plus en « mot » : ils sont en « expression ». **Une fiche « merci » en « mot » existe encore, avec le contexte « (sans) »** : c'est un autre lemme, que la fusion ne touchait pas.
- Aucune variante « die Sprechstunde » ni « der Kardiologe » (le contrôle porte sur la forme entière et sur la sous-chaîne).

**Compteur à ne pas annoncer** : « attestations ayant produit au moins une variante : 45 248 / 45 247 » (`deriver.mts`, ligne 467). Il compte les `attestationId` distincts des témoignages, et la valeur nulle (témoignages des membres) compte pour 1. Les 45 247 attestations sont toutes couvertes.

## Seconde passe Ledermann, menu Thèmes (02/12/2026)

- **Seconde passe Ledermann, branche `data`.** Commits `ce61e8f` (format gras, pages hors triplets, `le-quotidien`) et `3f266b1` (article inversé, paires, lieux d'Alsace). Le référentiel `data/communes/communes.json` reste sur `dev` : il n'est pas sur `data`.
  - **Total Ledermann : 3 027 attestations.** 2 739 au format triplet, 285 paires, 3 lieux. Par type : 2 719 mots, 34 expressions, 271 proverbes, 3 toponymes.
  - **Pages en paires** (`p.2` à `p.5`), lues au style : gras pour le français, romain pour l'alsacien. Un point en tête du français passe côté alsacien. Une coupure dans un mot, avec français absent, fait omettre le paragraphe.
  - **Types des paires** (règle de John, 02/12) : français qui finit par `.`, `!` ou `?` = `proverbe` ; plusieurs mots sans ponctuation finale = `expression` ; un seul mot = `mot`. Compte : 271 proverbes, 10 expressions, 4 mots (285).
  - **Pages omises** : 81 lignes dans `pages-hors-triplets.txt`. Entières (11) : `holz`, `veh-watter-famelie` (prose et définitions avec gras sur les mots), `noms-d-oiseaux` (menu), `specialites-alsaciennes` (définitions), `zahle` (tableau de chiffres), `dictons-proverbes-legendes` (prose), `dictionnaire.html` (mise en forme mixte, pas de triplets fiables), `dictionnaire-toponymique.html` (hors périmètre), `p.2-traductions`, `p.3-val-des-nonnes`, `p.4-temoignages` (prose ou paires hors triplets). Dans `p.2` à `p.5`, 56 paragraphes omis (12, 14, 18, 12). Dans `lieux-d-alsace.html`, 14 lignes.
  - **Article inversé** : `article.txt` porte 60 lignes d'inversion (« fabrique, la » devient « la fabrique »). 59 sont changées dans le JSONL. Une est une fusion : « offense, l' » rejoint « l'offense », déjà présent. 5 sont laissées telles quelles, cas ambigus : « frein (s), le, les », « comptable, le, la », « chasse, la, chasseur, le », « pasteur, le , la », « perception, la , centre des impôts, le ». Les 227 autres lignes du fichier sont des entrées sans article en suffixe, laissées telles quelles.
  - **Lieux d'Alsace** : une ligne française en gras suivie de son alsacien en romain. Rapprochée d'une commune seulement si une seule commune porte ce nom. 3 rapprochés (Colmar, Mulhouse, Strasbourg), type `toponyme`, contexte = département. 25 non rapprochés, listés dans `lieux-non-rapproches.txt`, rien en base.

- **Atlas OLCA (PDF) : abandonnés.** Un essai de mise en colonnes par position, page par page, avec garde stricte. La garde a échoué sur les trois PDF lus (artisans, équitation, automobile) : rien ajouté. Cause : les entrées françaises tiennent sur plusieurs lignes, et l'alsacien et l'allemand sont empilés sans correspondance régulière. À reprendre à part, si John le veut.

- **Thèmes de la seconde passe.** `data/themes/seconde-passe/a-classer.jsonl` : 500 lemmes (mot 231, expression 14, proverbe 255), hors liste figée et hors `nouvelles-sources/`. Classement `lot-0001.tsv` : 320 avec au moins un thème (64,0 %), 180 sans (dans le doute, aucun thème). `ia-seconde-passe.jsonl` fabriqué par `fabriquer-ia-themes.py --dossier seconde-passe` ; `importer-themes.mts` lit tous les `.jsonl` à plat de `data/themes/`, sans changement de code. Six lemmes figés n'existent plus sous leur clé (autour, bonjour, merci, midi, naître, quelques) : connu, fusion des jumeaux du 01/12, rien retiré.

- **Chargement en base** (port 5444 ouvert par John le temps des scripts, puis refermé). Tous les scripts sont sortis en exit 0.
  1. `importer-data.mts --ref origin/data` : 45 916 lignes lues, 45 909 attestations écrites, 11 sources, 7 absorbées par la clé unique. 390 anomalies, aucune chargée. Non créées faute d'attestation : `freelang_alsacien`, `runneburger_benfeld`.
  2. `deriver.mts` : dérivé 36 518 lemmes, 60 965 variantes, 62 546 témoignages ; en base 36 526, 60 979, 62 591. Écart (+8, +14, +45) dû aux contributions des membres, comme le 01/12.
  3. `fusionner-jumeaux.mts` : dry-run puis `--appliquer` : aucune fiche jumelle, rien à fusionner.
  4. `exporter-contributions.mts` : 82 événements, 4 lignes de plus dans le journal, 0 retirée. Commit sur `dev`, poussé une seconde fois.
  5. `importer-themes.mts --verifier`, puis écriture : 18 565 thèmes posés (18 245 + 320). `midi` introuvable en « mot », jamais créé (comme le 01/12).
  6. `importer-contributions.mts` : 82 lignes lues, 0 créé (rejeu idempotent), 14 formes remises à leur état, 0 geste de thème.

- **Comptes en base après chargement** (lecture seule) : 36 526 lemmes (36 026 le 01/12), 60 979 variantes (60 218), 62 591 témoignages (61 784), 18 560 lemmes avec un thème (18 240), 18 565 lignes `lemme_themes`.

- **Incident : `data/themes/a-classer.jsonl` écrasé** (arbre de travail, 02/12). Une copie du lister, sans son patch, a écrit dans la liste figée. Restauré depuis `dev`, diff vide, aucun commit touché. Règle : toute copie d'un script qui écrit un fichier figé vérifie chaque remplacement (assertion) avant de lancer, et sa sortie pointe hors des fichiers figés.

- **Menu Thèmes, décision de John (02/12)** : « Thèmes » dans le rail ordinateur et tablette seulement (`d14065c`). La barre du bas garde ses cinq onglets. Sur `/themes`, l'onglet Dictionnaire de la barre du bas reste en surbrillance. Mise en production : dans la PR dev → main de ce jour, avec le reste.

- **Vérifié à l'écran sur dev (02/12, lecture seule, par la nav)** :
  - `/village/strasbourg-67482` : trois formes Ledermann (Stroßburg, Stroßburi, Steckleburi), chacune « 1 source ». Le slug est `nom-code` ; `/village/strasbourg` seul répond « Cette page n'existe pas ».
  - Recherche « piège » : « Se laisser prendre au piège » (proverbe), fiche « Ìn d' Fàll tàppe », 1 source (Ledermann).
  - Recherche « compte » : « le compte » (Mot, Argent et commerce), alsacien « 's Konto », 1 source (Ledermann). L'article est devant, pas « compte, le ».
  - `/themes` : rail ordinateur, « Thèmes » actif, comptes par thème affichés.

- **Ce qui reste** : `holz` et `veh-watter-famelie` non lisibles en paires (prose et définitions) ; les 25 lieux non rapprochés ; les PDF OLCA ; `le-quotidien` (pas d'instantané).

## Une seule liste en haut du Dictionnaire (02/12/2026)

- **Décision de John (02/12)** : l'en-tête du Dictionnaire était trop chargé. Il reste une seule liste déroulante, qui réunit les catégories (Tout, Mots, Expressions, Insultes, Villages, Prénoms) et les thèmes. Le lien « Parcourir par thème » et les pastilles sont supprimés. Le choix est le filtre lui-même : même valeur d'URL (`filtre=`), même prédicat côté serveur, rien ne change dans `lib/dictionnaire.ts`.
- **Sur ordinateur**, les thèmes se parcourent aussi par le rail (« Thèmes »). **Sur téléphone**, il n'y a plus de lien vers `/themes` depuis le Dictionnaire : voulu. Les routes `/themes` restent.
- Code : `src/components/dictionnaire-az.tsx`, bloc `!filtreFixe`. L'import de `themeDuFiltre` est retiré, celui de `Link` reste (d'autres liens de la page).

## Libellé « Afficher : » devant la liste du Dictionnaire (03/12/2026)

- Retour de John sur la liste unique : on voyait « Tout » sans savoir à quoi ça sert. Un libellé « Afficher : » est posé devant la liste (relié par `htmlFor`), et l'option « tout » se lit « Tout le dictionnaire » dans cette liste seulement ; `LIBELLES_FILTRE_DICO` ne change pas. L'`aria-label` est retiré, le libellé visible le remplace.
- Second retour de John (03/12) : « Afficher : Tout le dictionnaire » ne dit toujours pas qu'on peut choisir une catégorie ou un thème. Le libellé passe au-dessus de la liste, sur sa propre ligne : « Choisis une catégorie ou un thème : » (relié par `htmlFor`). La liste prend toute la largeur, l'option par défaut reste « Tout le dictionnaire ».

## Troisième passe Ledermann : holz, veh-watter-famelie, lieux (05/12/2026)

- **Lecture** (`scripts/extract/ledermann/dictionnaire.py`, branche `data`, commit `3b19500`). `holz.html` et `veh-watter-famelie.html` sortent de `PAGES_HORS` : une `div.ns-normal` = une entrée, gras = alsacien, romain = français, coupé à la première fin de phrase (« ... » n'est pas une fin). Un article français resté dans le gras passe en tête du français. Coupes et écarts relus à la main par l'Orchestrateur, déclarés par référence dans le script (assertion : chaque référence doit être rencontrée), journalisés dans `pages-hors-triplets.txt`. Rien n'est réécrit : on coupe ou on écarte.
- **Écartées à la relecture** : « Zwìsche Fiir un » (alsacien tronqué dans la source) ; « Dunnderts… » et « D'r Rosschìnder blost » (le romain explique un mot, ne traduit pas) ; « Sànkt Màrtin… » en double entre les deux pages ; le dicton sur l'Afrique (le mot « nègres » ne se publie pas sous la marque) ; « Ja do, Schweschter! » (traduction en prose sur la div suivante). « Dummheit und Stolz… » et « Zwìsche Bàuim und Rìnd » sont de l'alsacien, gardés.
- **Lieux non rapprochés** : un toponyme est une commune, donc les 22 lieux gardés (Rhin, Vosges, Sundgau, Kochersberg, Route des Vins…) entrent comme `mot` ou `expression`, sans commune : ils n'apparaissent pas dans le filtre Villages. L'article de tête ne compte pas comme un mot (« le Rhin » = mot). Écartés : L154.10 et L154.38 (illisibles), L164.66 (mauvaise lecture).
- **Attestation** : 121 lignes ajoutées (holz 31, veh 68, lieux 22), 0 modifiée, 0 retirée. Ledermann : 3 148 lignes. Les types suivent la règle du 02/12 : beaucoup de définitions courtes passent en « proverbe » (82 sur 114 lemmes).
- **Thèmes** : `data/themes/troisieme-passe/` (114 lemmes, 66 avec thème), `ia-troisieme-passe.jsonl`.
- **Chargement** (port 5444 ouvert par John, puis refermé), tous rc 0 : `importer-data` 46 037 lues, 46 030 écrites ; `deriver` ; `fusionner-jumeaux` sans jumeau ; `exporter-contributions` +6 ; `importer-themes` 18 641 ; `importer-contributions` 100 lues, 0 créé, 20 formes remises à leur état.
- **Comptes** (avant → après) : lemmes 36 532 → 36 646 (+114), variantes 60 985 → 61 115, témoignages 62 597 → 62 728, lemmes avec thème 18 560 → 18 626, lignes `lemme_themes` 18 641.
- **Pas vérifié à l'écran** : le Chrome piloté n'avait pas de session sur dev ce jour-là.
- **Ce qui reste de Ledermann** : PDF OLCA, `noms-d-oiseaux`, `specialites-alsaciennes`, `zahle`, `dictons-proverbes-legendes`, `le-quotidien`. À reprendre seulement si John le demande.

## Search Console et page `/villages` (05/12/2026)

- **Search Console, 05/12** (propriété de domaine `theelsassisch.com`) : sitemap du Dico lu le 04/12, « Opération effectuée », 972 pages. Accueil revisité le 30/11 à 21:53 (après la demande d'indexation), toujours **« Explorée, actuellement non indexée »**, page d'origine `www.theelsassisch.com/cgu`. Fiche `/village/strasbourg-67482` : « Google ne reconnaît pas cette URL » (dans le sitemap, jamais explorée). Cause probable : aucun lien interne vers les fiches, Google ne les connaît que par le sitemap.
- **Données structurées** : déjà en production depuis le 30/11 (WebSite + Organization sur l'accueil, `Place` sur les villages, `DefinedTerm` sur les prénoms). La ligne « en attente du feu vert » du 30/11 est périmée.
- **Décision de John (05/12)** : liens vers les villages. Les liens depuis le blog de theelsassisch.com sont laissés de côté (plus long, côté Odoo).
  - **`/villages`**, publique : les 819 villages indexables (même ensemble que le sitemap, critère unique `COMMUNES_ATTESTEES` dans `lib/villages.ts`), par département (67, 68, 57), ordre alphabétique, **nom français seul** (montrer une forme alsacienne serait en choisir une). Middleware : `PUBLIC_EXACTE = ["/", "/villages"]`, égalité stricte (`/villages-x` reste en 307). Sitemap : `/villages` après `/sources` (973 adresses).
  - **Accueil** : sous « Ton village, ton prénom en alsacien », les 12 villages indexables les plus peuplés (`villagesLesPlusPeuples`), puis « Voir les 819 villages ». Premier essai au nombre de formes publiques écarté : après Mulhouse, Strasbourg et Colmar, les égalités sortaient de petits villages par ordre alphabétique.
  - Commits `300bc26`, `1ea05e8`. Pas de build local (port 5444 fermé) : le build Coolify de dev a servi de test, réussi. Vérifié sur dev : curl sans cookie (`/villages` 200, 819 liens ; accueil 12 liens + « Voir les 819 villages ») et à l'écran, ordinateur et iframe 375 px (deux colonnes, pas de débordement).
  - Connu, laissé tel quel : connecté, `/villages` et les fiches de village montrent « Me connecter » en haut.
- **En production** : PR #123, merge `a1c706b` (05/12). Curl sans cookie en production : `/villages` 200 et 819 liens, accueil 12 liens, sitemap 973, `/villages-x` 307. Search Console : indexation de `/villages` demandée le 05/12 (« Indexation demandée »).
- **À revoir vers le 14/12** : l'accueil, `/villages` et une fiche de village dans Search Console.

## Article de tête renvoyé à la fin d'une phrase (06/12/2026)

- **Vu par John** : en cherchant « aveugle », les trois fiches du proverbe de la poule aveugle (OLCA 01/12, Ledermann 05/12, `dialecte_alsacien`) s'affichaient `blìndi Hüehn findt àls au e Kernel (E)`, `blìndi Hüahn fìndet àui a Kernle (A)`, `blendi huehn fendt als auj e kern (E)`.
- **Cause** : `formeDictionnaire()` (`lib/dictionnaire.ts`, décision du 27/09, « Lohn (d'r) ») renvoie l'article à la fin sur **toute** forme, phrases comprises. Les données sont intactes (verbatim), seul l'affichage était faux. Le défaut existait depuis le 27/09, mais les proverbes et expressions des nouvelles sources l'ont multiplié. Mesure dans les JSONL (formes de 3 mots et plus qui commencent par un article) : Ledermann 77 proverbes sur 357 et 24 expressions, OLCA 27 expressions, `dialecte_alsacien` 32 proverbes sur 135, `culture_alsace` 1 078 expressions.
- **Correction** : l'article ne passe à la fin que s'il est suivi d'un seul mot (`d'r Lohn` → `Lohn (d'r)`, `s'Hüs` → `Hüs (s')`) ; une phrase reste telle que la source l'a écrite.
- **Pas touché** : « aussi aussi grain » est bien écrit ainsi dans la page OLCA (`lexique_nature/p02.htm`, ligne 988), donc gardé (règle 3). Les trois fiches du même proverbe restent trois fiches : trois traductions françaises différentes, rien n'est fusionné sans John.
- **En production** : PR #124, merge `8ed791a` (06/12). Vérifié sur dev puis en production, recherche « aveugle » : `E blìndi Hüehn findt àls au e Kernel`, `A blìndi Hüahn fìndet àui a Kernle`, `Blendahund (d'r)` inchangé. Effet voulu : `'s blìnda Versüecha` (deux mots après l'article) garde l'article devant.
- **Audit des ajouts depuis le 01/12** (lecture seule des JSONL de `data`, rien en base) : 99 groupes de fiches au même français à « ? », « ! », majuscule ou tiret près (96 touchent une source ajoutée) ; 26 fiches coupées par l'apostrophe ’ / ' ; 23 proverbes en deux types (proverbe et expression) ; 400 entrées Elsadico en notation « ~ » (« Machine ( ~ à laver) ») ; Ledermann : coupes décalées (« pourrie gâche toutes les autres. » / « A füle Äpfel steckt àlli àndre à, une pomme »), prose prise pour une traduction, 18 virgules en fin de forme, 117 « … », 5 « proverbes » qui sont des paragraphes ; Elsadico : « nooch em Esse nämme » sous « À prendre avant le repas ». Rien corrigé : en attente de John (fusions, notation « ~ ») et d'une reprise des coupes Ledermann.
