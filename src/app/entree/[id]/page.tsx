import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { BoutonChezMoi } from "@/components/contribution/bouton-chez-moi";
import { BoutonContribuer } from "@/components/contribution/bouton-contribuer";
import { CarteVariante } from "@/components/carte-variante";
import { LienCarte } from "@/components/lien-carte";
import { BoutonPasLeBonTheme } from "@/components/bouton-theme";
import { chargerLemme } from "@/app/actions/recherche";
import { LIBELLES_DEPARTEMENT, LIBELLES_TYPE_TERME } from "@/lib/dictionnaire";
import { RangeeActions } from "./actions-row";
import { EditerVariante } from "./editer-variante";

// Écran 2 du handoff mobile : header racine avec chevron retour (l'onglet
// « recherche » reste actif, cf. app-header.tsx) plutôt qu'un header empilé —
// fidèle au mockup, qui garde les icônes de nav visibles sur cet écran.
//
// Refondu le 12/09/2026. Ce qui disparaît, et qui n'était pas décoratif : la
// COURONNE « Canonique ». Il n'y a plus de forme canonique — « Premier est Roi »
// et l'index 0 du tableau `traductions` ont été abandonnés le 11/09. Toutes les
// variantes coexistent, et l'ordre d'affichage ne dit rien d'autre que « celle-ci
// a le plus de témoins ». Distinguer visuellement la première reviendrait à
// réintroduire l'arbitrage dans la mise en page.
//
// Ce qui apparaît à la place : pour chaque forme, SES témoins — les sources
// écrites qui l'écrivent et les villages qui la revendiquent, dans deux blocs
// distincts. La traçabilité descend de l'entrée à la forme, ce qui était le
// défaut structurel trouvé en production le 08/09 : le badge d'une entrée
// annonçait « 2 sources » devant une forme qu'une seule écrivait.
export default async function EntreePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lemme = await chargerLemme(id);

  if (!lemme) notFound();

  return (
    <div className="flex min-h-ecran flex-col pb-16 md:pb-0 md:pl-20 lg:pl-56">
      <AppHeader variant="root" actif="recherche" backHref />

      <main className="flex-1 px-4 pt-[18px] pb-8">
        <h1 className="text-[32px] font-extrabold leading-[1.1] text-foreground">
          {lemme.francais}
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>{lemme.contexte || (LIBELLES_TYPE_TERME[lemme.type] ?? lemme.type)}</span>
          {lemme.commune && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" strokeWidth={2} />
              {LIBELLES_DEPARTEMENT[lemme.commune.departement] ?? lemme.commune.departement}
            </span>
          )}
        </div>

        {/* Les thèmes du mot (30/11/2026) : chacun mène à sa liste de A à Z, et se signale
            à côté si le mot n'y est pas à sa place. */}
        {lemme.themes.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1.5">
            {lemme.themes.map((t) => (
              <li key={t.slug} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="text-muted-foreground">Thème :</span>
                <Link href={`/themes/${t.slug}`} className="font-semibold text-sens-texte underline-offset-4 hover:underline">
                  {t.nom}
                </Link>
                <BoutonPasLeBonTheme lemmeId={lemme.id} themeSlug={t.slug} />
              </li>
            ))}
          </ul>
        )}

        {/* Les deux gestes sous le titre (revue du 28/09/2026) : en bas de la
            liste, « Ça se dit autrement chez moi ? » arrivait après quatre
            écrans de téléphone sur « bonjour ». */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <BoutonContribuer
            depart={{ type: "mot", lemme: { id: lemme.id, francais: lemme.francais } }}
            variante="plein"
            className="h-9"
          />
          <LienCarte href={`/carte?mot=${lemme.id}&titre=${encodeURIComponent(lemme.francais)}`} />
        </div>

        <p className="mt-5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {lemme.variantes.length > 1
            ? `${lemme.variantes.length} façons de le dire`
            : "1 façon de le dire"}
        </p>

        {/* Une fois pour toute la fiche, plutôt que sous chaque forme. */}
        {lemme.variantes.length > 0 && lemme.variantes.every((v) => v.nbVillages === 0) && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            Aucun village n&apos;est encore indiqué pour ce mot.{" "}
            {lemme.variantes.length > 1
              ? <>Si on dit l&apos;une de ces façons chez toi, touche « Chez moi aussi ».</>
              : <>Si on le dit comme ça chez toi, touche « Chez moi aussi ».</>}
          </p>
        )}

        <div className="mt-2.5 flex flex-col gap-2.5">
          {lemme.variantes.map((v) => (
            <CarteVariante
              key={v.id}
              variante={v}
              accessoire={
                <div className="flex flex-wrap items-center gap-3">
                  <BoutonChezMoi varianteId={v.id} monVote={v.monVote} />
                  {v.modifiable && (
                    <EditerVariante varianteId={v.id} forme={v.forme} article={v.article} formeSansArticle={v.formeSansArticle} />
                  )}
                </div>
              }
            />
          ))}
        </div>

        {/* Redit en bas quand la liste est longue : qui a tout lu sans trouver
            sa forme n'a pas à remonter. */}
        {lemme.variantes.length > 2 && (
          <BoutonContribuer depart={{ type: "mot", lemme: { id: lemme.id, francais: lemme.francais } }} className="mt-5" />
        )}

        <RangeeActions entreeId={lemme.id} premiereForme={lemme.variantes[0]?.forme ?? ""} />
      </main>
    </div>
  );
}
