import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CarteVariante } from "@/components/carte-variante";
import { DonneesStructurees } from "@/components/donnees-structurees";
import { FichePublique, InvitationPublique } from "@/components/fiche-publique";
import { estConnecte } from "@/lib/session-serveur";
import { chargerLemmeDetaille, slugsPrenomsAttestes } from "@/lib/lemmes";
import { ENSEMBLE_DICO, URL_PRODUCTION } from "@/lib/site";

// Fiche publique d'un prénom (doc 20, étape 3) — même contenu que la fiche
// authentifiée /entree/[id] (CarteVariante), mais accessible sans compte et
// générée statiquement : contrairement aux villages, il n'existe pas de
// prénom « sans forme attestée », chaque lemme prénom naît d'une attestation.

export async function generateStaticParams() {
  const slugs = await slugsPrenomsAttestes();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lemme = await chargerLemmeDetaille({ slug });
  if (!lemme || lemme.type !== "prenom") return {};

  const formes = lemme.variantes.map((v) => v.forme);
  const premiereForme = formes[0];
  return {
    title: `${lemme.francais}${premiereForme ? ` (${premiereForme})` : ""} · Elsass Dico`,
    description: premiereForme
      ? `Le prénom ${lemme.francais} en alsacien : ${formes.slice(0, 3).join(", ")}. Chaque façon de dire avec ses sources et ses villages.`
      : `Le prénom ${lemme.francais} dans Elsass Dico.`,
  };
}

export default async function PrenomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Sans compte : formes publiques seulement. Un membre connecté voit le dictionnaire.
  const connecte = await estConnecte();
  const lemme = await chargerLemmeDetaille({ slug }, { dictionnaire: connecte, auteurs: true });
  if (!lemme || lemme.type !== "prenom") notFound();

  return (
    <FichePublique className="space-y-6">
      {/* Sans compte seulement, comme sur la fiche d'un village. */}
      {!connecte && (
        <DonneesStructurees
          donnees={{
            "@context": "https://schema.org",
            "@type": "DefinedTerm",
            name: lemme.francais,
            alternateName: lemme.variantes.map((v) => v.forme),
            description: `Le prénom ${lemme.francais} en alsacien.`,
            url: `${URL_PRODUCTION}/prenom/${slug}`,
            inDefinedTermSet: ENSEMBLE_DICO,
          }}
        />
      )}
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Prénom</p>
        <h1 className="text-2xl font-bold text-foreground">{lemme.francais}</h1>
      </header>

      <section className="space-y-2.5">
        <div className="flex flex-col gap-2.5">
          {lemme.variantes.map((v) => (
            <CarteVariante key={v.id} variante={v} />
          ))}
        </div>
      </section>

      <InvitationPublique />

      <p className="text-xs text-muted-foreground">
        <Link href="/sources" className="inline-block py-2 underline underline-offset-4">
          Sources et licences
        </Link>
      </p>
    </FichePublique>
  );
}
