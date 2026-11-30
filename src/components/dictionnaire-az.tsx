"use client";

import { Suspense, startTransition, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { BadgeConfiance } from "@/components/badge-confiance";
import { useSens, useSensDepuisUrl } from "@/components/sens-provider";
import { EchecChargement } from "@/components/echec-chargement";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import {
  lettresDisponiblesAction,
  lemmesParLettreAction,
  pageDuPrefixeAction,
} from "@/app/actions/navigation";
import { formesParLettreAction, lettresFormesAction, pageDuPrefixeFormeAction } from "@/app/actions/formes";
import { THEMES } from "@/lib/themes";
import {
  FILTRES_DICO,
  LIBELLES_FILTRE_DICO,
  entreParentheses,
  themeDuFiltre,
  formeDictionnaire,
  lienForme,
  lireFiltre,
  precisionLemme,
  uniteFiltre,
  type FiltreDico,
  type FormeApercu,
} from "@/lib/dictionnaire";
import { lireSens, parametreSens, type Sens } from "@/lib/sens";
import { useListeMemorisee } from "@/hooks/use-liste-memorisee";
import { useScrollMemorise } from "@/hooks/use-scroll-memorise";
import { chargerAvecCache, cleCache, memoriserUrlOnglet, remplacerUrl } from "@/lib/cache-navigation";
import { cn } from "@/lib/utils";

// Écran 3 (Dictionnaire A-Z) + écran 11 (lettre vide) du handoff mobile.
//
// Interprétation retenue pour "tapping a letter scrolls/loads that letter's
// group" (README du handoff) : un tap CHARGE le groupe de cette lettre (une
// lettre affichée à la fois), plutôt qu'un long défilement continu A-Z avec
// scroll-to — cohérent avec `lemmesParLettreAction()` qui sert une lettre à la
// fois, et évite de charger tout le dictionnaire d'un coup à mesure qu'il
// grossit. Il y a 25 864 lemmes : le défilement continu n'était pas une option.
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

// Les deux moitiés du livre (27/09/2026, inverseur de sens) : côté français,
// une ligne est un mot et sa première forme ; côté alsacien, une forme et son
// premier sens. Les deux se ramènent ici à la même ligne affichée, pour que
// la liste, la pagination et « Aller à un mot » restent un seul écran.
interface LigneAffichee {
  cle: string;
  href: string;
  titre: string;
  precision: string;
  sousTitre: string;
  nbAutres: number;
  /** Ce qui fonde la forme montrée : jamais une forme sans son fondement. */
  fondement: FormeApercu | null;
}

interface PageAffichee {
  lignes: LigneAffichee[];
  total: number;
  page: number;
  nbPages: number;
}

async function chargerPage(sens: Sens, filtre: FiltreDico, lettre: string, page: number): Promise<PageAffichee> {
  if (sens === "als") {
    const p = await formesParLettreAction(lettre, page, filtre);
    return {
      total: p.total,
      page: p.page,
      nbPages: p.nbPages,
      lignes: p.formes.map((f) => ({
        cle: f.cle,
        href: lienForme(f.cle),
        titre: f.titre,
        precision: "",
        sousTitre: f.sens[0]?.francais ?? "",
        nbAutres: f.nbSens - 1,
        fondement: f.sens[0] ?? null,
      })),
    };
  }
  const p = await lemmesParLettreAction(lettre, page, filtre);
  return {
    total: p.total,
    page: p.page,
    nbPages: p.nbPages,
    lignes: p.lemmes.map((e) => ({
      cle: e.id,
      href: `/entree/${e.id}`,
      titre: e.francais,
      precision: precisionLemme(e),
      sousTitre: e.formes[0] ? formeDictionnaire(e.formes[0].forme) : "",
      nbAutres: e.nbFormes - 1,
      fondement: e.formes[0] ?? null,
    })),
  };
}

function urlDictionnaire(sens: Sens, filtre: FiltreDico, lettre: string, page: number | undefined, chemin: string, fixe: boolean): string {
  const params = [
    `lettre=${lettre}`,
    page ? `page=${page}` : "",
    parametreSens(sens),
    filtre === "tout" || fixe ? "" : `filtre=${filtre}`,
  ].filter(Boolean);
  return `${chemin}?${params.join("&")}`;
}

/** Le dictionnaire A-Z (30/11/2026 : sorti de sa page pour servir aussi `/themes/[slug]`).
 *  `filtreFixe` : une page de thème ne change pas de filtre, et n'affiche pas la rangée
 *  des catégories. `cheminBase` : le chemin de l'adresse qui suit l'écran. `entete` : le
 *  titre de l'écran, par défaut le dictionnaire. */
export function DictionnaireAZ({ filtreFixe, cheminBase, entete }: {
  filtreFixe?: FiltreDico;
  cheminBase?: string;
  entete?: ReactNode;
}) {
  return (
    <Suspense fallback={entete ?? <AppHeader variant="root" actif="dictionnaire" titre="Dictionnaire" />}>
      <DictionnaireContenu filtreFixe={filtreFixe} cheminBase={cheminBase} entete={entete} />
    </Suspense>
  );
}

function DictionnaireContenu({ filtreFixe, cheminBase = "/dictionnaire", entete }: {
  filtreFixe?: FiltreDico;
  cheminBase?: string;
  entete?: ReactNode;
}) {
  const searchParams = useSearchParams();
  const lettreDepuisUrl = searchParams.get("lettre");
  const pageDepuisUrl = Number(searchParams.get("page")) || 1;
  useSensDepuisUrl(searchParams.get("sens"));
  const { sens } = useSens();
  // Le filtre par catégorie (16/10/2026) : lu de l'URL une fois, puis piloté
  // par les boutons. Une valeur inconnue retombe sur « tout ».
  const [filtre, setFiltre] = useState<FiltreDico>(() => filtreFixe ?? lireFiltre(searchParams.get("filtre")));

  // L'alphabet disponible ne change qu'à une publication : il se garde plus
  // longtemps que les listes, et cesse ainsi de coûter un appel par visite.
  // Il dépend du filtre : une lettre n'existe que si elle a un mot de ce type.
  const { donnees: lettres, echec: echecLettres, rafraichir: rechargerLettres } = useListeMemorisee<string[]>({
    cle: cleCache("dictionnaire", sens, filtre, "lettres"),
    charger: () => (sens === "als" ? lettresFormesAction(filtre) : lettresDisponiblesAction(filtre)),
    fraicheurMs: 5 * 60_000,
  });
  const disponibles = useMemo(() => (lettres ? new Set(lettres) : null), [lettres]);

  // Lettre restaurée depuis l'URL au premier chargement (retour navigateur
  // depuis une fiche de mot) plutôt que toujours repartir sur la première
  // lettre disponible.
  const [lettre, setLettre] = useState<string | null>(() => lettreDepuisUrl);
  const [pageNo, setPageNo] = useState(pageDepuisUrl);

  useEffect(() => {
    if (!lettres) return;
    setLettre((actuelle) => (actuelle && lettres.includes(actuelle) ? actuelle : lettres[0] ?? null));
  }, [lettres]);

  // Retourner le livre garde la lettre (si l'autre moitié l'a) et repart de
  // la première page : la page 13 de B en français n'a aucun rapport avec la
  // page 13 de B en alsacien.
  // Un lien partagé (`?sens=als&page=3`) fait adopter son sens à l'arrivée :
  // ce n'est pas un retournement, sa page ne doit pas repartir à 1.
  const sensPrecedent = useRef(searchParams.get("sens") !== null ? lireSens(searchParams.get("sens")) : sens);
  useEffect(() => {
    if (sensPrecedent.current === sens) return;
    sensPrecedent.current = sens;
    setPageNo(1);
  }, [sens]);

  function choisirLettre(car: string) {
    setLettre(car);
    setPageNo(1);
  }

  // Changer de filtre repart de la page 1. La lettre est gardée si elle existe
  // encore pour ce filtre : c'est l'effet sur `lettres` qui le décide, quand
  // l'alphabet du nouveau filtre arrive.
  function choisirFiltre(nouveau: FiltreDico) {
    if (filtreFixe || nouveau === filtre) return;
    setFiltre(nouveau);
    setPageNo(1);
  }

  function allerPage(n: number) {
    if (!lettre) return;
    setPageNo(n);
    // Un changement de page n'est pas un retour (cf. `estRetourHistorique()`) :
    // `useScrollMemorise` ne remonte donc pas seul, et rester scrollé au
    // niveau du bouton « Suivant » cliqué en bas de liste serait désorientant.
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // Champ « Aller à un mot » (retour de John, 14/09/2026) : 12 clics pour
  // atteindre « bricoler », 30 pour « cytise ». `pageDuPrefixeAction` calcule
  // la page avec le même tri que la liste, puis `allerPage` fait le reste —
  // même mise à jour d'URL, même remontée en haut.
  const [prefixe, setPrefixe] = useState("");
  const [rechercheEnCours, setRechercheEnCours] = useState(false);

  async function allerAuPrefixe() {
    if (!lettre || !prefixe.trim() || rechercheEnCours) return;
    setRechercheEnCours(true);
    try {
      const n = sens === "als"
        ? await pageDuPrefixeFormeAction(lettre, prefixe, filtre)
        : await pageDuPrefixeAction(lettre, prefixe, filtre);
      // Pré-remplit le cache de la page cible AVANT de faire bouger `pageNo` :
      // `useListeMemorisee` relit le cache de façon SYNCHRONE pendant le
      // rendu dès que sa clé change (son `cleRef`), donc si l'entrée existe
      // déjà, la liste s'affiche immédiatement — sans dépendre de l'effet qui
      // va chercher les données, dont le redéclenchement après un `await`
      // s'est révélé intermittent à l'écran le 14/09/2026 (même avec
      // `startTransition` autour de `allerPage`, gardé ci-dessous par
      // prudence mais insuffisant seul pour fiabiliser à 100 %).
      await chargerAvecCache(cleCache("dictionnaire", sens, filtre, "lettre", lettre, String(n)), () =>
        chargerPage(sens, filtre, lettre, n),
      );
      startTransition(() => {
        allerPage(n);
        setPrefixe("");
      });
    } finally {
      setRechercheEnCours(false);
    }
  }

  const cleLettre = lettre ? cleCache("dictionnaire", sens, filtre, "lettre", lettre, String(pageNo)) : null;
  const { donnees: page, premierChargement, echec: echecPage, rafraichir: rechargerPage } = useListeMemorisee<PageAffichee>({
    cle: cleLettre,
    charger: () => chargerPage(sens, filtre, lettre as string, pageNo),
  });
  const lemmes = page?.lignes ?? [];
  const unite = uniteFiltre(filtre, sens);
  // Une revalidation en fond ne doit jamais remettre le squelette : la liste
  // reste à l'écran et se met à jour quand la réponse arrive.
  const chargement = premierChargement || (lettre !== null && page === null && !echecPage);

  useScrollMemorise(cleLettre, lemmes.length > 0);

  // L'URL suit l'écran, en un seul endroit : lettre, page et sens. Elle
  // s'écrivait auparavant au clic sur une lettre ou une page seulement, si
  // bien qu'un dictionnaire ouvert par la nav, sur sa première lettre, ne
  // portait pas son sens (`?sens=als`) dans son adresse.
  //
  // Et SEULEMENT une fois le chargement fini (27/09/2026). Next intercepte
  // `history.replaceState` : lancé dans le même rendu qu'une Server Action,
  // il la faisait abandonner, comme `router.replace` avant lui. Reproduit à
  // coup sûr par John (français, C, alsacien, A, français : A restait vide),
  // et disparu en neutralisant `replaceState` pour le test.
  useEffect(() => {
    if (!lettre || chargement || lettres === null) return;
    const url = urlDictionnaire(sens, filtre, lettre, pageNo > 1 ? pageNo : undefined, cheminBase, filtreFixe !== undefined);
    if (window.location.pathname + window.location.search === url) return;
    remplacerUrl(url);
    // La barre de nav rouvrira le dictionnaire sur cette lettre. Une page de thème
    // n'est pas le dictionnaire : elle ne le remplace pas dans la barre.
    if (filtreFixe === undefined) memoriserUrlOnglet("dictionnaire", url);
  }, [lettre, pageNo, sens, filtre, chargement, lettres]);

  return (
    <div className="flex min-h-ecran flex-col pb-16 md:pb-0 md:pl-20 lg:pl-56">
      {entete ?? <AppHeader variant="root" actif="dictionnaire" titre="Dictionnaire" />}

      <div className="border-b border-border">
        {!filtreFixe && (
          <>
            {/* Le choix d'un thème (30/11/2026) : même filtre que les catégories, donc
                il change les lettres. Une seule valeur à la fois, comme pour les types. */}
            <div className="flex items-center gap-2 px-4 pt-3">
              <select
                aria-label="Choisir un thème"
                value={themeDuFiltre(filtre) ?? ""}
                onChange={(e) => choisirFiltre(e.target.value ? (`theme:${e.target.value}` as FiltreDico) : "tout")}
                className="h-9 min-w-0 flex-1 rounded-full border border-bordure-forte bg-background px-3 text-sm font-semibold text-foreground"
              >
                <option value="">Par thème…</option>
                {THEMES.map((t) => (
                  <option key={t.slug} value={t.slug}>{t.nom}</option>
                ))}
              </select>
              <Link href="/themes" className="shrink-0 text-sm font-semibold text-sens-texte underline-offset-4 hover:underline">
                Parcourir par thème
              </Link>
            </div>

            {/* Le filtre se lit avant l'alphabet : il change les lettres. Même
                défilement horizontal que l'alphabet, sur mobile. Actif = contour
                et fond de sens, pour se distinguer des pastilles pleines. */}
            <div role="group" aria-label="Catégorie" className="flex gap-2 overflow-x-auto px-4 pb-2 pt-2">
              {FILTRES_DICO.map((f) => {
                const actif = filtre === f;
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => choisirFiltre(f)}
                    className={cn(
                      "flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-semibold transition-colors",
                      actif
                        ? "border-sens-500 bg-sens-50 text-sens-texte"
                        : "border-bordure-forte text-foreground hover:bg-neutre-50",
                    )}
                  >
                    {LIBELLES_FILTRE_DICO[f]}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className="flex gap-1.5 overflow-x-auto px-4 pb-1 pt-1">
          {ALPHABET.map((car) => {
            const dispo = disponibles?.has(car) ?? false;
            const active = lettre === car;
            return (
              <button
                key={car}
                type="button"
                disabled={!dispo}
                aria-current={active ? "true" : undefined}
                onClick={() => choisirLettre(car)}
                className={cn(
                  "flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
                  active
                    ? "bg-sens-500 text-white"
                    : dispo
                      ? "bg-neutre-100 text-muted-foreground transition-colors hover:bg-neutre-300/40"
                      : "text-neutre-300",
                )}
              >
                {car}
              </button>
            );
          })}
        </div>
      </div>

      <main className="flex-1 px-4 pb-8">
        {echecLettres ? (
          <EchecChargement onReessayer={rechargerLettres} />
        ) : echecPage ? (
          <EchecChargement onReessayer={rechargerPage} />
        ) : disponibles === null || chargement ? (
          <div className="pt-4">
            <ListSkeleton />
          </div>
        ) : !lettre || lemmes.length === 0 ? (
          <div className="flex flex-col items-center px-3 pb-2 pt-10 text-center">
            <BookOpen className="h-[30px] w-[30px] text-neutre-300" strokeWidth={1.8} />
            <p className="mt-3 text-[15px] font-bold text-foreground">
              {lettre ? `${unite.aucun} pour la lettre ${lettre}.` : `${unite.aucun} pour l'instant.`}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Le dictionnaire s&apos;enrichit des façons de dire que les membres apportent.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-baseline gap-2 pt-4 pb-2">
              <h2 className="text-[26px] font-extrabold text-foreground">{lettre}</h2>
              <span className="text-sm text-muted-foreground">
                {page && page.nbPages > 1
                  ? `${page.total.toLocaleString("fr-FR").replace(/\u202f/g, "\u00a0")} ${unite.pl}, page ${page.page} sur ${page.nbPages}`
                  : `${lemmes.length} ${lemmes.length > 1 ? unite.pl : unite.un}`}
              </span>
            </div>

            {page && page.nbPages > 1 && (
              <>
                <ChampAllerAuMot
                  placeholder={sens === "als" ? "Aller à un mot alsacien…" : "Aller à un mot…"}
                  valeur={prefixe}
                  onChange={setPrefixe}
                  onValider={allerAuPrefixe}
                  disabled={rechercheEnCours}
                />
                <ControlesPagination page={page.page} nbPages={page.nbPages} onPage={allerPage} />
              </>
            )}

            <div className="flex flex-col">
              {lemmes.map((e, i) => (
                <Link
                  key={e.cle}
                  href={e.href}
                  className={
                    i < lemmes.length - 1
                      ? "flex items-center justify-between gap-3 border-b border-border py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                      : "flex items-center justify-between gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  }
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-base font-semibold text-foreground">
                      {e.titre}
                      {e.precision && (
                        <span className="font-normal text-muted-foreground"> {entreParentheses(e.precision)}</span>
                      )}
                    </div>
                    <div className="truncate text-sm text-muted-foreground">
                      {/* Le détail se lit sur la fiche ; ici la première forme
                          (ou le premier sens, côté alsacien) suffit à
                          reconnaître l'entrée, et son badge dit ce qui la
                          fonde. Jamais une forme sans son fondement. */}
                      {e.sousTitre}
                      {e.nbAutres > 0 && (
                        <span className="text-muted-foreground"> +{e.nbAutres}</span>
                      )}
                    </div>
                  </div>
                  {e.fondement && (
                    <BadgeConfiance
                      nbSources={e.fondement.nbSources}
                      nbVillages={e.fondement.nbVillages}
                    />
                  )}
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-neutre-300" strokeWidth={2.4} />
                </Link>
              ))}
            </div>

            {page && page.nbPages > 1 && (
              <ControlesPagination page={page.page} nbPages={page.nbPages} onPage={allerPage} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// Répétés en haut et en bas de la liste (retour de John, 14/09/2026) : en
// haut pour changer de page sans redescendre après un clic sur une lettre, en
// bas pour tourner la page sans remonter après avoir lu jusqu'au dernier mot.
function ControlesPagination({
  page,
  nbPages,
  onPage,
}: {
  page: number;
  nbPages: number;
  onPage: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-2.5">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        className="flex h-9 items-center gap-1 rounded-full border border-bordure-forte px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-neutre-50 disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
        Précédent
      </button>
      <span className="text-sm font-medium text-muted-foreground">
        {page} / {nbPages}
      </span>
      <button
        type="button"
        disabled={page >= nbPages}
        onClick={() => onPage(page + 1)}
        className="flex h-9 items-center gap-1 rounded-full border border-bordure-forte px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-neutre-50 disabled:pointer-events-none disabled:opacity-40"
      >
        Suivant
        <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
      </button>
    </div>
  );
}

function ChampAllerAuMot({
  placeholder,
  valeur,
  onChange,
  onValider,
  disabled,
}: {
  placeholder: string;
  valeur: string;
  onChange: (v: string) => void;
  onValider: () => void;
  disabled: boolean;
}) {
  return (
    <form
      onSubmit={(evt) => {
        evt.preventDefault();
        onValider();
      }}
      className="flex items-center gap-2 pt-1 pb-2.5"
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutre-300" strokeWidth={2.4} />
        <input
          type="text"
          value={valeur}
          onChange={(evt) => onChange(evt.target.value)}
          aria-label={placeholder.replace("…", "")}
          placeholder={placeholder}
          className="h-10 w-full rounded-full border border-bordure-forte bg-background pl-9 pr-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <button
        type="submit"
        disabled={disabled || !valeur.trim()}
        className="flex h-10 shrink-0 items-center rounded-full bg-sens-500 px-4 text-sm font-semibold text-white transition-colors disabled:pointer-events-none disabled:opacity-40"
      >
        Aller
      </button>
    </form>
  );
}
