"use client";

import Link from "next/link";
import { BookOpen, Dices, LayoutGrid, Map, Search, ShieldCheck, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth-provider";
import { lireUrlOnglet } from "@/lib/cache-navigation";

// Nav persistante des écrans racine (Recherche/Dictionnaire/Mon espace) :
// barre d'onglets en bas sur mobile, rail vertical à gauche dès la tablette
// (`md`). Même modèle que le rail/barre d'Elsass Game (AppShell,
// src/components/app-shell.tsx côté Elsass-Game — standardisé le 29/08/2026
// dans Claude Design, projet « The Elsassisch Design Systeme » -> AppNav),
// porté ici avec les tokens et les 3 destinations propres à Dico. `actif`
// vient du même prop que AppHeader recevait déjà pour ses icônes de header ;
// seule la mise en forme change, pas la logique de destinations (inchangée
// depuis le handoff du 28/08).
//
// Overlay en position fixe (pas un sibling flex du contenu de page) : évite
// de retoucher LayoutWrapper, qui portait déjà la correction de largeur du
// 29/08 (PR #17) et n'a pas besoin d'un second changement structurel dans la
// même semaine. Chaque écran racine réserve la place via un padding
// responsive (`md:pl-20 lg:pl-56` / `pb-16 md:pb-0`) sur son propre conteneur.
//
// 4e destination conditionnelle (30/08) : réservée à role === "admin", même
// condition stricte que le middleware sur /admin/* et pas juste « connecté ».
// C'était « Arbitrage » ; c'est « Admin » depuis le 12/09/2026, l'écran
// d'arbitrage ayant disparu avec la refonte.
//
// La leçon du 02/09/2026 reste, et vaut pour tout écran d'admin à venir : une
// destination de la nav qui n'affiche pas la nav est un cul-de-sac — on y
// arrive par le rail, et le rail disparaît. Un écran en variant="stack" qui
// figure dans cette liste doit donc passer `actif` à AppHeader. Les écrans de
// TÂCHE (Signaler, Proposer un mot) restent sans nav : on ne « navigue » pas
// depuis eux, on les termine ou on les ferme.

export type OngletRacine = "recherche" | "dictionnaire" | "themes" | "carte" | "jeu" | "compte" | "admin";

type Onglet = { cle: OngletRacine; href: string; icone: LucideIcon; libelle: string };

export const ONGLETS: Onglet[] = [
  { cle: "recherche", href: "/recherche", icone: Search, libelle: "Recherche" },
  { cle: "dictionnaire", href: "/dictionnaire", icone: BookOpen, libelle: "Dictionnaire" },
  // 02/12/2026, décision de John : « Thèmes » dans le rail seulement (tablette et
  // ordinateur). Sur téléphone, la barre du bas garde ses cinq onglets : le lien
  // « Parcourir par thème » reste en haut du Dictionnaire.
  { cle: "themes", href: "/themes", icone: LayoutGrid, libelle: "Thèmes" },
  { cle: "carte", href: "/carte", icone: Map, libelle: "Carte" },
  // Le jeu « Quel village dit ça ? » (25/09/2026). Pas de nom propre : il fait
  // partie du dico, l'onglet dit seulement ce qu'on y trouve.
  { cle: "jeu", href: "/jeu", icone: Dices, libelle: "Jeu" },
  { cle: "compte", href: "/dashboard", icone: User, libelle: "Mon espace" },
];

// Réservé aux admins — même condition que le middleware sur /admin/* (rôle
// admin strict, pas juste "connecté") : un membre qui verrait cette icône se
// ferait rediriger vers /dashboard en cliquant dessus.
//
// C'était « Arbitrage » jusqu'au 12/09/2026, vers /admin/arbitrage. Cet écran
// n'existe plus : la refonte n'arbitre plus, toutes les variantes coexistent.
// La destination devient l'administration elle-même, dont les membres sont le
// premier écran.
const ONGLET_ADMIN: Onglet = {
  cle: "admin",
  href: "/admin",
  icone: ShieldCheck,
  libelle: "Admin",
};

// Destination d'un onglet : la dernière URL qu'on y avait, si on en a une.
// Cliquer « Recherche » depuis le Dictionnaire retrouve ainsi la recherche
// précédente plutôt qu'un écran vide (décision du 02/09/2026).
//
// Deux exceptions volontaires :
//   - l'onglet ACTIF garde son href nu : retaper l'onglet où l'on est déjà
//     est la façon évidente de repartir de zéro, et sans cette sortie un
//     filtre collant n'aurait aucun moyen d'être effacé ;
//   - le scroll n'est PAS restauré ici (voir useScrollMemorise) : un <Link>
//     est un push, pas un retour. Retrouver ses filtres est utile, être
//     déposé au milieu d'une liste qu'on n'a pas quittée par un retour serait
//     désorientant.
function destination(onglet: Onglet, estActif: boolean): string {
  if (estActif) return onglet.href;
  return lireUrlOnglet(onglet.cle) ?? onglet.href;
}

export function AppNavShell({ actif }: { actif: OngletRacine }) {
  const { role } = useAuth();
  const onglets = role === "admin" ? [...ONGLETS, ONGLET_ADMIN] : ONGLETS;

  return (
    <>
      {/* Rail — tablette (icônes seules) et desktop (icônes + libellés) */}
      <nav
        aria-label="Navigation"
        className="fixed bottom-0 left-0 top-[var(--hauteur-inverseur)] z-30 hidden w-20 flex-col items-center gap-1 border-r border-border bg-background py-4 md:flex lg:w-56 lg:items-stretch lg:px-4"
      >
        {onglets.map((onglet) => {
          const { cle, icone: Icone, libelle } = onglet;
          const estActif = actif === cle;
          return (
            <Link
              key={cle}
              href={destination(onglet, estActif)}
              aria-current={estActif ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors lg:px-4",
                estActif
                  ? "bg-sens-500 text-white"
                  : "text-muted-foreground hover:bg-neutre-100 hover:text-foreground"
              )}
            >
              <Icone className="h-[30px] w-[30px] shrink-0" strokeWidth={estActif ? 2.4 : 1.8} />
              <span className="hidden lg:inline">{libelle}</span>
            </Link>
          );
        })}
      </nav>

      {/* Barre d'onglets — mobile uniquement, cinq onglets au plus (16/10/2026,
          retour de John : six onglets chez un admin, trop petits). L'admin n'y
          est pas : il reste un lien dans Mon espace (/dashboard), et le rail
          le garde dès la tablette. */}
      <nav
        aria-label="Navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {/* 02/12/2026 : « themes » est hors barre (rail seulement). Sur /themes, aucun
            onglet de la barre n'était actif : le Dictionnaire, auquel la page
            appartient, le reste pour ne pas perdre le repère. */}
        {onglets.filter((o) => o.cle !== "admin" && o.cle !== "themes").map((onglet) => {
          const { cle, icone: Icone, libelle } = onglet;
          const estActif = actif === cle || (actif === "themes" && cle === "dictionnaire");
          return (
            <Link
              key={cle}
              href={destination(onglet, estActif)}
              aria-current={estActif ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium",
                estActif ? "text-sens-texte" : "text-muted-foreground"
              )}
            >
              <Icone className="h-[30px] w-[30px]" strokeWidth={estActif ? 2.4 : 1.8} />
              {libelle}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
