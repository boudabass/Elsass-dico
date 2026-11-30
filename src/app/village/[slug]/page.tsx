import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CarteVariante } from "@/components/carte-variante";
import { DonneesStructurees } from "@/components/donnees-structurees";
import { FichePublique, InvitationPublique } from "@/components/fiche-publique";
import { estConnecte } from "@/lib/session-serveur";
import { chargerVillage, slugsVillagesAttestes } from "@/lib/villages";
import { LIBELLES_DEPARTEMENT } from "@/lib/dictionnaire";
import { URL_PRODUCTION } from "@/lib/site";

// Fiche publique d'un village (doc 20, étape 3). Un toponyme EST une commune :
// cette page n'est pas un second modèle, c'est le lemme rattaché à la commune
// vu depuis l'autre bout — `chargerVillage()` s'appuie sur `chargerLemmeDetaille()`.
//
// Générée statiquement pour les 819 communes qui ont déjà une forme attestée
// (les seules qu'on indexe — une page vide est du thin content). Les 786
// autres restent joignables à cette même URL, rendues à la demande et en
// `noindex` : la barrière d'indexation est ici, dans les métadonnées, jamais
// dans le navigateur.
export async function generateStaticParams() {
  const slugs = await slugsVillagesAttestes();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const village = await chargerVillage(slug);
  if (!village) return {};

  const departement = LIBELLES_DEPARTEMENT[village.departement] ?? village.departement;

  if (!village.lemme) {
    return {
      title: `${village.nom} · Elsass Dico`,
      description: `${village.nom} (${departement}) n'a pas encore de nom alsacien dans Elsass Dico.`,
      robots: { index: false, follow: true },
    };
  }

  // Aucune forme n'est « le » nom alsacien : la description les cite toutes
  // (jusqu'à trois), la première n'étant que la plus attestée.
  const formes = village.lemme.variantes.map((v) => v.forme);
  const premiereForme = formes[0];
  return {
    title: `${village.nom}${premiereForme ? ` (${premiereForme})` : ""} · Elsass Dico`,
    description: premiereForme
      ? `${village.nom} (${departement}) en alsacien : ${formes.slice(0, 3).join(", ")}. Chaque façon de dire avec ses sources et ses villages.`
      : `${village.nom} (${departement}) dans Elsass Dico.`,
  };
}

export default async function VillagePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ depuis?: string | string[] }>;
}) {
  const { slug } = await params;
  const { depuis } = await searchParams;
  // Sans compte : formes publiques. Un membre connecté voit tout le dictionnaire.
  const connecte = await estConnecte();
  const village = await chargerVillage(slug, { dictionnaire: connecte, auteurs: true });
  if (!village) notFound();

  const departement = LIBELLES_DEPARTEMENT[village.departement] ?? village.departement;
  const nbFormes = village.lemme?.variantes.length ?? 0;
  // Seule la valeur « jeu » est reconnue : jamais une adresse venue de l'URL.
  const retour = depuis === "jeu" ? { href: "/jeu", label: "Revenir au défi" } : undefined;

  return (
    <FichePublique className="space-y-6" retour={retour}>
      {/* Sans compte seulement : les formes chargées sont alors les formes
          publiques, celles que Google voit. */}
      {!connecte && (
        <DonneesStructurees
          donnees={{
            "@context": "https://schema.org",
            "@type": "Place",
            name: village.nom,
            ...(nbFormes ? { alternateName: village.lemme!.variantes.map((v) => v.forme) } : {}),
            url: `${URL_PRODUCTION}/village/${village.slug}`,
            containedInPlace: { "@type": "AdministrativeArea", name: departement },
          }}
        />
      )}
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {departement}
        </p>
        <h1 className="text-2xl font-bold text-foreground">{village.nom}</h1>
        {village.population !== null && (
          <p className="text-sm text-muted-foreground">
            {village.population.toLocaleString("fr-FR").replace(/\u202f/g, "\u00a0")} habitants
          </p>
        )}
      </header>

      {village.lemme ? (
        <section className="space-y-2.5">
          <h2 className="text-sm font-semibold text-muted-foreground">
            Nom{nbFormes > 1 ? "s" : ""} alsacien{nbFormes > 1 ? "s" : ""}
          </h2>
          <div className="flex flex-col gap-2.5">
            {village.lemme.variantes.map((v) => (
              <CarteVariante key={v.id} variante={v} />
            ))}
          </div>
        </section>
      ) : (
        // L'invitation plus bas porte l'appel à contribuer : un compte suffit
        // pour ajouter la forme de ce village.
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          {connecte
            ? `Personne n'a encore proposé de nom alsacien pour ${village.nom}.`
            : `Pas encore de nom alsacien validé pour ${village.nom}.`}
        </p>
      )}

      <InvitationPublique />

      <p className="text-xs text-muted-foreground">
        <Link href="/sources" className="inline-block py-2 underline underline-offset-4">
          Sources et licences
        </Link>
      </p>
    </FichePublique>
  );
}
