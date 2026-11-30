"use client";

import { useState, useTransition } from "react";

import { signalerThemeAction } from "@/app/actions/themes";

// « Ce n'est pas le bon thème » (30/11/2026). Un clic envoie un signalement à l'équipe :
// rien n'est retiré tout de suite, l'admin décide. Un seul envoi par thème et par mot.
export function BoutonPasLeBonTheme({ lemmeId, themeSlug }: { lemmeId: string; themeSlug: string }) {
  const [envoye, setEnvoye] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function signaler() {
    demarrer(async () => {
      const resultat = await signalerThemeAction(lemmeId, themeSlug);
      if (resultat.succes) {
        setEnvoye(true);
        setMessage(resultat.message);
      } else {
        setMessage(resultat.erreur);
      }
    });
  }

  if (envoye) {
    return <span role="status" className="text-sm text-muted-foreground">{message}</span>;
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={signaler}
        disabled={enCours}
        className="h-8 rounded-full border border-bordure-forte px-3 text-sm font-semibold text-foreground transition-colors hover:bg-neutre-50 disabled:pointer-events-none disabled:opacity-40"
      >
        Ce n&apos;est pas le bon thème
      </button>
      {message && <span role="status" className="text-sm text-muted-foreground">{message}</span>}
    </span>
  );
}
