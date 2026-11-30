// Adresse de la production, celle que Google doit indexer (30/11/2026). `dev`
// partage le code et la base : sans cette adresse fixe, le sitemap servi par
// dev pointerait vers dev.
export const URL_PRODUCTION = "https://elsass-dico.theelsassisch.com"
export const HOTE_PRODUCTION = new URL(URL_PRODUCTION).host

/** Le dictionnaire, tel que le décrivent les données structurées des fiches. */
export const ENSEMBLE_DICO = {
    "@type": "DefinedTermSet",
    name: "Elsass Dico",
    url: `${URL_PRODUCTION}/`,
}
