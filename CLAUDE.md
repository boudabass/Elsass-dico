# Elsass Dico

Dictionnaire français/alsacien de la marque The Elsassisch, publié sur
elsass-dico.theelsassisch.com (`main`) et elsass-dico-dev.theelsassisch.com
(`dev`). La crédibilité linguistique est critique : du faux alsacien publié
sous cette marque serait un vrai problème.

**Où lire le reste** : Odoo 882 (cap produit), 883 (jalons, points ouverts),
884 (checklists) font foi. `PRODUCT.md` résume pour le design.
`documentation/23-JOURNAL.md` garde le détail daté de chaque décision et de
chaque incident jusqu'au 06/10/2026 : **y chercher avant de redécider une chose
déjà tranchée.** Index : `documentation/README.md`.

## Règles non négociables sur les données

1. **Aucune traduction générée par un LLM. Jamais**, même pour un exemple ou un
   test. Une entrée inventée est pire que pas d'entrée.
2. **Chaque forme dit ce qui la fonde** : nombre de sources écrites ET nombre
   de villages, deux chiffres, **jamais additionnés** (bug de la PR #41). Peu
   attesté est publiable ; le faire passer pour bien attesté ne l'est pas.
   Badge : 1 source = gris, 2 = jaune, 3+ = vert.
3. Les formes sont enregistrées **verbatim** (jamais recadrées vers l'ORTHAL).
4. **Modération** (John, 04/11) : un texte de membre est visible tout de suite
   par les membres connectés ; John voit tout dans `/admin/contributions` et
   peut agir à tout moment. **Rien de membre ne se montre sans compte ni dans
   le défi sans sa validation.** Toujours demander avant de supprimer des données
   existantes.

## Doctrine (refonte du 11/09/2026, « carte des parlers »)

- **Pas de forme canonique.** Toutes les variantes coexistent, portées par leurs
  sources et par les **villages** qui les revendiquent. La carte est centrale.
- **Un vote = un village** (`Temoignage{membreId, communeId}`). Jamais de vote
  contre. Le village se **choisit dans une liste**, ne se détecte jamais ; le
  mot « géolocalisation » n'apparaît pas dans l'UI.
- **Un toponyme EST une commune** (`Lemme.communeId`).
- **L'unification émerge, ne s'impose pas** : se préparer techniquement
  (journal des contributions), ne rien trancher à la place des locuteurs.
- Apprenant et locuteur sont **un seul profil**, mêmes droits.
- **Deux sens de lecture** : inverseur en haut des écrans connectés, **bleu =
  français, rouge = alsacien** (tokens `--sens-*`, cookie `ed_sens`). Le rouge
  de marque (home, jeu, login, partage) ne passe pas par `--sens-*`.
- **Accès** : compte obligatoire, créé sur theelsassisch.com (Odoo, SSO de tout
  l'univers), jamais depuis le dico. Retour après inscription vers
  `/application`, jamais vers un projet. Rôles : membre, admin.
- **Public sans compte** : `/` (présentation), `/villages` (liste, 05/12), `/village/[slug]`,
  `/prenom/[slug]`, `/sources`, et `/jeu` (défi du jour, sans rien enregistrer).
  Le dictionnaire reste réservé aux membres.
- **Aucun service extérieur à l'exécution.** Une bibliothèque dans le bundle et
  des données versionnées sont à nous ; un serveur interrogé ne l'est pas.
  Carte = Leaflet sans `tileLayer`, fond `public/carte/contours.topojson`.
  **Seule exception** (John, 09/10) : les notifications du défi passent par
  Google/Apple, envoyées par le serveur (Odoo 930).
- **Licences respectées** : la mention de paternité peut changer de place,
  jamais disparaître (Licence Ouverte IGN/INSEE sur `/sources`).
  `culture_alsace` = site d'André Nisslé (pas Raymond Matzen).
- `aireLinguistique` reste nulle pour la Moselle : personne n'a établi la liste.
- La source de vérité est **le dépôt** : la base se reconstruit des JSONL
  (`deriver.mts`) puis du journal (`importer-contributions.mts`).

## Public et voix

- **Le public a plutôt 60 ans que 40** : dire concrètement ce qu'on voit et ce
  qu'on doit faire, avec des chiffres. Pas de préambule, pas de tournure
  littéraire, pas de vocabulaire interne (forme, attester, témoin, « ce qui
  fonde »).
- **Tutoiement** partout dans l'app. **Jamais de tiret long « — »** dans le
  texte affiché.
- `/recherche` = la barre seule (décision de John, ne pas reproposer d'exemples).

## Stack

Next 15.5 (App Router, Server Actions), React 19.3, Prisma 7 sur Postgres 18,
sessions `jose` (`ed_session` **30 j** avec rôle, seul jeton lu par le
middleware, **sans détour de renouvellement** depuis le 28/10, PR #110 : ne
pas le remettre ; `ed_refresh` 30 j sans rôle, repli de `sessionActuelle()`,
révocable par son `jti` = ligne de `sessions_refresh` supprimée à la
déconnexion, claim `typ`), Tailwind + shadcn/Radix/cmdk, Leaflet, `next/og`. Coolify sur un
VPS partagé ; `dev` et `main` **partagent la même base**.
`prisma migrate deploy` tourne au démarrage du conteneur
(`docker-entrypoint.sh`, CLI isolée dans `/opt/prisma-cli`).

## Pièges connus (tous déjà rencontrés)

- **pnpm, jamais npm.** `prisma@latest` = release candidate (tag `prev` = stable).
- `pnpm build` local finit toujours par l'**EPERM symlink Windows** (standalone) :
  normal si « Generating static pages (N/N) » est passé.
- `DATABASE_URL` est une **Build Variable** Coolify (`generateStaticParams`
  lit la base au build). Le secret BuildKit ne marche pas sur ce Coolify.
  `experimental.cpus = 1` évite l'OOM du build.
- **Une Server Action en vol ne survit ni à `router.replace` ni à
  `history.replaceState`** : réécrire l'URL après le chargement, jamais pendant.
  La garde attend les données, pas un état posé dans le même passage
  d'effets (encore nul à ce moment : 9 s de carte, 10/10).
- **Une Server Action de lecture se garde elle-même** (`estConnecte()`) : Next
  expose toutes les actions importées par une page, y compris une page publique.
- **Un fichier `'use server'` n'exporte que des actions publiques** : les
  utilitaires vont dans `src/lib/*-serveur.ts`.
- Redirection dans une route API : **chemin relatif**, jamais
  `new URL(x, request.url)` (derrière le proxy = `0.0.0.0:3000`).
- Leaflet fuit ses z-index (jusqu'à 1000) : `isolate` sur son conteneur.
- `unaccent` **jamais dans une clé d'identité** (fusionne `sur`/`sûr`) ; permis
  pour la recherche et l'ordre d'affichage. Fonctions SQL appelées dans un index :
  préfixer `public.`. Une colonne générée ne se recalcule pas quand sa fonction
  change. Écrire `[)]`, pas `\)`, dans une regex SQL.
- `toLocaleString("fr-FR")` met U+202F, que la police ne dessine pas.
- `space-y-*` compte aussi un label `sr-only`.
- cmdk ignore un `id` externe : libellé par la prop `label` de `<Command>`.
- Le rapport imprimé d'un parseur plafonne (80) : relire par lettre.
- **Branche `data` sous Windows** : un nom de fichier avec « ? » rend
  checkout, reset et index impossibles. Committer par plumbing (`mktree`,
  `commit-tree`, `update-ref`), jamais en désactivant `core.protectNTFS`.
- **Mot de passe Postgres** : le changer en base (`ALTER ROLE`), puis le
  recopier dans la ressource Postgres de Coolify (sinon les sauvegardes
  cassent) et dans `DATABASE_URL` runtime + build de dev et main. Le
  terminal web Coolify ne permet pas de coller.
- **Port 5444 fermé** depuis le 09/10 (Coolify, ressource Postgres, case
  « publicly available »). Les scripts locaux qui touchent la base
  (`deriver.mts`, `importer-*.mts`, `exporter-contributions.mts`, mesures en
  lecture) exigent que John le rouvre le temps du script, puis le referme.
- **Migration générée par une commande qui charge dotenv** (30/11) : la sortie
  « ◇ injected env … » finit dans `migration.sql`, Postgres refuse le fichier,
  le conteneur de dev boucle en 503, et la ligne d'échec dans
  `_prisma_migrations` bloque ensuite tout `migrate deploy` (P3009), main
  compris (même base). Relire le fichier avant commit ; réparer par
  `prisma migrate resolve --rolled-back <nom>` (port 5444).
- **Référencement** (30/11) : `robots.ts` ferme tout sur un hôte autre que la
  production (dev), `sitemap.ts` liste l'accueil puis les fiches publiques,
  adresses de production (`lib/site.ts`). Ne pas indexer dev.
- Le middleware renvoie 307 sur **toute** route sans session, même inexistante :
  un 307 ne prouve pas qu'une page est déployée.
- Un fichier de `public/` lu sans cookie (`sw.js`, `webmanifest`, `topojson`)
  doit être **exclu du matcher** du middleware, sinon il part vers `/login`.
- CSP : `'strict-dynamic'` annule `'self'` dans `script-src`. Un worker a
  besoin de son `worker-src 'self'` explicite.
- Notifications : dev et main partagent la base, donc les abonnés et la même
  paire VAPID ; N8N n'appelle que `main`. Sur Android, l'autorisation
  donnée au **navigateur ne vaut pas pour l'app installée** : les demander
  dans l'app. Un abonnement par appareil et par contexte (dédup par
  abonnement, pas par membre).
- Odoo, vue traduite : écrire `arch_db` sur une vue traduite laisse l'ancienne
  phrase française quand la nouvelle lui ressemble (appariement approché des
  traductions). Vérifier la page servie avec curl ; corriger par
  `update_field_translations` avec `field_name: arch_db` et `fr_FR`.

## Vérification (méthode qui a fait ses preuves)

- **Mesurer avant d'écrire**, en base, script jetable en lecture seule, supprimé
  après. Jamais d'écriture de test laissée en base ; nettoyer le journal aussi.
- `pnpm run typecheck` puis `pnpm build` après chaque groupe de changements.
- Déploiement : attendre que `updated_at` Coolify avance **et** que le code
  servi contienne le changement, avant toute capture.
- **Vérifier à l'écran en passant par la nav**, pas seulement par l'URL.
- Chrome piloté n'atteint pas `pnpm dev` en local (ses requêtes n'arrivent
  pas au serveur) : tester sur dev.
- Chrome piloté : l'onglet est caché (`visibilityState: hidden`) → faire une
  capture avant de conclure qu'un écran ne charge pas ; les animations de sortie
  Radix ne finissent pas (lire `data-state`, pas la présence) ; `resize_window`
  est inerte (tester le mobile dans une iframe de 375 px) ; la touche « Return »
  n'arrive pas comme `Enter` à cmdk ; attendre le contenu réel, pas le squelette.
- Un « caprice » qui revient se reproduit en `curl -I` avant d'être classé
  incident navigateur.
- Restauration de sauvegarde : **toujours dans une base vide, jamais vers la
  production** (port 5444).

## Conventions

- Travail sur `dev`, PR `dev` → `main` **par commit de merge** (pas de squash).
- Clôture de session : l'export des contributions est automatique (workflow
  N8N `OP_EXPORT_CONTRIBUTIONS_DICO`, chaque nuit à 4 h, commit sur `dev`
  seulement si le journal a changé) ; faire `git pull` avant de travailler, mettre à jour `documentation/23-JOURNAL.md`, Odoo 883
  si un jalon bouge. **Ce fichier-ci ne reçoit que ce qui change une règle, un
  piège ou l'état ci-dessous** : le récit va dans le journal.
- Premier admin : `scripts/promouvoir-admin.mts` ; suppression d'un membre :
  `scripts/supprimer-membre.mts` (anonymise, puis supprimer le compte Odoo).
- Coolify via MCP : lecture seule.

## État au 05/12/2026

- Toutes les étapes de la refonte sont faites (dérivation, session, fiches
  publiques, admin, carte, contribution, jeu, deux sens).
- **Thèmes** (« Parcourir par thème », `/themes`) : **En production** : PR #118,
  merge `528bd90`, 30/11. Accès : « Thèmes » dans le rail ordinateur et tablette
  (décision de John, 02/12), et, en haut du Dictionnaire, une seule liste
  déroulante qui réunit les catégories et les thèmes (décision de John, 02/12 ;
  le lien « Parcourir par thème » et les pastilles ont disparu). La barre du bas,
  sur téléphone, reste à cinq onglets, sans Thèmes. Le bloc « Thèmes signalés » de
  l'admin ne s'affiche qu'avec un signalement : pas encore vu à l'écran. Journal
  du 30/11 et du 02/12.
- **Lancement public fait** : annonce et pub depuis le 26/10, défi sur les
  réseaux depuis le 28/10 (`MET_DEFI_DICO_HEBDO`, dimanche et mercredi à
  17 h). Au 04/11 : 15 membres, 6 abonnés aux notifications.
- **« Vu le » de `/admin`** (PR #111, 04/11) : mis à jour par le layout à
  l'ouverture d'une page, au plus une fois par heure (`marquerVu()`). Les
  dates d'avant ce jour sont celles de la dernière connexion.
- **Sauvegardes** : chaque nuit, mais sur le même VPS (pas de S3). Signalé à
  John le 04/11, rien de décidé.
- **Défis remis à zéro pour le lancement public** (26/10) : **défi n° 1 =
  27/10/2026** (`LANCEMENT`, `lib/jeu.ts`), toutes les parties effacées
  (séries à 0). Ne plus changer `LANCEMENT` : les numéros publiés en
  dépendent.
- **En production** : PR #108 (17/10), filtre du dictionnaire A-Z (Tout,
  Mots, Expressions, Insultes, Villages, Prénoms, deux sens ; depuis le 02/12, ces
  catégories et les thèmes sont dans une seule liste déroulante, plus des
  pastilles ; **insulte = `contexte = 'insulte'`, pas un type**, prédicat
  `correspondAuFiltre()` et son miroir SQL `conditionFiltre()` à garder
  identiques), barre du haut
  retirée sur mobile (Mon espace dans la barre du bas, Admin hors de la
  barre mobile : 5 onglets au plus), case « C'est une insulte » à la
  contribution, fiches jumelles mot/expression réunies en expression.
  PR #107 (11/10), points mineurs du second audit :
  jeton de 30 j révocable (`sessions_refresh`, chacun s'est reconnecté une
  fois), réponses du défi fermées au chemin invité pour un membre connecté,
  30 parties libres par heure, recherches limitées à 100 caractères.
  PR #106 (11/10), second audit de sécurité : seules les
  adresses des services de push sont acceptées, 5 abonnements et 5 essais par
  heure par membre, 30 formes ou mots et 100 votes par heure, **5 formes au
  plus par membre sur un même mot**. PR #105 (11/10), la dérivation garde le slug d'un
  prénom déjà en base. PR #104, « pain » remplace « maison » dans
  les mots de base (accueil et fin de jeu). PR #103 (10/10), revue avant lancement : le défi
  reprend après la fiche d'un village (sessionStorage, flèche « Revenir au
  défi » via `?depuis=jeu`), connexion centrée sur ordinateur, licence
  Martin & Lienhart lisible sur `/sources`, carte d'un mot cadrée
  (ResizeObserver). PR #102 : la carte d'un mot s'ouvre en
  0,5 s depuis la fiche (9,1 s avant). Avant elle, PR #101 : le tiroir
  d'accueil propose installer puis **village** dans le navigateur, les
  notifications dans l'app installée seulement, puis « Faire le défi du
  jour » ; PR #99 et #98 (notifications du défi, installation, icônes du menu).
  Vérifiée (`/sw.js` 200, `notifier-defi` 401 sans jeton).
- **Sécurité : audit du 02/10 entièrement soldé.** Quatre failles (PR #95),
  secrets changés (`SESSION_SECRET` le 08/10 ; mot de passe Postgres,
  `AUTOMATISATION_API_TOKEN` + N8N, jeton Coolify le 09/10), port 5444 fermé,
  CSP avec nonce. Second audit le 11/10 (PR #106 et #107), dépendances de build à mettre à jour après le lancement. Toutes les pages sont rendues à la demande : une page
  rendue statique perdrait son JavaScript.
- **Export des contributions automatique** : workflow N8N
  `OP_EXPORT_CONTRIBUTIONS_DICO` actif (4 h), watch paths Coolify de dev
  `**`, `!data/contributions/**`, `!documentation/**`, `!*.md` (les deux derniers
  ajoutés par John le 07/11 : un push de doc seule ne redéploie plus dev, vérifié
  avec 0c35f21). Constaté le 04/11 : 3 commits `data:`
  depuis le 29/10, aucun déploiement de dev derrière.
- Base au 05/12, après la troisième passe Ledermann (holz, veh-watter-famelie,
  lieux non rapprochés) : 36 646 lemmes, 61 115 variantes, 62 728 témoignages,
  18 626 lemmes avec un thème (18 641 lignes `lemme_themes`), 11 sources. Détail
  dans le journal du 05/12.
- **Boucle `ERR_TOO_MANY_REDIRECTS` à l'ouverture** (vue depuis le 10/10) :
  réglée par un seul jeton de 30 j (PR #110, merge `2ecad3e`), confirmé par
  John le 04/11. Cause exacte jamais établie.
- **Page Contributions** (`/admin/contributions`, 04/11) : textes nouveaux,
  corrections et gestes de John, sans les votes. Masquer et réafficher,
  valider et annuler, chaque geste dans `moderations`, rejoué par le journal.
  Vue par défaut « À décider » (07/11, PR #115) : une carte par mot, seules les formes à décider, sans filtres.
  **Qui voit quoi** : tout passe par `lib/visibilite-serveur.ts`. Dictionnaire
  (connectés) = non masquée. Sans compte = non masquée et (de source ou
  validée). **Tirage du défi = sources seulement** (`formeSourceSql`) : une
  validation ne déplace aucun défi publié. Une forme de source se reconnaît à
  son témoignage `source_id`, jamais à `cree_par` nul.
- **Étape 2 « Ajouté par Prénom Nom »** : nom de l'auteur affiché sur son texte
  (PR #113, 05/11), jamais sur un vote ; prénom + nom exigés pour écrire ; modifiable
  dans Mon espace, plus écrasé par Odoo ; sur un ancien texte, le nom n'apparaît
  qu'après confirmation par son auteur ; CGU et confidentialité à jour le
  05/11. Faits le 07/11 (PR #114) : blocage (`membres.bloque_le`), retrait
  de la catégorie insulte (table `changements_categorie`, journalisée), messages de
  l'équipe (table `messages_membre`), notification du soir (route `notifier-admin`).
- Le compte Odoo `theelsassisch+test@gmail.com` est **gardé** (ne plus
  proposer de le supprimer). Partage par lien sur téléphone : confirmé le 09/10.
- **Notifications du défi du jour** (Odoo 930) : abonnement par le tiroir
  après la connexion (installer, puis activer), l'encart de fin de défi ou
  « Mon espace » ; envoi à 10 h par N8N (`DEFI_DICO_NOTIF_10H`, **publié
  le 10/10**, main seulement), route `notifier-defi`. Testé sur l'Android de
  John. **D4 tenu le 12/10** : reçue les 10, 11 et 12/10, une seule fois
  chaque matin (4 abonnements au 12/10).
- **`/application`** (site Odoo) : terminé le 09/10 (carte Elsass Dico vers
  `/login`, boutons d'Elsass Chat, « Vos idées », Cours et Forum).
- **Insulte du week-end** (28/10) : un post du samedi fait par World, **pas
  un défi** (écarté par John). Rien à faire dans le Dico ; John a choisi le 04/11 (173 oui, 68 non) dans
  `documentation/insultes-inventaire/a-choisir.csv` (241 publiables sur 662,
  les autres n'ont qu'un mot à mot).
- **Nouvelles sources (01/12/2026)** : chargées le 01/12 (5 sources, thèmes
  classés sur dev). Ordre et chiffres dans le journal du 01/12.
- **Référencement (05/12)** : page publique `/villages` (819 liens) et 12 villages
  les plus peuplés en lien sur l'accueil, en production (PR #123, merge `a1c706b`).
  Données structurées en production depuis le 30/11. Indexation de `/villages`
  demandée le 05/12.
- **Prochaine session (au 05/12)** : 1) Search Console vers le 14/12 :
  accueil, `/villages`, une fiche de village. 2) Ledermann est fini sauf les PDF OLCA et les pages
  de prose (à reprendre à part si John le veut). **John décide seul
  des droits : n'en jamais parler.** Les Drèckworter doublent `dj_fabz` : ne pas
  les compter comme 2e source.
- **Ouvert, plus long terme** : faire venir des locuteurs, mesure de
  convergence, aire du 57, attribution de la police Azimut (John), seuil
  « proche » de la contribution (≤ 2 lettres et ≤ 25 %).
