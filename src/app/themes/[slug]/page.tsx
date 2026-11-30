import { notFound } from "next/navigation";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { DictionnaireAZ } from "@/components/dictionnaire-az";
import type { FiltreDico } from "@/lib/dictionnaire";
import { nombreMots, themeDuSlug } from "@/lib/themes";
import { comptesParTheme } from "@/lib/themes-serveur";

// Rendue à la demande (lit la base et la session).
export const dynamic = "force-dynamic";

// La liste de A à Z d'un thème : le dictionnaire, avec le filtre du thème fixé. Mêmes
// lettres, mêmes deux sens de lecture, même pagination. Pas de rangée de catégories ici.
export default async function ThemePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const theme = themeDuSlug(slug);
  if (!theme) notFound();

  const comptes = await comptesParTheme();
  const entete = (
    <>
      <AppHeader variant="root" actif="dictionnaire" titre={theme.nom} />
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-3">
        <Link href="/themes" className="text-sm font-semibold text-sens-texte underline-offset-4 hover:underline">
          Tous les thèmes
        </Link>
        <p className="text-sm text-muted-foreground">{nombreMots(comptes.get(slug) ?? 0)}</p>
      </div>
    </>
  );

  return (
    <DictionnaireAZ
      filtreFixe={`theme:${slug}` as FiltreDico}
      cheminBase={`/themes/${slug}`}
      entete={entete}
    />
  );
}
