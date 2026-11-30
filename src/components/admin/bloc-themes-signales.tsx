"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { listerThemesSignalesAction, traiterThemeSignaleAction } from "@/app/actions/themes";
import { Button } from "@/components/ui/button";
import type { ThemeSignaleAdmin } from "@/lib/themes-serveur";

// Les thèmes que des membres disent faux pour un mot (30/11/2026). Rien ne bouge tant
// que l'admin n'a pas décidé : « Retirer ce thème » enlève le thème du mot, « Garder »
// le laisse. Les deux closent le signalement, et la décision part au journal.
export function BlocThemesSignales() {
  const [themes, setThemes] = useState<ThemeSignaleAdmin[] | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const res = await listerThemesSignalesAction();
    if (res.succes) setThemes(res.themes);
    else toast.error(res.erreur);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  async function decider(t: ThemeSignaleAdmin, geste: "retire" | "garde") {
    const cle = `${t.lemmeId}:${t.themeSlug}`;
    if (enCours) return;
    setEnCours(cle);
    const res = await traiterThemeSignaleAction(t.lemmeId, t.themeSlug, geste);
    if (res.succes) toast.success(res.message);
    else toast.error(res.erreur);
    await charger();
    setEnCours(null);
  }

  // Rien à décider : le bloc ne prend pas de place.
  if (!themes || themes.length === 0) return null;

  return (
    <section aria-labelledby="themes-signales" className="rounded-2xl border border-bordure-forte p-4">
      <h2 id="themes-signales" className="text-lg font-bold text-foreground">
        Thèmes signalés ({themes.length})
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Des membres disent que ces mots ne sont pas dans ce thème. « Retirer ce thème » l&apos;enlève du mot.
        « Garder » le laisse en place.
      </p>

      <ul className="mt-3 flex flex-col gap-3">
        {themes.map((t) => {
          const cle = `${t.lemmeId}:${t.themeSlug}`;
          const occupe = enCours === cle;
          return (
            <li key={cle} className="flex flex-col gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0">
              <p className="text-sm text-foreground">
                <Link href={`/entree/${t.lemmeId}`} className="font-semibold underline-offset-4 hover:underline">
                  {t.francais}
                </Link>
                {t.contexte ? <span className="text-muted-foreground"> ({t.contexte})</span> : null}
                <span className="text-muted-foreground"> · thème « {t.nom} » · {t.nombre} signalement{t.nombre > 1 ? "s" : ""}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={occupe} onClick={() => decider(t, "retire")}>
                  Retirer ce thème
                </Button>
                <Button size="sm" variant="outline" disabled={occupe} onClick={() => decider(t, "garde")}>
                  Garder
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
