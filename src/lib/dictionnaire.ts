import type { MonVote } from "@/lib/contribution"
import type { Sens } from "@/lib/sens"
import { estUnSlugDeTheme } from "@/lib/themes"

// Longueur maximale d'un terme libre envoyé à une recherche (audit du 11/10/2026).
// Au-delà, la requête ne part pas en base : une chaîne de plusieurs milliers de
// caractères ne sert à aucune recherche de mot.
export const RECHERCHE_MAX = 100
// Vocabulaire du dictionnaire — types d'affichage et normalisations de formes.
//
// Purgé le 12/09/2026 de tout ce qui servait l'arbitrage (`traductionsRecoupees`,
// `analyserDivergence`, `traductionsArbitrees`, `formesRetenuesNonPubliees`,
// `grouperParForme`, `formeDuHautRhin`, `SOURCES_MINIMUM`, l'enum `Region`, les
// statuts d'entrée). La refonte du 11/09 n'arbitre plus : toutes les variantes
// coexistent, portées par leurs témoins. Ce qui reste ici est ce que le doc 20
// garde explicitement — et `cleDeForme()` / `scinderSynonymes()` sont utilisées
// par la dérivation, donc mesurées sur les 27 179 attestations réelles.

export const TYPES_TERME = ['mot', 'expression', 'proverbe', 'toponyme', 'prenom'] as const
export type TypeTerme = typeof TYPES_TERME[number]

export const LIBELLES_TYPE_TERME: Record<TypeTerme, string> = {
    mot: 'Mot',
    expression: 'Expression',
    proverbe: 'Proverbe',
    toponyme: 'Toponyme',
    prenom: 'Prénom',
}

export function estTypeTermeValide(valeur: string): valeur is TypeTerme {
    return (TYPES_TERME as readonly string[]).includes(valeur)
}

// --- Filtre par catégorie (16/10/2026, décision de John) ---------------------
//
// Une rangée de boutons au-dessus de l'alphabet, dans les deux sens. Les valeurs
// sont celles de l'URL (`filtre=`). `insulte` n'est pas un type : ce sont les
// attestations dj_fabz, dont le lemme porte `contexte = 'insulte'`, qu'il soit
// mot ou expression. Mots et Expressions gardent leurs insultes.
//
// Le prédicat JS ci-dessous et sa condition SQL (`conditionFiltre()`, dans
// src/lib/filtre-dico-serveur.ts) doivent dire EXACTEMENT la même chose.

export const FILTRES_DICO = ['tout', 'mot', 'expression', 'insulte', 'toponyme', 'prenom'] as const
export type FiltreTypeDico = typeof FILTRES_DICO[number]

// --- Filtre par thème (30/11/2026) ----------------------------------------
//
// Un thème remplace le type dans la même valeur d'URL : `filtre=theme:animaux`.
// Un seul filtre à la fois, comme pour les types. Un slug inconnu retombe sur « tout ».
// Le prédicat `correspondAuFiltre()` et `conditionFiltre()` (filtre-dico-serveur.ts)
// testent la même chose : `lemme.themes` (les slugs) d'un côté, `lemme_themes` de l'autre.
export const PREFIXE_THEME = 'theme:'
export type FiltreDico = FiltreTypeDico | `${typeof PREFIXE_THEME}${string}`

/** Le slug du thème si le filtre en est un, sinon null. */
export function themeDuFiltre(filtre: FiltreDico): string | null {
    return filtre.startsWith(PREFIXE_THEME) ? filtre.slice(PREFIXE_THEME.length) : null
}

export const LIBELLES_FILTRE_DICO: Record<FiltreTypeDico, string> = {
    tout: 'Tout',
    mot: 'Mots',
    expression: 'Expressions',
    insulte: 'Insultes',
    toponyme: 'Villages',
    prenom: 'Prénoms',
}

/** Une valeur d'URL inconnue ou absente retombe sur « tout » : un lien trafiqué
 *  ne doit ni casser l'écran ni filtrer sur une valeur qui n'existe pas. */
export function lireFiltre(valeur: string | null | undefined): FiltreDico {
    if ((FILTRES_DICO as readonly string[]).includes(valeur ?? '')) return valeur as FiltreTypeDico
    const slug = valeur?.startsWith(PREFIXE_THEME) ? valeur.slice(PREFIXE_THEME.length) : null
    return slug !== null && estUnSlugDeTheme(slug) ? (valeur as FiltreDico) : 'tout'
}

