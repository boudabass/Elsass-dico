// Format du journal des contributions, partagé par `exporter-contributions.mts`
// et `importer-contributions.mts`. Il vit dans `src/lib/journal-contributions.ts`
// depuis le 09/10/2026, parce que la route d'export automatique s'en sert aussi.

export {
    FICHIER_JOURNAL,
    TYPES_CATEGORIE_JOURNAL,
    TYPES_EVENEMENT_JOURNAL,
    TYPES_MODERATION_JOURNAL,
    TYPES_THEME_JOURNAL,
    type LigneJournal,
} from "../../src/lib/journal-contributions.ts"
