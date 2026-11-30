'use server'

import { revalidatePath } from "next/cache"

import { refusSiBloque } from "@/lib/blocage-serveur"
import { depasse, noter } from "@/lib/limite-tentatives-serveur"
import { adminExige, estConnecte, sessionActuelle } from "@/lib/session-serveur"
import { estUnSlugDeTheme } from "@/lib/themes"
import { comptesParTheme, decider, signalerTheme, themesSignalesAdmin } from "@/lib/themes-serveur"

// Les thèmes (30/11/2026). Les gardes sont celles du dictionnaire : un compte pour
// lire, un compte non bloqué et une limite par heure pour signaler. Les actions de
// lecture se gardent elles-mêmes (estConnecte) : Next expose toute action importée.

const REFUS_ADMIN = "Réservé aux administrateurs"
const TROP_DE_SIGNALEMENTS = "Tu as déjà fait 30 signalements cette heure-ci. Réessaie un peu plus tard."

// Limite d'envois : 30 signalements par membre et par heure.
const UNE_HEURE_MS = 60 * 60 * 1000
const SIGNALEMENTS_PAR_HEURE = 30

type Resultat =
    | { succes: true; message: string }
    | { succes: false; erreur: string }

/** Le nombre de mots par thème, pour la page « Parcourir par thème ». */
export async function comptesThemesAction(): Promise<{ succes: true; comptes: Record<string, number> } | { succes: false; erreur: string }> {
    if (!(await estConnecte())) return { succes: false, erreur: "Connecte-toi pour continuer" }
    const comptes = await comptesParTheme()
    return { succes: true, comptes: Object.fromEntries(comptes) }
}

/** « Ce n'est pas le bon thème » : un signalement, rien de retiré. */
export async function signalerThemeAction(lemmeId: string, themeSlug: string): Promise<Resultat> {
    const session = await sessionActuelle()
    if (!session) return { succes: false, erreur: "Connecte-toi pour continuer" }

    const bloque = await refusSiBloque(session.membreId)
    if (bloque) return { succes: false, erreur: bloque }

    if (!estUnSlugDeTheme(themeSlug)) return { succes: false, erreur: "Thème inconnu" }

    const cleLimite = `signalement-theme:${session.membreId}`
    if (depasse(cleLimite, SIGNALEMENTS_PAR_HEURE, UNE_HEURE_MS)) {
        return { succes: false, erreur: TROP_DE_SIGNALEMENTS }
    }

    let refus: string | null
    try {
        refus = await signalerTheme(session.membreId, lemmeId, themeSlug)
    } catch (erreur) {
        console.error("[Thèmes] Signalement non créé:", erreur)
        return { succes: false, erreur: "Envoi impossible, réessaie dans un instant" }
    }
    if (refus) return { succes: false, erreur: refus }

    noter(cleLimite)
    return { succes: true, message: "Merci, l'équipe va regarder" }
}

/** La file de l'admin : les thèmes signalés, pas encore décidés. */
export async function listerThemesSignalesAction() {
    if (!(await adminExige())) return { succes: false as const, erreur: REFUS_ADMIN }
    return { succes: true as const, themes: await themesSignalesAdmin() }
}

/** La décision de l'admin : retirer le thème du mot, ou le garder. */
export async function traiterThemeSignaleAction(
    lemmeId: string,
    themeSlug: string,
    geste: "retire" | "garde",
): Promise<Resultat> {
    const admin = await adminExige()
    if (!admin) return { succes: false, erreur: REFUS_ADMIN }
    if (!estUnSlugDeTheme(themeSlug)) return { succes: false, erreur: "Thème inconnu" }

    try {
        await decider(admin.membreId, lemmeId, themeSlug, geste)
    } catch (erreur) {
        console.error("[Thèmes] Décision non enregistrée:", erreur)
        return { succes: false, erreur: "Enregistrement impossible, réessaie dans un instant" }
    }

    revalidatePath("/admin/contributions")
    return { succes: true, message: geste === "retire" ? "Thème retiré" : "Thème gardé" }
}