/** `themes` : les slugs des thèmes du mot. Absent, il vaut « aucun thème ». */
export function correspondAuFiltre(
    lemme: { type: TypeTerme; contexte: string; themes?: readonly string[] },
    filtre: FiltreDico,
): boolean {
    if (filtre === 'tout') return true
    const theme = themeDuFiltre(filtre)
    if (theme !== null) return (lemme.themes ?? []).includes(theme)
    if (filtre === 'insulte') return lemme.contexte === 'insulte'
    return lemme.type === filtre
}

/** Ce qu'un écran dit de ce qu'il liste : le compteur, et le message vide. Les
 *  accords suivent le mot (« Aucune expression », « Aucun village »). */
export interface UniteAffichee {
    un: string
    pl: string
    aucun: string
}

const UNITE_FR_MOT: UniteAffichee = { un: 'mot', pl: 'mots', aucun: 'Aucun mot' }
const UNITES_FR: Record<FiltreTypeDico, UniteAffichee> = {
    tout: UNITE_FR_MOT,
    mot: UNITE_FR_MOT,
    expression: { un: 'expression', pl: 'expressions', aucun: 'Aucune expression' },
    insulte: { un: 'insulte', pl: 'insultes', aucun: 'Aucune insulte' },
    toponyme: { un: 'village', pl: 'villages', aucun: 'Aucun village' },
    prenom: { un: 'prénom', pl: 'prénoms', aucun: 'Aucun prénom' },
}

const UNITE_ALS_MOT: UniteAffichee = { un: 'mot alsacien', pl: 'mots alsaciens', aucun: 'Aucun mot alsacien' }
const UNITES_ALS: Record<FiltreTypeDico, UniteAffichee> = {
    tout: UNITE_ALS_MOT,
    mot: UNITE_ALS_MOT,
    expression: { un: 'expression alsacienne', pl: 'expressions alsaciennes', aucun: 'Aucune expression alsacienne' },
    insulte: { un: 'insulte alsacienne', pl: 'insultes alsaciennes', aucun: 'Aucune insulte alsacienne' },
    toponyme: { un: 'nom de village', pl: 'noms de villages', aucun: 'Aucun nom de village' },
    prenom: { un: 'prénom alsacien', pl: 'prénoms alsaciens', aucun: 'Aucun prénom alsacien' },
}

const UNITE_FR_THEME: UniteAffichee = { un: 'mot', pl: 'mots', aucun: 'Aucun mot dans ce thème' }
const UNITE_ALS_THEME: UniteAffichee = { un: 'mot alsacien', pl: 'mots alsaciens', aucun: 'Aucun mot alsacien dans ce thème' }

export function uniteFiltre(filtre: FiltreDico, sens: Sens): UniteAffichee {
    if (themeDuFiltre(filtre) !== null) return sens === 'als' ? UNITE_ALS_THEME : UNITE_FR_THEME
    return sens === 'als' ? UNITES_ALS[filtre as FiltreTypeDico] : UNITES_FR[filtre as FiltreTypeDico]
}

// --- Ce qui fonde une forme --------------------------------------------------
//
// Deux comptes, JAMAIS additionnés : des sources écrites d'un côté, des villages
// de l'autre. Un village n'est pas une source bibliographique et une source ne
// parle depuis aucun village — les confondre dans un seul chiffre est l'erreur
// exacte de la PR #41, trouvée en production le 09/09/2026.

export interface FormeAffichee {
    id: string
    forme: string
    /** Article défini isolé pour l'affichage (migration 20260903010000).
     *  `article + formeSansArticle` redonne `forme` octet à octet. */
    article: string | null
    formeSansArticle: string | null
    nbSources: number
    nbVillages: number
}

export interface VarianteDetaillee extends FormeAffichee {
    sources: { nom: string; url: string | null }[]
    villages: { id: number; nom: string; slug: string }[]
    /** Le témoignage du membre de la session sur cette forme, et son village.
     *  Absent sur les fiches publiques (/village, /prenom), qui n'ont pas de
     *  session ; `null` : pas de témoignage. */
    monVote?: MonVote | null
    /** Le membre de la session peut-il éditer cette forme ? Vrai seulement
     *  s'il en est l'auteur ET qu'aucun autre membre ne l'a encore revendiquée
     *  (doc 20, « Correction »). Même statut d'absence que `monVote`. */
    modifiable?: boolean
    /** Qui a ajouté la forme, quand la page peut le montrer (voir lemmes.ts) :
     *  `{ nom }` pour un membre qui a confirmé son nom, `"ancien"` quand le
     *  membre n'existe plus (ou que la base a été reconstruite). Absent ou nul
     *  sinon : une forme de source n'a jamais d'auteur affiché. */
    ajoutePar?: { nom: string } | "ancien" | null
}

