import type { Metadata } from "next";
import Link from "next/link";
import { LIBELLES_DEPARTEMENT } from "@/lib/dictionnaire";
import { villagesAttestes } from "@/lib/villages";

// La liste de tous les villages qui ont une fiche indexable : exactement celle
// du sitemap. Sans compte, comme la fiche de chaque village. Les liens ne
// portent que le nom français : en choisir une forme alsacienne imposerait une
// forme canonique, ce que la doctrine refuse.
//
// Rendue à la demande : la liste suit la base sans attendre un build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Les villages d'Alsace et de Moselle en alsacien · Elsass Dico",
  description:
    "Tous les villages dont Elsass Dico connaît le nom en alsacien, classés par département.",
  alternates: { canonical: "/villages" },
};

// Bas-Rhin, Haut-Rhin, Moselle : l'ordre des départements à l'écran.
const ORDRE_DEPARTEMENTS = ["67", "68", "57"];

export default async function PageVillages() {
  const villages = await villagesAttestes();
  // fr-FR met une espace fine insécable (U+202F) que la police ne dessine pas.
  const nombre = (n: number) => n.toLocaleString("fr-FR").replace(/ /g, " ");

  const parDepartement = ORDRE_DEPARTEMENTS.map((code) => ({
    code,
    libelle: LIBELLES_DEPARTEMENT[code] ?? code,
    villages: villages
      .filter((v) => v.departement === code)
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
  }));

  return (
    <div className="min-h-ecran bg-background">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-6 sm:px-10">
        <Link
          href="/"
          className="rounded-md font-display text-xl text-marque-rouge-texte focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Elsass Dico
        </Link>
        <Link
          href="/login"
          className="rounded-md px-2 py-1 text-sm font-semibold text-foreground underline-offset-4 transition-colors hover:text-marque-rouge-texte hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Me connecter
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pb-20 sm:px-10">
        <p className="text-sm">
          <Link
            href="/"
            className="rounded-md text-marque-rouge-texte underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Retour à l&apos;accueil
          </Link>
        </p>

        <h1 className="mt-6 text-balance font-display text-[32px] leading-tight text-foreground sm:text-[40px]">
          Les villages en alsacien
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Choisis un village pour voir comment on dit son nom en alsacien. {nombre(villages.length)}{" "}
          villages.
        </p>

        {parDepartement.map((d) => (
          <section key={d.code} className="mt-10">
            <h2 className="border-b border-border pb-2 text-lg font-bold text-foreground">
              {d.libelle}
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
              {d.villages.map((v) => (
                <li key={v.slug} className="min-w-0 break-words">
                  <Link
                    href={`/village/${v.slug}`}
                    className="text-[15px] text-foreground underline-offset-4 hover:text-marque-rouge-texte hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {v.nom}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
