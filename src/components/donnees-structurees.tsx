// Données structurées schema.org (30/11/2026, accord de John), lues par Google.
// Un bloc `application/ld+json` n'est pas exécuté : la CSP ne s'y applique pas,
// il n'a pas besoin du nonce. `<` est échappé pour qu'un texte ne puisse pas
// fermer la balise.
export function DonneesStructurees({ donnees }: { donnees: Record<string, unknown> }) {
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\u003c") }}
        />
    )
}
