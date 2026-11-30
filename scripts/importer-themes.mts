#!/usr/bin/env -S npx tsx
/**
 * Charge le classement par thème (`data/themes/*.jsonl`) dans la table `lemme_themes`.
 *
 * Ordre des scripts, à rejouer dans cet ordre :
 *   deriver.mts → importer-themes.mts → importer-contributions.mts
 * Le journal rejoue par-dessus les retraits et les gardes de l'admin : si l'ordre
 * s'inverse, un thème retiré réapparaît.
 *
 * **Remplace** : toutes les lignes `lemme_themes` sont reconstruites depuis les
 * fichiers, dans une seule transaction. Le dépôt est la source de vérité.
 *
 * **Ne crée jamais un mot.** Un mot de la liste qui n'existe pas en base est compté
 * et signalé, jamais inventé. Un mot n'a ni insulte, ni village, ni prénom, ni plus
 * de deux thèmes : une ligne qui le dit fait échouer l'import, rien n'est écrit.
 *
 *   pnpm exec tsx scripts/importer-themes.mts            # écrit
 *   pnpm exec tsx scripts/importer-themes.mts --verifier # lit et contrôle, n'écrit rien
 *
 * Une ligne de fichier : {"cle","contexte","type","themes":[slug…],"origine":"ia"|"source","source"?}
 * Un mot sans thème (`themes: []`) peut figurer : il compte dans « sans thème », sans rien écrire.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import type { TypeTerme } from "../src/generated/prisma/client.ts"
import { ouvrirBase, parLots } from "./lib/base.mts"
import { MAX_THEMES_PAR_MOT, THEMES, TYPES_AVEC_THEME, estUnSlugDeTheme } from "../src/lib/themes.ts"

const DOSSIER = "data/themes"
const verifier = process.argv.includes("--verifier")

const ORIGINES = new Set(["ia", "source", "admin"])
// Un même (mot, thème) venu de deux fichiers : la source l'emporte sur l'IA.
const PRIORITE: Record<string, number> = { source: 3, admin: 2, ia: 1 }

interface LigneTheme {
    cle: string
    contexte: string
    type: string
    themes: string[]
    origine: string
    source?: string
    fichier: string
}

if (!existsSync(DOSSIER)) {
    console.error(`${DOSSIER} introuvable.`)
    process.exit(1)
}

// --- Lecture et contrôle, avant toute écriture ------------------------------------
const fichiers = readdirSync(DOSSIER).filter((f) => f.endsWith(".jsonl") && f !== "a-classer.jsonl").sort()
const lignes: LigneTheme[] = []
const erreurs: string[] = []
for (const f of fichiers) {
    const brutes = readFileSync(join(DOSSIER, f), "utf-8").split("\n").filter((l) => l.trim())
    brutes.forEach((brute, i) => {
        const d = JSON.parse(brute) as Omit<LigneTheme, "fichier">
        const ou = `${f}:${i + 1}`
        if (!ORIGINES.has(d.origine)) erreurs.push(`${ou} : origine « ${d.origine} » inconnue`)
        if (!(TYPES_AVEC_THEME as readonly string[]).includes(d.type)) {
            if (d.themes.length) erreurs.push(`${ou} : « ${d.cle} » est un ${d.type}, il ne prend pas de thème`)
        }
        if (d.contexte === "insulte" && d.themes.length) erreurs.push(`${ou} : une insulte ne prend pas de thème`)
        if (d.themes.length > MAX_THEMES_PAR_MOT) erreurs.push(`${ou} : « ${d.cle} » a ${d.themes.length} thèmes, ${MAX_THEMES_PAR_MOT} au plus`)
        if (new Set(d.themes).size !== d.themes.length) erreurs.push(`${ou} : thème répété pour « ${d.cle} »`)
        for (const slug of d.themes) {
            if (!estUnSlugDeTheme(slug)) erreurs.push(`${ou} : thème inconnu « ${slug} »`)
        }
        lignes.push({ ...d, fichier: f })
    })
}
if (erreurs.length) {
    console.error(`${erreurs.length} erreur(s) dans ${DOSSIER}, rien n'est écrit :`)
    for (const e of erreurs.slice(0, 50)) console.error(`  ${e}`)
    process.exit(1)
}

// Une ligne par (mot, thème), la source gagne sur l'IA.
const paires = new Map<string, LigneTheme & { theme: string }>()
for (const l of lignes) {
    for (const theme of l.themes) {
        const cle = [l.cle, l.contexte, l.type, theme].join("\u0000")
        const connue = paires.get(cle)
        if (!connue || PRIORITE[l.origine] > PRIORITE[connue.origine]) paires.set(cle, { ...l, theme })
    }
}

// Un mot, deux fois dans la liste avec deux thèmes : on regroupe par mot pour
// vérifier la limite de deux.
const parMot = new Map<string, Set<string>>()
for (const p of paires.values()) {
    const cle = [p.cle, p.contexte, p.type].join("\u0000")
    if (!parMot.has(cle)) parMot.set(cle, new Set())
    parMot.get(cle)!.add(p.theme)
}
const trop = [...parMot.entries()].filter(([, s]) => s.size > MAX_THEMES_PAR_MOT)
if (trop.length) {
    console.error(`${trop.length} mot(s) au-delà de ${MAX_THEMES_PAR_MOT} thèmes après fusion, rien n'est écrit`)
    process.exit(1)
}

const prisma = ouvrirBase()

try {
    // Les thèmes de la base doivent être ceux du code : la migration les sème, le code les lit.
    const enBase = await prisma.theme.findMany({ orderBy: { ordre: "asc" } })
    const attendus = THEMES.map((t) => `${t.slug}|${t.nom}|${t.ordre}`).join("\n")
    const trouves = enBase.map((t) => `${t.slug}|${t.nom}|${t.ordre}`).join("\n")
    if (attendus !== trouves) {
        throw new Error("La table `themes` ne correspond pas à src/lib/themes.ts. Vérifier la migration.")
    }

    // Les mots de la base, lus une fois : un mot de la liste, introuvable, est compté.
    const mots = await prisma.lemme.findMany({
        where: { type: { in: [...TYPES_AVEC_THEME] as TypeTerme[] }, contexte: { not: "insulte" } },
        select: { id: true, cle: true, contexte: true, type: true },
    })
    const idDuMot = new Map(mots.map((m) => [[m.cle, m.contexte, m.type].join("\u0000"), m.id]))

    const aEcrire: { lemmeId: string; themeSlug: string; origine: "ia" | "source" | "admin"; source: string | null }[] = []
    const introuvables: string[] = []
    const parTheme = new Map<string, number>()
    const parOrigine = new Map<string, number>()
    for (const p of paires.values()) {
        const id = idDuMot.get([p.cle, p.contexte, p.type].join("\u0000"))
        if (!id) { introuvables.push(`${p.cle} [${p.contexte}] (${p.type})`); continue }
        aEcrire.push({
            lemmeId: id, themeSlug: p.theme, origine: p.origine as "ia" | "source" | "admin",
            source: p.origine === "source" ? (p.source ?? null) : null,
        })
        parTheme.set(p.theme, (parTheme.get(p.theme) ?? 0) + 1)
        parOrigine.set(p.origine, (parOrigine.get(p.origine) ?? 0) + 1)
    }
    const motsClasses = new Set(aEcrire.map((x) => x.lemmeId)).size
    const motsSansTheme = mots.length - motsClasses

    console.log(`fichiers : ${fichiers.join(", ") || "(aucun)"}`)
    console.log(`lignes lues : ${lignes.length}`)
    console.log(`mots classés : ${motsClasses} sur ${mots.length} mots de la base`)
    console.log(`  avec un thème : ${motsClasses} · sans thème : ${motsSansTheme}`)
    console.log(`thèmes posés : ${aEcrire.length} (${[...parOrigine].map(([o, n]) => `${o} ${n}`).join(", ")})`)
    console.log(`introuvables en base : ${introuvables.length} (jamais créés)`)
    for (const i of introuvables.slice(0, 20)) console.log(`  - ${i}`)
    console.log("par thème :")
    for (const t of THEMES) console.log(`  ${t.nom.padEnd(26)} ${parTheme.get(t.slug) ?? 0}`)

    if (verifier) {
        console.log("--verifier : rien n'est écrit.")
    } else {
        await prisma.$transaction(async (tx) => {
            await tx.lemmeTheme.deleteMany({})
            await parLots(aEcrire, 1000, async (lot) => {
                await tx.lemmeTheme.createMany({
                    data: lot.map((x) => ({
                        lemmeId: x.lemmeId, themeSlug: x.themeSlug, origine: x.origine, source: x.source,
                    })),
                })
            })
        }, { timeout: 600_000, maxWait: 60_000 })
        console.log(`écrit : ${aEcrire.length} lignes lemme_themes`)
    }
} finally {
    await prisma.$disconnect()
}
