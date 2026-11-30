// Ce que les thèmes lisent et écrivent en base (30/11/2026). Pas un `'use server'` :
// les actions qui s'en servent sont dans src/app/actions/themes.ts.
//
// Un compteur de thème compte les mots de l'A-Z, ni plus ni moins : même garde
// (`cle <> ''`, mot visible) et même condition que `conditionFiltre()`. Si l'un
// bouge, l'autre bouge.

import { Prisma } from "@/generated/prisma/client"
import { prisma } from "@/lib/prisma"
import { themeDuSlug } from "@/lib/themes"
import { motVisibleSql } from "@/lib/visibilite-serveur"

/** Le nombre de mots visibles par thème, pour la page « Parcourir par thème ». */
export async function comptesParTheme(): Promise<Map<string, number>> {
    const lignes = await prisma.$queryRaw<{ slug: string; n: number }[]>`
        SELECT lt.theme_slug AS slug, count(*)::int AS n
        FROM lemme_themes lt
        JOIN lemmes l ON l.id = lt.lemme_id
        WHERE l.cle <> '' AND ${motVisibleSql("l")}
        GROUP BY lt.theme_slug
    `
    return new Map(lignes.map((l) => [l.slug, l.n]))
}

/** Un membre signale un thème qu'un mot porte. Renvoie null si c'est fait, sinon
 *  la raison du refus, lisible par le membre. Ne retire rien : l'admin décide. */
export async function signalerTheme(
    membreId: string,
    lemmeId: string,
    themeSlug: string,
): Promise<string | null> {
    const porte = await prisma.lemmeTheme.findUnique({
        where: { lemmeId_themeSlug: { lemmeId, themeSlug } },
        select: { id: true },
    })
    if (!porte) return "Ce mot n'a pas ce thème, il n'y a rien à signaler"

    try {
        await prisma.signalementTheme.create({ data: { lemmeId, themeSlug, membreId } })
    } catch (erreur) {
        if (erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === "P2002") {
            return "Tu as déjà signalé ce thème pour ce mot. Merci !"
        }
        throw erreur
    }
    return null
}

export interface ThemeSignaleAdmin {
    lemmeId: string
    francais: string
    contexte: string
    type: string
    themeSlug: string
    nom: string
    /** Le nombre de membres qui ont signalé, en attente de décision. */
    nombre: number
    dernier: string
}

/** Les thèmes signalés et pas encore décidés, du plus ancien au plus récent. */
export async function themesSignalesAdmin(): Promise<ThemeSignaleAdmin[]> {
    const groupes = await prisma.signalementTheme.groupBy({
        by: ["lemmeId", "themeSlug"],
        where: { traiteLe: null },
        _count: { _all: true },
        _max: { le: true },
        orderBy: { _max: { le: "asc" } },
    })
    if (!groupes.length) return []

    const mots = await prisma.lemme.findMany({
        where: { id: { in: groupes.map((g) => g.lemmeId) } },
        select: { id: true, francais: true, contexte: true, type: true },
    })
    const parId = new Map(mots.map((m) => [m.id, m]))

    return groupes.flatMap((g) => {
        const mot = parId.get(g.lemmeId)
        const theme = themeDuSlug(g.themeSlug)
        if (!mot || !theme) return []
        return [{
            lemmeId: g.lemmeId,
            francais: mot.francais,
            contexte: mot.contexte,
            type: mot.type,
            themeSlug: g.themeSlug,
            nom: theme.nom,
            nombre: g._count._all,
            dernier: (g._max.le ?? new Date()).toISOString(),
        }]
    })
}

/** La décision de l'admin sur un couple (mot, thème) signalé. « retire » enlève le
 *  thème du mot ; « garde » le laisse. Les deux ferment les signalements en attente
 *  de ce couple, et gardent une trace (gestes_theme) qui part au journal. */
export async function decider(
    acteurId: string,
    lemmeId: string,
    themeSlug: string,
    geste: "retire" | "garde",
): Promise<void> {
    await prisma.$transaction(async (tx) => {
        if (geste === "retire") {
            await tx.lemmeTheme.deleteMany({ where: { lemmeId, themeSlug } })
        }
        await tx.signalementTheme.updateMany({
            where: { lemmeId, themeSlug, traiteLe: null },
            data: { traiteLe: new Date() },
        })
        await tx.gesteTheme.create({ data: { type: geste, lemmeId, themeSlug, acteurId } })
    })
}
