import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { THEMES, nombreMots } from "@/lib/themes";
import { comptesParTheme } from "@/lib/themes-serveur";

// Rendue à la demande : elle lit la base à chaque visite (et la session, par le middleware).
export const dynamic = "force-dynamic";

// Parcourir par thème (30/11/2026) : les 19 thèmes, avec leur nombre de mots. Chaque
// case mène à la liste de A à Z de ce thème, dans les deux sens de lecture.
export default async function ThemesPage() {
  const comptes = await comptesParTheme();

  return (
    <div className="flex min-h-ecran flex-col pb-16 md:pb-0 md:pl-20 lg:pl-56">
      <AppHeader variant="root" actif="dictionnaire" titre="Par thème" />

      <main className="flex-1 px-4 pb-8 pt-4">
        <p className="text-base text-foreground">
          Choisis un thème : tu verras tous les mots qui s&apos;y rattachent, de A à Z.
        </p>

        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {THEMES.map((t) => {
            const n = comptes.get(t.slug) ?? 0;
            return (
              <li key={t.slug}>
                <Link
                  href={`/themes/${t.slug}`}
                  className="flex h-full min-h-[84px] flex-col justify-between rounded-2xl border border-bordure-forte bg-background p-4 transition-colors hover:bg-neutre-50"
                >
                  <span className="text-[17px] font-bold leading-tight text-foreground">{t.nom}</span>
                  <span className="mt-2 text-sm text-muted-foreground">{nombreMots(n)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
