// Les thèmes du dictionnaire (30/11/2026, « Parcourir par thème »). Une seule liste
// pour l'écran, l'importeur et le filtre. La migration `20261130120000_themes` les
// sème en base avec les mêmes slugs : `importer-themes.mts` refuse de tourner si
// les deux ne disent pas la même chose.
//
// Pas d'alias `@/` ici : ce fichier est importé aussi par les scripts (`tsx`).

export interface Theme {
    slug: string
    nom: string
    ordre: number
}

export const THEMES: readonly Theme[] = [
    { slug: "animaux", nom: "Animaux", ordre: 1 },
    { slug: "argent-et-commerce", nom: "Argent et commerce", ordre: 2 },
    { slug: "armee", nom: "Armée", ordre: 3 },
    { slug: "caractere-et-sentiments", nom: "Caractère et sentiments", ordre: 4 },
    { slug: "corps-et-sante", nom: "Corps et santé", ordre: 5 },
    { slug: "cuisine-et-nourriture", nom: "Cuisine et nourriture", ordre: 6 },
    { slug: "ecole", nom: "École", ordre: 7 },
    { slug: "famille-et-gens", nom: "Famille et gens", ordre: 8 },
    { slug: "ferme-et-campagne", nom: "Ferme et campagne", ordre: 9 },
    { slug: "religion-et-fetes", nom: "Religion et fêtes", ordre: 10 },
    { slug: "maison-et-objets", nom: "Maison et objets", ordre: 11 },
    { slug: "metiers-et-travail", nom: "Métiers et travail", ordre: 12 },
    { slug: "nature-et-meteo", nom: "Nature et météo", ordre: 13 },
    { slug: "nombres", nom: "Nombres", ordre: 14 },
    { slug: "plantes-et-jardin", nom: "Plantes et jardin", ordre: 15 },
    { slug: "sport-et-loisirs", nom: "Sport et loisirs", ordre: 16 },
    { slug: "temps-et-calendrier", nom: "Temps et calendrier", ordre: 17 },
    { slug: "transport", nom: "Transport", ordre: 18 },
    { slug: "vetements", nom: "Vêtements", ordre: 19 },
]

/** Un mot a 0, 1 ou 2 thèmes, jamais plus. */
export const MAX_THEMES_PAR_MOT = 2

/** Les types qui peuvent porter un thème. Un village et un prénom n'en ont pas, et
 *  une insulte n'en prend jamais : elle a son filtre. */
export const TYPES_AVEC_THEME = ["mot", "expression", "proverbe"] as const

export function themeDuSlug(slug: string): Theme | undefined {
    return THEMES.find((t) => t.slug === slug)
}

export function estUnSlugDeTheme(slug: string): boolean {
    return themeDuSlug(slug) !== undefined
}

/** Le nombre de mots d'un thème, en français. L'espace des milliers est insécable
 *  (U+00A0), que la police dessine : le séparateur de `toLocaleString("fr-FR")`
 *  (U+202F) ne l'est pas. */
export function nombreMots(n: number): string {
    if (n === 0) return "Aucun mot pour l'instant"
    if (n === 1) return "1 mot"
    return `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")} mots`
}
