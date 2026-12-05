import type { MetadataRoute } from "next"
import { slugsPrenomsAttestes } from "@/lib/lemmes"
import { URL_PRODUCTION } from "@/lib/site"
import { slugsVillagesAttestes } from "@/lib/villages"

// 30/11/2026 : l'accueil en premier, puis les seules pages publiques. Villages
// et prénoms : uniquement ceux qui ont une forme publique, c'est-à-dire les
// fiches indexables (les autres sont en `noindex`, cf. village/[slug]).
// Rendu à la demande : la liste suit la base sans attendre un build.
export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [villages, prenoms] = await Promise.all([slugsVillagesAttestes(), slugsPrenomsAttestes()])
    return [
        { url: `${URL_PRODUCTION}/`, changeFrequency: "daily", priority: 1 },
        { url: `${URL_PRODUCTION}/jeu`, changeFrequency: "daily", priority: 0.8 },
        { url: `${URL_PRODUCTION}/sources`, changeFrequency: "monthly", priority: 0.3 },
        { url: `${URL_PRODUCTION}/villages`, changeFrequency: "weekly", priority: 0.7 },
        ...villages.map((slug) => ({ url: `${URL_PRODUCTION}/village/${slug}`, priority: 0.6 })),
        ...prenoms.map((slug) => ({ url: `${URL_PRODUCTION}/prenom/${slug}`, priority: 0.5 })),
    ]
}