/** Une forme telle qu'elle apparaît dans une LISTE : la graphie, et de quoi
 *  dire ce qui la fonde. Les deux comptes voyagent avec la forme, jamais après
 *  elle — « ne jamais afficher une forme sans dire ce qui la fonde » vaut aussi
 *  dans les résultats de recherche, pas seulement sur la fiche. */
export interface FormeApercu {
    forme: string
    nbSources: number
    nbVillages: number
}

export interface LemmeResume {
    id: string
    francais: string
    contexte: string
    type: TypeTerme
    /** Département INSEE quand le lemme EST une commune. Il prime sur `contexte`
     *  à l'affichage : le contexte d'un toponyme vient de la source qui a créé
     *  le lemme la première, et il dit n'importe quoi selon laquelle — `Barr`
     *  porte « Alsace ; Géographie » du wiktionnaire, `Mulhouse` porte
     *  « Haut-Rhin » de culture_alsace. Le référentiel, lui, ne varie pas. */
    departement: string | null
    /** Les premières formes, pour l'aperçu d'une liste. */
    formes: FormeApercu[]
    nbFormes: number
}

export const LIBELLES_DEPARTEMENT: Record<string, string> = {
    '67': 'Bas-Rhin',
    '68': 'Haut-Rhin',
    '57': 'Moselle',
}

/** Ce qu'on affiche sous le mot français : le département s'il s'agit d'une
 *  commune, le contexte de la source sinon. */
export function precisionLemme(lemme: Pick<LemmeResume, 'contexte' | 'departement'>): string {
    if (lemme.departement) return LIBELLES_DEPARTEMENT[lemme.departement] ?? lemme.departement
    return lemme.contexte
}

// --- L'autre sens : alsacien → français (27/09/2026) --------------------------
//
// Une entrée côté alsacien est une FORME, regroupée sans article ni casse
// (`cle_inverse()` en base, migration 20260927120000), et ses sens français.
// Une forme peut en avoir plusieurs (`Lohn` : salaire, paie, paye, gage) :
// mesuré le 27/09/2026, 86 % des formes n'en ont qu'un, et le maximum est 11.

/** Un sens français d'une forme, avec ce qui fonde CETTE variante : le couple
 *  forme × sens est une variante, c'est elle qui porte sources et villages. */
export interface SensForme {
    lemmeId: string
    francais: string
    contexte: string
    type: TypeTerme
    departement: string | null
    /** La graphie exacte de la variante, article compris (`d'r Lohn`). */
    forme: string
    nbSources: number
    nbVillages: number
}

export interface FormeResume {
    /** Clé de regroupement (`cle_inverse`) : sert d'adresse à la fiche. */
    cle: string
    /** La graphie la plus fréquente du groupe, sans article (`Lohn`). */
    titre: string
    /** Les premiers sens, le mieux attesté d'abord. */
    sens: SensForme[]
    nbSens: number
}

export interface SensDetaille {
    lemme: { id: string; francais: string; contexte: string; type: TypeTerme; departement: string | null }
    variantes: VarianteDetaillee[]
}

export interface FormeDetaillee {
    cle: string
    titre: string
    sens: SensDetaille[]
}

export function lienForme(cle: string): string {
    return `/forme?c=${encodeURIComponent(cle)}`
}

/** Une précision entre parenthèses, sans les doubler : 15 000 contextes de
 *  source sont déjà un article entre parenthèses (`(le)`, `(la)`, `(l')`),
 *  et l'A-Z affichait `salaire ((le))`. */
export function entreParentheses(texte: string): string {
    return /^\(.*\)$/.test(texte) ? texte : `(${texte})`
}

/** Une forme alsacienne affichée comme dans un dictionnaire papier :
 *  `d'r Lohn` devient `Lohn (d'r)` (décision de John, 27/09/2026). Seul
 *  l'ordre d'affichage change : les deux morceaux sont ceux que la source a
 *  écrits, rien n'est réécrit (règle 1). Un article seul reste tel quel.
 *  Un seul mot après l'article, sinon c'est une phrase : `E blìndi Hüehn
 *  findt àls au e Kernel` devenait `blìndi Hüehn … Kernel (E)` (06/12/2026,
 *  proverbes Ledermann et OLCA). */
