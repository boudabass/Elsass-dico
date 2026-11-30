import type { MetadataRoute } from "next"
import { headers } from "next/headers"
import { HOTE_PRODUCTION, URL_PRODUCTION } from "@/lib/site"

// 30/11/2026 : /robots.txt répondait 404, et Google classait la page des CGU
// (theelsassisch.com) avant l'accueil sur « dictionnaire alsacien ». Fichier
// exclu du matcher du middleware (`.txt`), donc lu sans cookie.
//
// Seule la production s'indexe : dev a le même contenu, Google n'y doit rien
// trouver. L'hôte est lu à la requête, le même build sert les deux.
export default async function robots(): Promise<MetadataRoute.Robots> {
    const hote = (await headers()).get("host")
    if (hote !== HOTE_PRODUCTION) {
        return { rules: { userAgent: "*", disallow: "/" } }
    }
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            // Les pages des membres renvoient vers /login sans bloquer le
            // fond de carte (`/carte/contours.topojson`), que les fiches
            // publiques dessinent : on ne ferme que l'administration.
            disallow: ["/admin", "/api/automatisation/"],
        },
        sitemap: `${URL_PRODUCTION}/sitemap.xml`,
    }
}
