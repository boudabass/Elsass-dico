#!/usr/bin/env -S npx tsx
/**
 * Liste les lemmes à classer par thème : ceux que `deriver.mts` produit en
 * mot, expression ou proverbe, hors insultes (elles ont leur filtre).
 *
 * Lit les attestations du dépôt (`origin/data`, comme `importer-data.mts`) et
 * reprend la règle de `deriver.mts` : un « mot » écrit aussi en « expression »
 * (même libellé, même contexte) devient une expression. La clé d'un lemme est
 * `(cleFrancais, contexte, type)`, celle de la base. Ne touche PAS à la base :
 * la liste sert de référence au classement, et l'importeur de thèmes la
 * retrouvera par la même clé.
 *
 *   pnpm exec tsx scripts/lister-lemmes-themes.mts
 *
 * Écrit `data/themes/a-classer.jsonl`, trié et stable.
 *
 * `--nouveaux` (01/12/2026) : la liste de référence est FIGÉE (ses numéros
 * désignent les mots des lots 1 à 25). Avec cette option, le script la lit
 * sans la réécrire et n'écrit que les lemmes qui n'y sont pas, dans
 * `data/themes/nouvelles-sources/a-classer.jsonl`, même format et même ordre.
 * Il signale aussi les lemmes de la liste figée qui n'existent plus sous la
 * même clé (une nouvelle source qui fait passer un « mot » en « expression ») :
 * leur thème ne retrouverait plus son mot.
 *
 *   pnpm exec tsx scripts/lister-lemmes-themes.mts --nouveaux
 */
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"

import { cleFrancais } from "../src/lib/dictionnaire.ts"

const REF = "origin/data"
const REFERENCE = "data/themes/a-classer.jsonl"
const NOUVEAUX = process.argv.includes("--nouveaux")
const SORTIE = NOUVEAUX ? "data/themes/nouvelles-sources/a-classer.jsonl" : REFERENCE
const SEP = "\u0001"
const TYPES_A_CLASSER = new Set(["mot", "expression", "proverbe"])

interface Attestation {
    francais: string
    type: string
    contexte?: string
}

function lireDuDepot(chemin: string): string {
    return execFileSync("git", ["show", `${REF}:${chemin}`],
        { encoding: "utf-8", maxBuffer: 256 * 1024 * 1024 })
}

function listerDuDepot(prefixe: string): string[] {
    return execFileSync("git", ["ls-tree", "-r", "--name-only", REF, prefixe],
        { encoding: "utf-8", maxBuffer: 32 * 1024 * 1024 })
        .split("\n").map((l) => l.trim()).filter(Boolean)
}

const attestations: Attestation[] = []
for (const f of listerDuDepot("data/attestations/").filter((f) => f.endsWith(".jsonl"))) {
    for (const ligne of lireDuDepot(f).split("\n")) {
        if (ligne.trim()) attestations.push(JSON.parse(ligne) as Attestation)
    }
}

// Comme deriver.mts : un (français, contexte) attesté en « expression » rend
// aussi « mot » une expression. Un proverbe ou un toponyme n'entre pas là.
const enExpression = new Set(
    attestations
        .filter((a) => a.type === "expression")
        .map((a) => `${cleFrancais(a.francais)}${SEP}${a.contexte ?? ""}`),
)

interface Lemme {
    cle: string
    contexte: string
    type: string
    francais: string
}

// Le libellé retenu : le plus petit en ordre de code, pour un résultat stable
// d'un rejeu à l'autre. Il ne sert qu'à lire la liste, jamais à la clé.
const lemmes = new Map<string, Lemme>()
let insultes = 0
let horsSujet = 0
for (const a of attestations) {
    const cle = cleFrancais(a.francais)
    if (!cle) continue
    const contexte = a.contexte ?? ""
    const type = a.type === "mot" && enExpression.has(`${cle}${SEP}${contexte}`) ? "expression" : a.type
    if (!TYPES_A_CLASSER.has(type)) { horsSujet++; continue }
    if (contexte === "insulte") { insultes++; continue }
    const francais = a.francais.trim().replace(/[.;,\s]+$/, "") || a.francais.trim()
    const cleDuLemme = `${cle}${SEP}${contexte}${SEP}${type}`
    const connu = lemmes.get(cleDuLemme)
    if (!connu || francais < connu.francais) lemmes.set(cleDuLemme, { cle, contexte, type, francais })
}

const cleDe = (l: { cle: string, contexte: string, type: string }) => `${l.cle}${SEP}${l.contexte}${SEP}${l.type}`
const figee = NOUVEAUX
    ? new Set(readFileSync(REFERENCE, "utf-8").split("\n").filter((l) => l.trim())
        .map((l) => cleDe(JSON.parse(l) as Lemme)))
    : new Set<string>()

const liste = [...lemmes.values()].filter((l) => !figee.has(cleDe(l))).sort((x, y) =>
    x.cle < y.cle ? -1 : x.cle > y.cle ? 1
        : x.contexte < y.contexte ? -1 : x.contexte > y.contexte ? 1
            : x.type < y.type ? -1 : x.type > y.type ? 1 : 0)

if (NOUVEAUX) mkdirSync("data/themes/nouvelles-sources", { recursive: true })
writeFileSync(SORTIE, liste.map((l) => JSON.stringify(l)).join("\n") + "\n", { encoding: "utf-8" })

const parType = (t: string) => liste.filter((l) => l.type === t).length
console.log(`attestations lues : ${attestations.length}`)
console.log(`lemmes à classer : ${liste.length}`)
console.log(`  mot ${parType("mot")} · expression ${parType("expression")} · proverbe ${parType("proverbe")}`)
console.log(`écartés : ${insultes} insultes, ${horsSujet} toponymes ou prénoms`)
if (NOUVEAUX) {
    const disparus = [...figee].filter((c) => !lemmes.has(c))
    console.log(`liste figée : ${figee.size} lemmes, ${disparus.length} qui n'existent plus sous la même clé`)
    for (const c of disparus.slice(0, 50)) console.log(`  - ${c.split(SEP).join(" | ")}`)
}
console.log(`écrit : ${SORTIE}`)