const ARTICLE_EN_TETE =
    /^(?:(d['’"‘´`]r|dr['’"‘´`]|d['’"‘´`]|s['’"‘´`]|['’"‘´`]s)\s*|(der|dr|de|die|dia|di|das|dàs|a|à|ä|e|en|ein|eine|ain)\s+)/i

export function formeDictionnaire(forme: string): string {
    const m = ARTICLE_EN_TETE.exec(forme)
    if (!m) return forme
    const reste = forme.slice(m[0].length)
    // Une lettre au sens large (accents compris) : une lettre a une casse.
    if (reste.toLowerCase() === reste.toUpperCase()) return forme
    if (/\s/.test(reste.trim())) return forme
    return `${reste} (${m[0].trim()})`
}

export interface LemmeDetaille {
    id: string
    francais: string
    contexte: string
    type: TypeTerme
    /** Un toponyme EST une commune : la fiche du mot et la page du village
     *  sont deux vues de la même chose. */
    commune: { id: number; nom: string; slug: string; departement: string } | null
    /** Les thèmes du mot (0 à 2), dans l'ordre de l'écran. Jamais un village ni un prénom. */
    themes: { slug: string; nom: string }[]
    variantes: VarianteDetaillee[]
}

// --- Niveau de confiance -----------------------------------------------------
//
// Compte des SOURCES ÉCRITES distinctes, jamais un total de témoignages — une
// source peut fournir deux lignes sur le même mot sans que personne d'autre ne
// la confirme (piège documenté le 23/08/2026, puis reproduit le 09/09).

export const NIVEAUX_CONFIANCE = ['une', 'deux', 'plusieurs'] as const
export type NiveauConfiance = typeof NIVEAUX_CONFIANCE[number]

export const LIBELLES_NIVEAU_CONFIANCE: Record<NiveauConfiance, string> = {
    une: 'Une source',
    deux: 'Deux sources',
    plusieurs: 'Trois sources ou plus',
}

export function niveauConfiance(nbSources: number): NiveauConfiance {
    if (nbSources >= 3) return 'plusieurs'
    if (nbSources === 2) return 'deux'
    return 'une'
}

// --- Normalisation des formes ------------------------------------------------

// La ponctuation finale est un artefact de source, pas une différence de forme :
// culture_alsace termine ses entrées de lexique par un point (« Jüli. ») là où
// wiktionnaire_fr ne le fait pas (« Jüli »). Sert de CLÉ de comparaison
// seulement — ce qui est affiché reste une graphie copiée telle quelle.
//
// La dérivation `attestations` -> `Variante` s'en sert pour dédoublonner, et
// elle doit utiliser EXACTEMENT cette fonction-là. Une clé recalculée « à peu
// près » ailleurs finirait par diverger sans que rien ne le signale.
/** Port exact de public.cle_francais() (migration 20260907020000) : minuscules,
 *  espaces extérieurs et ponctuation finale neutralisés. NE désaccentue pas —
 *  `sur` et `sûr` sont deux lemmes (correctif du 24/08/2026) — et ne touche pas
 *  aux parenthèses. Pendant exact de cleDeForme() côté alsacien.
 *
 *  Ici et non dans scripts/lib/base.mts depuis le 28/09/2026 : un membre peut
 *  créer un mot, et sa clé doit être celle que la dérivation aurait calculée. */
export function cleFrancais(francais: string): string {
    return (francais ?? "").trim().toLowerCase().replace(/[.;,\s]+$/, "")
}

export function cleDeForme(alsacien: string): string {
    return alsacien.trim().replace(/[.;,\s]+$/, '')
}

// --- Synonymes empilés dans une seule attestation ----------------------------
//
// culture_alsace écrit plusieurs équivalents dans un même champ, séparés par une
// virgule ou un point-virgule : « bleed, schwàchsennig. » pour « idiot ».
// 11 065 de ses 23 851 attestations lexicales sont dans ce cas (46 %) — rendues
// telles quelles, l'app répond la chaîne entière à qui cherche le mot.
//
// GARANTIE (règle 1) : aucun caractère n'est ajouté ni modifié. Chaque forme
// rendue est un fragment contigu de la chaîne attestée, dont seuls des
// séparateurs et de la ponctuation ont été retirés — c'est vérifié fragment par
// fragment, et un découpage qui ne le vérifie pas n'est pas proposé. Mesurée sur
// la base entière : 10 608 chaînes scindables, 461 refusées, 0 violation.
//
// Trois gardes, parce qu'une virgule ne sépare pas toujours des synonymes :
//   * aucune parenthèse ni crochet. Ils portent des gloses explicatives
//     (« z' comme z'Mehlhüsa, ze Schtrosburi, z'füass (à pied). ») et les
//     relevés dialectaux de martin_lienhart, où découper serait faux. Mesuré :
//     34 chaînes sur 11 069 en contiennent, et aucune n'a de virgule à
//     l'intérieur d'une parenthèse.
//   * des fragments courts et peu nombreux — un fragment long signale une
//     explication, pas une forme.
//   * l'ambiguïté ne se comble pas : hors de ces bornes, [] est rendu.
const SEPARATEUR_SYNONYME = /(\s*[;,]\s*)/
const GLOSE = /[()[\]]/
const SYNONYMES_MAX = 6
const MOTS_PAR_SYNONYME_MAX = 3

export function scinderSynonymes(alsacien: string): string[] {
    const brut = alsacien.trim()
    if (GLOSE.test(brut)) return []

    // Groupe capturant : les fragments tombent aux index pairs, les séparateurs
    // aux impairs. Moins de 3 morceaux = aucun séparateur, rien à scinder.
    const morceaux = brut.split(SEPARATEUR_SYNONYME)
    if (morceaux.length < 3) return []

    const fragments = morceaux.filter((_, i) => i % 2 === 0)
    const formes = fragments.map(cleDeForme)

    if (formes.length < 2 || formes.length > SYNONYMES_MAX) return []
    if (formes.some((f) => !f || f.split(/\s+/).length > MOTS_PAR_SYNONYME_MAX)) return []

    // Contrôle de fidélité : chaque forme doit être le début exact de son
    // fragment, le reste n'étant que ponctuation ou espaces. C'est ce qui
    // interdit qu'un caractère de la source disparaisse en silence.
    const fidele = fragments.every((f, i) => {
        const propre = f.trim()
        return propre.startsWith(formes[i]) && /^[.;,\s]*$/.test(propre.slice(formes[i].length))
    })

    return fidele ? formes : []
}

// --- Clés de rapprochement ---------------------------------------------------
//
// Ces trois clés servent à RAPPROCHER et à ORDONNER des formes voisines, jamais
// à les fusionner ni à décider qu'elles n'en font qu'une. En Orthal les
// diacritiques notent des sons — `wisse` (blancs) contre `wìsse` (savoir) — et
// les écraser pour « trouver » un rapprochement ne trouve rien, ça efface la
// question. C'est l'erreur du « +13 » du 24/08/2026 : gain réel +1.
//
// U+0300..U+036F : les diacritiques combinants que NFD détache des lettres.
// Échappés plutôt qu'écrits littéralement — un caractère combinant seul dans
// une source se déplace au moindre aller-retour d'encodage.
export function cleDeTri(alsacien: string): string {
    return cleDeForme(alsacien)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
}

// ALTERNANCE a ~ e. Il y a une vraie isoglosse, et culture_alsace la note : ses
// toponymes du Haut-Rhin finissent en -a à 99 % (149 contre 1), ceux du Bas-Rhin
// à 2 % (6 contre 238). alsacien_wikipedia et wiktionnaire_fr écrivent -e
// partout, y compris pour une commune du Haut-Rhin. Mesuré en base le
// 01/09/2026, puis retrouvé sur le lexique le 12/09 (doc 22).
export function cleSansAlternanceAE(alsacien: string): string {
    return cleDeTri(alsacien).replace(/[ae]/g, '@')
}

// SONORISATION p~b, t~d, k~g (Mànschpàch / Mànschbàch).
// sch et ch d'abord, sinon le c de sch serait pris pour une occlusive isolée.
export function cleSansSonorisation(alsacien: string): string {
    return cleDeTri(alsacien)
        .replace(/sch/g, '$')
        .replace(/ch/g, '%')
        .replace(/ck/g, 'k')
        .replace(/b/g, 'p')
        .replace(/d/g, 't')
        .replace(/g/g, 'k')
        .replace(/y/g, 'i')
}
