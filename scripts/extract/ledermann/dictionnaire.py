#!/usr/bin/env python3
"""Parseur du dictionnaire thématique de Richard Ledermann — source ledermann.

Lit data/raw/ledermann/<page>.html (JAMAIS le réseau) et produit
data/attestations/ledermann__dictionnaire.jsonl.

STRUCTURE DE LA PAGE (constatée sur le brut, jamais déduite)
------------------------------------------------------------
Des blocs <div class="cb-text"> positionnés en absolu. Dans un bloc, chaque
ligne est un <div class="ns-normal"> ; les lignes vont par trois :
français, alsacien, allemand. Un mot peut être coupé entre plusieurs <span>
(« l » + « a cervelle » = « la cervelle ») : on concatène sans séparateur.

RÈGLES APPLIQUÉES (validées par l'Orchestrateur)
------------------------------------------------
- Bandeaux du site et légendes nommées : bloc exclu, listé dans exclus.txt.
- Un bloc d'une ou deux lignes ne peut pas être un triplet : c'est une légende
  de photo, bloc exclu, listé dans exclus.txt (raison « légende de photo »).
- « photos R. Ledermann » en dernière ligne d'un bloc : cette ligne est retirée
  avant le comptage, listée dans retirees.txt. Seulement celle-là.
- Un bloc dont le nombre de lignes n'est pas un multiple de 3 est omis EN ENTIER
  (un décalage apparierait un français avec l'alsacien d'un autre mot). Il va dans
  decalages.txt : référence, nombre de lignes, rang du premier écart, les trois
  lignes autour. Le rang vient d'une heuristique de mots-outils : il ne sert qu'à
  relire, jamais à parser. Le début du bloc avant l'écart n'est pas écrit.
- Garde de l'article : un bloc dont un français commence par « d' », « d’ », « d'r »,
  « 's », « ’s », « dr », « der », « die » ou « das », suivi d'un espace, est déclaré
  décalé même si son compte est multiple de 3 : omis EN ENTIER, listé dans
  decalages.txt avec la raison « français à article alsacien ou allemand ». Garde
  seulement pour omettre, jamais pour réparer.
- Tabulations retirées, espaces multiples réduits à un, bords coupés. Rien d'autre.
- L'allemand n'est pas repris.
- Code 67 ou 68 en fin d'élément, dans l'alsacien : si l'alsacien contient
  des virgules, chaque élément devient une attestation ; un élément porteur du
  code prend la région (67 = bas_rhin, 68 = haut_rhin) et le code est retiré ;
  un élément sans code n'a aucune région. Sans code, l'alsacien reste entier.
  graphie_origine garde toujours la ligne complète avec ses codes.
- Parenthèse finale ne contenant que des chiffres au français : retirée
  (comme une ponctuation), listée dans parentheses.txt. graphie_origine la garde.
- Type : expression si le français finit par . ? ! ou … ET compte au moins 3
  mots, sinon mot (même règle que OLCA).
- Doublons (français, alsacien, contexte) : une seule attestation, « gardé =
  fusionné » dans doublons.txt.
- region : absente hors code 67/68 ; contexte = "".

FORMATS DE LA SECONDE PASSE (02/12/2026)
---------------------------------------
- Pages GRAS (PAGES_GRAS) : chaque ligne est un <div style="text-align:JUSTIFY">.
  Triplet = français en gras, alsacien en romain, allemand en italique. Le triplet
  vient du style, jamais du rang. Ligne sans ce motif : hors-motif.txt, jamais
  réparée. Glose « - » dans le français ou glose allemande dans l'alsacien : omis
  et listé dans decalages.txt. Référence = fichier#L<ligne>.<indice de la ligne
  styled> (le brut est minifié, plusieurs entrées partagent un numéro de ligne).
- Pages HORS (PAGES_HORS) : pages qui ne sont pas des triplets, omises en entier,
  avec la raison, dans pages-hors-triplets.txt. Jamais lues.
- Toutes les autres pages : format ns-normal ci-dessus (rang de 3 par bloc).
- TROISIÈME PASSE (05/12/2026) : holz et veh-watter-famelie sont lues en divs
  ns-normal (gras = alsacien, romain = français, PAGES_NS). Les lieux non
  rapprochés (lieux-non-rapproches.txt) sont chargés en mot ou expression
  (LIEUX_NON_CHARGES). Coupes, retraits de point et écarts de la relecture :
  tables par référence (NS_COUPES, NS_POINT_RETIRE, NS_ECARTEES, LIEUX_NON_ECARTES).

REJOUABILITÉ
------------
Deux exécutions successives sur le même brut produisent un JSONL identique.
"""
import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
RAW = REPO / "data" / "raw" / "ledermann"
OUT = REPO / "data" / "attestations" / "ledermann__dictionnaire.jsonl"
OUT_DOU = RAW / "doublons.txt"
OUT_OMIS = RAW / "omis.txt"
OUT_EXCL = RAW / "exclus.txt"
OUT_CODES = RAW / "codes.txt"
OUT_PARENS = RAW / "parentheses.txt"
OUT_BR = RAW / "br.txt"
OUT_DECAL = RAW / "decalages.txt"
OUT_RETIRE = RAW / "retirees.txt"
OUT_HORS_MOTIF = RAW / "hors-motif.txt"
OUT_PAGES = RAW / "pages-hors-triplets.txt"
OUT_ARTICLE = RAW / "article.txt"
OUT_LIEUX_NON = RAW / "lieux-non-rapproches.txt"

SOURCE_CODE = "ledermann"
MIN_MOTS_PHRASE = 3
PHRASE = re.compile(r"[.?!…]\s*$")
CODE = re.compile(r"\s(67|68)$")
PARENS_CHIFFRES = re.compile(r"\s*\((\d+)\)\s*$")

# Bandeaux et légendes du site, hors dictionnaire (liste validée par l'Orchestrateur).
BANDEAUX = {
    "Cercle Emile Storck",
    "Emile Storck",
    "Retour au sommaire",
    "Editer votre texte ici",
}
LEGENDE = re.compile(
    r"^(photos R Ledermann|glossaire E Storck|École Émile Storck|Daniel Muringer sìngt Storck"
    r"|fenaison années 50 à Guebwiller)"
)

# Légende de photo en fin de bloc, retirée ligne à ligne (seule légende ainsi traitée).
LEGENDE_FIN = re.compile(r"^(ph\.|photos)\s*R\.?\s*Ledermann$", re.IGNORECASE)

# Heuristique de mots-outils pour repérer le premier écart d'un bloc décalé.
# Elle ne sert qu'à relire decalages.txt, jamais au parsing.
MOTS_DE = re.compile(
    r"^(der|die|das|den|dem|des|ein|eine|einen|und|mit|oder|zum|zur|im|am|vom|von|auch|nicht|sich|bei|in|auf|für)\b"
    r"|\b(der|die|das|den|dem|und|mit|oder|zum|zur|vom|eine|einen)\b", re.IGNORECASE)
MOTS_FR = re.compile(
    r"^(le|la|les|l'|l’|un|une|du|au|aux)\b|^(le|la|les|l'|l’|un|une)\s|\b(et|avec|ou|de la|du)\b",
    re.IGNORECASE)

VOID = {"br", "img", "hr", "meta", "link", "input", "source", "wbr"}

# Seconde passe (02/12/2026). Deux formats de plus, mêmes règles que le reste :
# - GRAS : français en gras, alsacien en romain, allemand en italique, chacun dans
#   son <div style="text-align:JUSTIFY">. Triplets reconnus au style, jamais au rang.
# - HORS : pages qui ne sont pas des triplets (paires alsacien / français, tableaux,
#   proverbes, toponymes en paires). Omises en entier et listées, jamais lues.
PAGES_GRAS = {
    "dico-p.-2.html",
    "dico-p.-3.html",
    "dico-p.-4.html",
    "les-animaux-sauvages-gibier-oiseaux-poissons-et-insectes-exotiques.html",
}
PAGES_HORS = {
    "dictionnaire.html": "mise en forme mixte : 125 lignes en bloc (rang décalé) et 243 lignes sans gras au français, pas de triplets fiables",
    "zahle.html": "tableau de nombres (1 à 9, paires de graphies), pas un triplet ni une paire",
    "noms-d-oiseaux.html": "menu de navigation, pas des paires",
    "specialites-alsaciennes.html": "définitions (gras sur le mot, puis explication), pas des paires",
    "dictons-proverbes-legendes.html": "proverbes et légendes en prose, pas un triplet",
    "dictionnaire-toponymique.html": "dictionnaire toponymique du Florival, hors périmètre de la seconde passe",
    "p.2-traductions.html": "traductions en paires, hors triplets",
    "p.3-val-des-nonnes.html": "textes en paires, hors triplets",
    "p.4-temoignages.html": "témoignages en prose, hors triplets",
    "p.5-le-bonheur-alsacien.html": "texte en prose, hors triplets",
}

# Garde de contenu du format gras : un tiret de glose dans le français ou une
# glose allemande dans l'alsacien trahit une entrée qui ne tient pas en triplet.
GLOSE_FR = " - "
GLOSE_DE = re.compile(r" - (der|die|das|den|dem|d['’]r|dr)", re.IGNORECASE)


class Noeud:
    __slots__ = ("tag", "cls", "kids", "texte", "ligne", "br")

    def __init__(self, tag, cls, ligne):
        self.tag, self.cls, self.ligne = tag, cls, ligne
        self.kids, self.texte, self.br = [], [], 0


class Arbre(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile, self.racines = [], []

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            if tag == "br" and self.pile:
                self.pile[-1].br += 1
            return
        a = dict(attrs)
        n = Noeud(tag, (a.get("class") or "").split(), self.getpos()[0])
        (self.pile[-1].kids if self.pile else self.racines).append(n)
        self.pile.append(n)

    def handle_endtag(self, tag):
        for i in range(len(self.pile) - 1, -1, -1):
            if self.pile[i].tag == tag:
                del self.pile[i:]
                break

    def handle_data(self, d):
        if self.pile:
            self.pile[-1].texte.append(d)


def texte_de(n):
    return "".join(n.texte + [texte_de(k) for k in n.kids])


def blocs_texte(racines):
    """Tous les éléments cb-text, dans l'ordre du document."""
    out = []

    def rec(n):
        if "cb-text" in n.cls:
            out.append(n)
        for k in n.kids:
            rec(k)

    for r in racines:
        rec(r)
    return out


def paragraphes(bloc):
    """Les div ns-normal du bloc, sans imbriquer un ns-normal dans un autre."""
    out = []

    def rec(n):
        for k in n.kids:
            if "ns-normal" in k.cls:
                out.append(k)
            else:
                rec(k)

    rec(bloc)
    return out


def nettoyer(brut):
    """Tabulations retirées, espaces multiples réduits à un, bords coupés."""
    t = brut.replace("\t", "")
    t = re.sub(r" {2,}", " ", t)
    return t.strip()


def forme(francais, alsacien, region, graphie_fr, ligne_complete, ref):
    e = {
        "source_code": SOURCE_CODE,
        "francais": francais,
        "alsacien": alsacien,
        "graphie_origine": f"{graphie_fr}  {ligne_complete}",
        "type": "expression" if PHRASE.search(francais) and len(francais.split()) >= MIN_MOTS_PHRASE else "mot",
        "contexte": "",
        "reference": ref,
    }
    if region:
        e["region"] = region
    return e


# Article rejeté après le nom dans le brut (« compte, le ») : remis en ordre naturel.
# Seulement pour le suffixe exact « , le », « , la », « , les » ou « , l' ». Le reste
# du français, et l'alsacien, ne change pas.
ARTICLE_FIN = re.compile(r"^(.+), (le|la|les|l')$")
ARTICLE_TRACE = re.compile(r",\s*(le|la|les|l')", re.IGNORECASE)


def inverser_article(fr, ref, rapport):
    m = ARTICLE_FIN.match(fr)
    if m and "," not in m.group(1) and m.group(1).strip():
        art, reste = m.group(2), m.group(1).strip()
        nouveau = f"{art}{reste}" if art == "l'" else f"{art} {reste}"
        rapport["article"].append(f"{ref} : « {fr} » → « {nouveau} »")
        return nouveau
    if ARTICLE_TRACE.search(fr):
        rapport["article_non"].append(f"{ref} : « {fr} » laissé tel quel (article hors suffixe exact)")
    return fr


def emettre(fr, als, ref, rapport):
    """Une ou plusieurs attestations pour un triplet ; un code 67/68 sépare les formes."""
    francais = fr
    m = PARENS_CHIFFRES.search(francais)
    if m:
        rapport["parentheses"].append(f"{ref} : « {francais} » → « {francais[:m.start()]} »")
        francais = francais[:m.start()]
    francais = inverser_article(francais.strip(), ref, rapport)
    if not CODE.search(" " + als):
        return [forme(francais, als, None, fr, als, ref)]
    sorties = []
    for elem in [e.strip() for e in als.split(",")]:
        if not elem:
            continue
        c = CODE.search(" " + elem)
        if c:
            code = c.group(1)
            propre = elem[: len(elem) - len(code)].rstrip()
            region = "bas_rhin" if code == "67" else "haut_rhin"
            rapport["codes"].append(f"{ref} : {elem!r} → {propre!r} ({region})")
            sorties.append(forme(francais, propre, region, fr, als, ref))
        else:
            sorties.append(forme(francais, elem, None, fr, als, ref))
    return sorties


def classe(s):
    """DE, FR ou ? selon les mots-outils ; heuristique, à relire seulement."""
    de, fr = bool(MOTS_DE.search(s)), bool(MOTS_FR.search(s))
    if de and not fr:
        return "DE"
    if fr and not de:
        return "FR"
    return "?"


def premier_ecart(textes):
    """Index (0-based) de la première ligne hors de son rang, selon l'heuristique."""
    for i, s in enumerate(textes):
        c = classe(s)
        if (c == "DE" and i % 3 != 2) or (c == "FR" and i % 3 != 0):
            return i
    return None


# Article alsacien ou allemand en tête d'un français : signe d'un décalage (voir lire_page).
# L'espace après le préfixe écarte « derrière », « droite », « dresser », « d'accord ».
GARDE_ARTICLE = re.compile(r"^(d['’]r?|['’]s|dr|der|die|das)\s", re.IGNORECASE)


def garde_article(ref_bloc, textes, i):
    """Une ligne de decalages.txt pour un bloc omis par la garde de l'article."""
    autour = [k for k in range(i - 1, i + 2) if 0 <= k < len(textes)]
    return (f"{ref_bloc} : {len(textes)} lignes, rang {i + 1}, "
            f"raison « français à article alsacien ou allemand », omis en entier | "
            + " | ".join(f"[{k + 1}] {textes[k]}" for k in autour))


def decalage(ref_bloc, textes):
    """Une ligne de decalages.txt : référence, nombre de lignes, rang, trois lignes autour."""
    i = premier_ecart(textes)
    if i is None:
        return f"{ref_bloc} : {len(textes)} lignes, rang du premier écart non détecté"
    autour = [k for k in range(i - 1, i + 2) if 0 <= k < len(textes)]
    return (f"{ref_bloc} : {len(textes)} lignes, rang du premier écart {i + 1} "
            f"(heuristique, à relire seulement) | "
            + " | ".join(f"[{k + 1}] {textes[k]}" for k in autour))


class Gras(HTMLParser):
    """Lignes <div style="text-align:JUSTIFY"> : texte, gras, italique, ligne du brut."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile, self.lignes = [], []
        self.cur = None

    def handle_starttag(self, tag, attrs):
        if tag == "div" and "justify" in (dict(attrs).get("style") or "").replace(" ", "").lower():
            self.cur = {"txt": [], "b": 0, "i": 0, "ligne": self.getpos()[0]}
            self.pile.append(("div", self.cur))
            return
        if self.cur is not None and tag in ("b", "strong"):
            self.cur["b"] += 1
        if self.cur is not None and tag in ("i", "em"):
            self.cur["i"] += 1
        if tag not in VOID:
            self.pile.append((tag, None))

    def handle_endtag(self, tag):
        for k in range(len(self.pile) - 1, -1, -1):
            if self.pile[k][0] == tag:
                kind, c = self.pile[k]
                del self.pile[k:]
                if kind == "div" and c is not None:
                    t = re.sub(r"\s+", " ", "".join(c["txt"]).replace("\xa0", " ")).strip()
                    if t:
                        self.lignes.append((t, c["b"] > 0, c["i"] > 0, c["ligne"]))
                    self.cur = None
                return

    def handle_data(self, d):
        if self.cur is not None:
            self.cur["txt"].append(d)


def triplets_gras(lignes, nom, rapport):
    """Triplets français gras / alsacien romain / allemand italique, lus au style.

    Une ligne qui ne tient pas le motif (ni français gras suivi d'un alsacien romain
    et d'un allemand italique) est listée dans hors-motif.txt, jamais réparée.
    Une lettre de section (« E », gras) est sautée. Le triplet vient du style,
    pas du rang : un décalage ne peut pas apparier deux lignes d'entrées différentes.
    """
    i, n = 0, len(lignes)
    while i < n:
        t, gras, ital, ln = lignes[i]
        # Le brut est une ligne minifiée : plusieurs entrées partagent un numéro de ligne.
        # L'indice de la ligne styled rend la référence unique et rejouable.
        ref = f"{nom}#L{ln}.{i}"
        if gras and not ital and re.fullmatch(r"[A-ZÀ-ÖØ-Ý]", t):
            i += 1
            continue
        if i + 2 < n and gras and not ital:
            als = lignes[i + 1]
            de = lignes[i + 2]
            if not als[1] and not als[2] and de[2] and not de[1]:
                rapport["gras_lignes"] += 1
                garde = GARDE_ARTICLE.match(t)
                if GLOSE_FR in t:
                    rapport["decalages"].append(f"{ref} : « {t} » omis, tiret de glose dans le français")
                elif garde:
                    rapport["decalages"].append(f"{ref} : « {t} » omis, français à article alsacien ou allemand")
                elif GLOSE_DE.search(als[0]):
                    rapport["decalages"].append(f"{ref} : « {als[0]} » omis, glose allemande dans l'alsacien")
                else:
                    rapport["triplets"] += 1
                    entrees_triplet = emettre(t, als[0], ref, rapport)
                    rapport.setdefault("sortie", []).extend(entrees_triplet)
                i += 3
                continue
        rapport["hors_motif"].append(f"{ref} : {t}")
        i += 1


def lire_page_gras(chemin, rapport):
    p = Gras()
    p.feed(chemin.read_text(encoding="utf-8", errors="replace"))
    lignes = p.lignes
    rapport["sortie"] = []
    triplets_gras(lignes, chemin.name, rapport)
    return rapport.pop("sortie")




# Pages en paires (seconde passe, 02/12/2026) : proverbes, listes de graphies.
# Chaque paragraphe est une paire : alsacien en gras, français en romain, dans un
# même <div class="ns-normal">. Lu au style, jamais au rang. Une page dont une
# seule ligne ne tient pas le motif est omise EN ENTIER (alternance irrégulière),
# et listée dans pages-hors-triplets.txt avec la ligne fautive.
PAGES_PAIRES = {
    "p.2.html": "proverbe",
    "p.3.html": "proverbe",
    "p.4.html": "proverbe",
    "p.5.html": "proverbe",
}


class Paires(HTMLParser):
    """Paragraphes ns-normal : segments (texte, gras) dans l'ordre du brut."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile, self.out, self.cur, self.gras = [], [], None, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        st = (a.get("style") or "").replace(" ", "").lower()
        if tag == "div":
            c = None
            if "ns-normal" in (a.get("class") or "").split():
                c = {"runs": [], "ligne": self.getpos()[0]}
                self.cur = c
            self.pile.append(("div", c))
            return
        if tag == "br" and self.cur is not None:
            self.cur["runs"].append(("\n", False))
            return
        if tag in VOID:
            return
        g = tag in ("b", "strong") or "font-weight:bold" in st or "font-weight:700" in st
        self.pile.append((tag, g))
        if g:
            self.gras += 1

    def handle_endtag(self, tag):
        for k in range(len(self.pile) - 1, -1, -1):
            if self.pile[k][0] == tag:
                kind, c = self.pile[k]
                del self.pile[k:]
                if kind == "div":
                    if c is not None:
                        self.out.append((c["ligne"], c["runs"]))
                        self.cur = None
                elif c:
                    self.gras -= 1
                return

    def handle_data(self, d):
        if self.cur is not None and d:
            self.cur["runs"].append((d.replace("\xa0", " "), self.gras > 0))


def segments_paire(runs):
    """Segments contigus de même style. Un run d'espaces seul ne coupe pas un segment."""
    segs = []
    for t, g in runs:
        if not t.strip():
            if segs:
                segs[-1] = (segs[-1][0] + t, segs[-1][1])
            continue
        if segs and segs[-1][1] == g:
            segs[-1] = (segs[-1][0] + t, g)
        else:
            segs.append((t, g))
    return [(re.sub(r"\s+", " ", t), g) for t, g in segs if re.sub(r"\s+", " ", t).strip()]


def lire_page_paires(chemin, nom, type_fixe, rapport):
    p = Paires()
    p.feed(chemin.read_text(encoding="utf-8", errors="replace"))
    entrees = []
    commence = False
    for ln, runs in p.out:
        segs = segments_paire(runs)
        if not segs:
            continue
        texte = "".join(t for t, _ in segs).strip()
        ref = f"{nom}#L{ln}"
        tout_gras = all(g for _, g in segs)
        # En-tête de section : une seule lettre en gras (A, B, C…).
        if tout_gras and re.fullmatch(r"[A-ZÀ-ÖØ-Ý]", texte):
            commence = True
            continue
        # Titres du site avant le premier vrai paragraphe : tout en gras, court.
        if not commence and tout_gras and len(texte.split()) <= 4:
            rapport["pages_hors"].append(f"{ref} : titre « {texte} » (entête, non lu)")
            continue
        motif = (len(segs) >= 2 and segs[0][1] and all(g is False for _, g in segs[1:]))
        commence = True
        als = "".join(t for t, g in segs if g).strip().rstrip(",;").strip()
        fr = "".join(t for t, g in segs if not g).strip()
        # Un point en tête du français est la fin de la phrase alsacienne : il y reste.
        m = re.match(r"^([.!?…])\s*", fr)
        if m:
            als, fr = als + m.group(1), fr[m.end():]
        fr = fr.lstrip(",;: ").strip()
        # Une coupure au milieu d'un mot (gras « i », romain « l ») : irrégulière.
        coupe = any(
            g and not segs[k + 1][1] and segs[k][0][-1:].isalnum() and segs[k + 1][0][:1].isalnum()
            for k, (_, g) in enumerate(segs[:-1])
        )
        if coupe or not motif or not als or not fr:
            rapport.setdefault("alternance", []).append(f"{ref} : « {texte[:120]} » ne tient pas le motif gras / romain")
            continue
        rapport["triplets"] += 1
        for e in emettre(fr, als, ref, rapport):
            # Type : un seul mot en français = « mot » ; une phrase qui finit par
            # . ! ? ou … = « proverbe » ; plusieurs mots sans ponctuation finale =
            # « expression ».
            if len(e["francais"].split()) == 1:
                e["type"] = "mot"
            elif re.search(r"[.!?…]$", e["francais"]):
                e["type"] = "proverbe"
            else:
                e["type"] = "expression"
            e["graphie_origine"] = texte
            entrees.append(e)
    for ligne in rapport.pop("alternance", []):
        rapport["pages_hors"].append(f"{ligne}, paragraphe omis")
    return entrees


# Troisième passe (05/12/2026) : holz et veh-watter-famelie, pages en divs ns-normal.
# Une div = une entrée : le gras en tête est l'alsacien, le romain qui suit le
# français. Lue au gras, jamais au rang. Le français se coupe à la première fin de
# phrase ; les coupes, retraits de point et écarts de la relecture de l'Orchestrateur
# (05/12) sont dans les tables ci-dessous, PAR RÉFÉRENCE. Une référence de table qui
# n'est jamais rencontrée arrête le script (assertion en fin de main()).
PAGES_NS = {"holz.html", "veh-watter-famelie.html"}
NS_TITRES = {"Rund um's Holz", "'s liawe Veh, nos amis les animaux", "Rund um's Watter", "d' Fàmelie"}
NS_BANDEAUX = {"Cercle Emile Storck", "Emile Storck Kreis", "Guebwiller", "Emile Storck"}
NS_ECARTEES = {
    "veh-watter-famelie.html#L154.9": "même alsacien que veh-watter-famelie.html#L154.19, qui porte le français propre",
    "veh-watter-famelie.html#L154.64": "alsacien tronqué dans la source",
    "veh-watter-famelie.html#L154.70": "« nègres » dans le français : ne se publie pas sous la marque (signalé à John)",
    "veh-watter-famelie.html#L154.72": "le romain explique un mot, il ne traduit pas le proverbe",
    "veh-watter-famelie.html#L154.73": "le romain explique un mot, il ne traduit pas le proverbe",
    "veh-watter-famelie.html#L154.79": "même entrée que holz.html#L154.41, dans deux pages",
    "veh-watter-famelie.html#L154.92": "gras seul : la traduction est sur la div suivante, écartée",
}
# Coupe du français : « avant » retire le repère et ce qui suit ; « apres » garde le repère.
NS_COUPES = {
    "holz.html#L154.27": ("avant", ",le tablier"),
    "holz.html#L154.58": ("avant", " : lors "),
    "veh-watter-famelie.html#L154.10": ("avant", ", quand à l'allemand"),
    "veh-watter-famelie.html#L154.27": ("avant", ", on dit qu'autre fois"),
    "veh-watter-famelie.html#L154.50": ("avant", " : il ne pouvait"),
    "veh-watter-famelie.html#L154.54": ("apres", "chevaux..."),
    "veh-watter-famelie.html#L154.71": ("avant", ", selon une vieille croyance"),
}
# Point final retiré du français (relecture 05/12) : le type se recalcule ensuite.
NS_POINT_RETIRE = {
    "veh-watter-famelie.html#L154.8",
    "veh-watter-famelie.html#L154.24",
    "veh-watter-famelie.html#L154.25",
}
ARTICLE_TETE_NS = re.compile(r"^(?:les?|la)\s+|^l['’]")
PONCT_TETE_NS = re.compile(r"^[\s.,;:!?…]+")
PONCT_FIN_GRAS_NS = re.compile(r"[\s,;]+$")
ARTICLE_FIN_NS = re.compile(r"(?:,\s*|\s+)(la|le|les|l')$")
# Lieux d'Alsace non rapprochés (relecture 05/12) : ce ne sont pas des toponymes
# (une rivière, une région, un massif n'a pas de commune). Chargés en mot ou en
# expression, sans commune ni région. Valeur : (français retenu, contexte).
LIEUX_NON_CHARGES = {
    "lieux-d-alsace.html#L154.6": ("l'Alsace", ""),
    "lieux-d-alsace.html#L154.8": ("l'Alsace bossue", ""),
    "lieux-d-alsace.html#L154.12": ("l'alsacien", "le dialecte"),
    "lieux-d-alsace.html#L154.14": ("alsacien(ne)", "adj."),
    "lieux-d-alsace.html#L154.16": ("le Bas-Rhin", ""),
    "lieux-d-alsace.html#L154.20": ("la décapole", ""),
    "lieux-d-alsace.html#L154.22": ("la Forêt de Haguenau", ""),
    "lieux-d-alsace.html#L154.24": ("le Grand-Ballon", "point culminant 1424 m"),
    "lieux-d-alsace.html#L154.26": ("la Hardt", "la forêt de la ..."),
    "lieux-d-alsace.html#L154.28": ("le Haut-Rhin", ""),
    "lieux-d-alsace.html#L154.30": ("l'Ill", ""),
    "lieux-d-alsace.html#L154.32": ("Jean du trou de moustique", ""),
    "lieux-d-alsace.html#L154.34": ("le Kochersberg", ""),
    "lieux-d-alsace.html#L154.42": ("l'Outre-Forêt", ""),
    "lieux-d-alsace.html#L154.44": ("la Région des trois frontières", "F, D, CH"),
    "lieux-d-alsace.html#L154.46": ("le Rhin", ""),
    "lieux-d-alsace.html#L154.48": ("le ried", ""),
    "lieux-d-alsace.html#L154.50": ("la route des Crêtes", ""),
    "lieux-d-alsace.html#L154.52": ("la Route des Vins", ""),
    "lieux-d-alsace.html#L154.56": ("le Sundgau", ""),
    "lieux-d-alsace.html#L154.58": ("la Trouée de Belfort", ""),
    "lieux-d-alsace.html#L154.60": ("les Vosges", ""),
}
LIEUX_NON_ECARTES = {
    "lieux-d-alsace.html#L154.10": "l' Alsacien(ne), les Alsaciens → d'r d' Elsasser(e) : écartée à la relecture",
    "lieux-d-alsace.html#L154.38": "Mont Saint-Odile : illisible, écartée à la relecture",
    "lieux-d-alsace.html#L164.66": "Scheene grüaß → Friaihjohr : mauvaise lecture, écartée à la relecture",
}
# Références de table rencontrées et appliquées : toute table non couverte arrête le script.
NS_APPLIQUEES = set()


class NsParagraphes(HTMLParser):
    """Divs ns-normal : (ligne, index parmi les ns-normal, segments (texte, gras))."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile, self.out, self.cur, self.gras, self.n = [], [], None, 0, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "div":
            c = None
            if "ns-normal" in (a.get("class") or "").split():
                c = {"runs": [], "ligne": self.getpos()[0], "k": self.n}
                self.n += 1
                self.cur = c
            self.pile.append(("div", c))
            return
        if tag == "br" and self.cur is not None:
            self.cur["runs"].append(("\n", False))
            return
        if tag in VOID:
            return
        st = (a.get("style") or "").replace(" ", "").lower()
        g = tag in ("b", "strong") or "font-weight:bold" in st or "font-weight:700" in st
        self.pile.append((tag, g))
        if g:
            self.gras += 1

    def handle_endtag(self, tag):
        for k in range(len(self.pile) - 1, -1, -1):
            if self.pile[k][0] == tag:
                kind, c = self.pile[k]
                del self.pile[k:]
                if kind == "div":
                    if c is not None:
                        self.out.append(c)
                        self.cur = None
                elif c:
                    self.gras -= 1
                return

    def handle_data(self, d):
        if self.cur is not None and d:
            self.cur["runs"].append((d.replace("\xa0", " "), self.gras > 0))


def norm_ns(s):
    return re.sub(r"\s+", " ", s.replace("\xa0", " ")).strip()


def couper_phrase(fr):
    """Coupe à la première fin de phrase : . ! ? suivi d'un espace ou de la fin.

    Une suite de points de suspension (deux points ou plus, ou …) n'est pas une fin.
    """
    for m in re.finditer(r"(\.{2,}|…|[.!?])", fr):
        tok = m.group(1)
        if tok.startswith("..") or tok == "…":
            continue
        fin = m.end()
        if fin == len(fr) or fr[fin] == " ":
            return fr[:fin].rstrip()
    return fr.strip()


def couper_ns(ref, fr, rapport):
    """Coupe de la relecture, par référence. Un repère absent arrête le script."""
    if ref not in NS_COUPES:
        return fr
    mode, repere = NS_COUPES[ref]
    if repere not in fr:
        raise SystemExit(f"coupe introuvable dans {ref} : « {repere} » dans « {fr} »")
    avant, _, _ = fr.partition(repere)
    nouveau = avant.rstrip() if mode == "avant" else (avant + repere).rstrip()
    rapport["pages_hors"].append(f"{ref} : coupe {mode} « {repere} » (relecture 05/12) : « {fr} » → « {nouveau} »")
    NS_APPLIQUEES.add(ref)
    return nouveau


def type_ns(fr):
    """Mot, expression ou proverbe. L'article de tête ne compte pas comme un mot (relecture 05/12)."""
    nu = ARTICLE_TETE_NS.sub("", fr, count=1)
    if len(nu.split()) <= 1:
        return "mot"
    if re.search(r"[.!?…]$", fr):
        return "proverbe"
    return "expression"


def lire_page_ns(chemin, nom, rapport):
    p = NsParagraphes()
    p.feed(chemin.read_text(encoding="utf-8", errors="replace"))
    entrees, vus = [], {}
    for par in p.out:
        runs = par["runs"]
        texte = norm_ns("".join(t for t, _ in runs))
        if not texte:
            continue
        ref = f"{nom}#L{par['ligne']}.{par['k']}"
        if ref in NS_ECARTEES:
            rapport["pages_hors"].append(f"{ref} : « {texte[:120]} » écartée à la relecture : {NS_ECARTEES[ref]}")
            NS_APPLIQUEES.add(ref)
            continue
        i = 0
        while i < len(runs) and not norm_ns(runs[i][0]):
            i += 1
        if i == len(runs) or not runs[i][1]:
            rapport["pages_hors"].append(f"{ref} : « {texte[:120]} » prose, le gras n'ouvre pas la div, hors triplets")
            continue
        j = i
        als_brut = ""
        while j < len(runs) and runs[j][1]:
            als_brut += runs[j][0]
            j += 1
        als = norm_ns(als_brut)
        if als in NS_BANDEAUX:
            rapport["pages_hors"].append(f"{ref} : « {texte[:120]} » bandeau du site, hors dictionnaire")
            continue
        if als in NS_TITRES:
            rapport["pages_hors"].append(f"{ref} : « {texte[:120]} » titre de section, non lu")
            continue
        if "p.1, p.2" in texte:
            rapport["pages_hors"].append(f"{ref} : « {texte[:120]} » pied de page, non lu")
            continue
        reste_brut = "".join(t for t, _ in runs[j:])
        reste = PONCT_TETE_NS.sub("", norm_ns(reste_brut))
        if not reste:
            rapport["pages_hors"].append(f"{ref} : « {texte[:120]} » gras sans romain, hors triplets")
            continue
        als = PONCT_FIN_GRAS_NS.sub("", als)
        art = None
        m = ARTICLE_FIN_NS.search(als)
        if m:
            art = m.group(1)
            als = als[: m.start()].rstrip(" ,;")
        fr = (art + (" " if art != "l'" else "") + reste) if art else reste
        fr = couper_ns(ref, couper_phrase(fr), rapport)
        if ref in NS_POINT_RETIRE:
            if not fr.endswith("."):
                raise SystemExit(f"point final absent dans {ref} : « {fr} »")
            rapport["pages_hors"].append(f"{ref} : point final retiré (relecture 05/12) : « {fr} »")
            fr = fr[:-1]
            NS_APPLIQUEES.add(ref)
        cle_page = re.sub(r"[.,;:!?… ]+$", "", als)
        if cle_page in vus:
            rapport["pages_hors"].append(f"{ref} : « {als} » même alsacien que {vus[cle_page]} dans la page : retirée")
            continue
        vus[cle_page] = ref
        entrees.append({
            "source_code": SOURCE_CODE,
            "francais": fr,
            "alsacien": als,
            "graphie_origine": texte,
            "type": type_ns(fr),
            "contexte": "",
            "reference": ref,
        })
    return entrees


# Lieux d'Alsace (seconde passe, 02/12/2026). Chaque ligne française en gras est
# suivie de son alsacien en romain. Un nom français n'est rapproché d'une commune
# que si UNE SEULE commune du référentiel (data/communes/communes.json) correspond,
# sur le nom seul (casse, tirets, espaces, « St » / « Saint »). Sinon : listé dans
# lieux-non-rapproches.txt, rien en base. Une ligne hors motif est omise et listée.
COMMUNES_JSON = REPO / "data" / "communes" / "communes.json"
LIEUX_PAGES = {"lieux-d-alsace.html"}
# Dernière entrée de la liste sur la page : après elle, ce sont les légendes de photos.
LIEUX_FIN = "les Vosges, les Hautes-"
DEPARTEMENT = {"57": ("Moselle", None), "67": ("Bas-Rhin", "bas_rhin"), "68": ("Haut-Rhin", "haut_rhin")}


class LignesDiv(HTMLParser):
    """Chaque <div> sans <div> enfant : une ligne, avec ses segments gras / romain."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile, self.out, self.gras, self.cur = [], [], 0, None

    def handle_starttag(self, tag, attrs):
        if tag == "div":
            if self.cur is not None:
                self.cur["fils"] = True
            self.cur = {"runs": [], "ligne": self.getpos()[0], "fils": False}
            self.pile.append(("div", self.cur))
            return
        if tag == "br" and self.cur is not None:
            self.cur["runs"].append(("\n", False))
            return
        if tag in VOID:
            return
        st = (dict(attrs).get("style") or "").replace(" ", "").lower()
        g = tag in ("b", "strong") or "font-weight:bold" in st
        self.pile.append((tag, g))
        if g:
            self.gras += 1

    def handle_endtag(self, tag):
        for k in range(len(self.pile) - 1, -1, -1):
            if self.pile[k][0] == tag:
                kind, c = self.pile[k]
                del self.pile[k:]
                if kind == "div":
                    if c is not None and not c["fils"]:
                        self.out.append((c["ligne"], c["runs"]))
                    self.cur = None
                elif c:
                    self.gras -= 1
                return

    def handle_data(self, d):
        if self.cur is not None and d:
            self.cur["runs"].append((d.replace("\xa0", " "), self.gras > 0))


def cle_commune(nom):
    """Clé de rapprochement : casse, tirets et espaces, « St » = « Saint »."""
    t = re.sub(r"[\-\s]+", " ", nom.strip().lower())
    t = re.sub(r"^st ", "saint ", t)
    t = re.sub(r"^ste ", "sainte ", t)
    return re.sub(r" st ", " saint ", t)


def lire_page_lieux(chemin, nom, rapport):
    communes = json.loads(COMMUNES_JSON.read_text(encoding="utf-8"))
    index = {}
    for c in communes:
        index.setdefault(cle_commune(c["nom"]), []).append(c)
    q = LignesDiv()
    q.feed(chemin.read_text(encoding="utf-8", errors="replace"))
    lignes = []
    for ln, runs in q.out:
        segs = segments_paire(runs)
        if segs:
            lignes.append((ln, segs))
    entrees, i, fin = [], 0, False
    while i < len(lignes):
        ln, segs = lignes[i]
        ref = f"{nom}#L{ln}.{i}"
        texte = "".join(t for t, _ in segs).strip()
        if texte.startswith("photos R Ledermann"):
            rapport["exclus"].append(f"{ref} : {texte}")
            i += 1
            continue
        est_fr = len(segs) == 1 and segs[0][1]
        suivant = lignes[i + 1][1] if i + 1 < len(lignes) else None
        if fin or not (est_fr and suivant and len(suivant) == 1 and not suivant[0][1]):
            # Après la dernière entrée de la liste, ce sont les légendes de photos :
            # elles ne sont pas des lieux. Avant, une ligne hors motif est omise seule.
            motif_perdu = "après la liste, non lu" if fin else "hors motif gras / romain, omis"
            rapport["pages_hors"].append(f"{ref} : « {texte[:120]} » {motif_perdu}")
            i += 1
            continue
        fr = segs[0][0].strip()
        als = suivant[0][0].strip()
        candidates = index.get(cle_commune(fr), [])
        if len(candidates) == 1:
            c = candidates[0]
            dep, region = DEPARTEMENT.get(c["departement"], (c["departement"], None))
            e = {
                "source_code": SOURCE_CODE,
                "francais": c["nom"],
                "alsacien": als,
                "graphie_origine": f"{fr}  {als}",
                "type": "toponyme",
                "contexte": dep,
                "reference": ref,
            }
            if region:
                e["region"] = region
            entrees.append(e)
            if fr == LIEUX_FIN:
                fin = True
        else:
            motif = "aucune commune" if not candidates else f"{len(candidates)} communes"
            rapport["lieux_non"].append(f"{ref} : « {fr} » → {als} ({motif}, non rapproché)")
            if ref in LIEUX_NON_ECARTES:
                rapport["pages_hors"].append(f"{ref} : « {fr} » → {als} : {LIEUX_NON_ECARTES[ref]}")
                NS_APPLIQUEES.add(ref)
            elif ref in LIEUX_NON_CHARGES:
                fr_charge, contexte = LIEUX_NON_CHARGES[ref]
                NS_APPLIQUEES.add(ref)
                entrees.append({
                    "source_code": SOURCE_CODE,
                    "francais": fr_charge,
                    "alsacien": als,
                    "graphie_origine": f"{fr}  {als}",
                    "type": type_ns(fr_charge),
                    "contexte": contexte,
                    "reference": ref,
                })
        i += 2
    return entrees

def lire_page(chemin, rapport):
    arbre = Arbre()
    arbre.feed(chemin.read_text(encoding="utf-8", errors="replace"))
    nom = chemin.name
    entrees = []
    for bloc in blocs_texte(arbre.racines):
        # Une ligne vide est un espacement de mise en page : elle ne compte pas.
        ps = [p for p in paragraphes(bloc) if nettoyer(texte_de(p))]
        if not ps:
            continue
        textes = [nettoyer(texte_de(p)) for p in ps]
        ref_bloc = f"{nom}#L{bloc.ligne}"
        if textes[0] in BANDEAUX or LEGENDE.match(textes[0]):
            rapport["exclus"].append(f"{ref_bloc} : {textes[0]}")
            continue
        if len(textes) <= 2:
            rapport["exclus"].append(f"{ref_bloc} : légende de photo : {' / '.join(textes)}")
            continue
        if LEGENDE_FIN.match(textes[-1]):
            rapport["retirees"].append(f"{ref_bloc} : « {textes[-1]} » retirée, dernière ligne du bloc")
            textes, ps = textes[:-1], ps[:-1]
        if len(textes) % 3:
            rapport["decalages"].append(decalage(ref_bloc, textes))
            continue
        # Garde : un français qui commence par un article alsacien ou allemand
        # (« d' », « d'r », « 's », « dr », « der », « die », « das », suivi d'un espace)
        # trahit un décalage, même si le compte est multiple de 3. Omis, jamais réparé.
        garde = next((i for i in range(0, len(textes), 3) if GARDE_ARTICLE.match(textes[i])), None)
        if garde is not None:
            rapport["decalages"].append(garde_article(ref_bloc, textes, garde))
            continue
        for i in range(0, len(ps), 3):
            fr, als = textes[i], textes[i + 1]
            ref = f"{nom}#L{ps[i].ligne}"
            rapport["triplets"] += 1
            if not fr or not als:
                rapport["omis"].append(f"{ref} : français ou alsacien vide")
                continue
            if ps[i].br or ps[i + 1].br:
                rapport["br"].append(f"{ref} : <br> dans le triplet")
            entrees.extend(emettre(fr, als, ref, rapport))
    return entrees


def main():
    rapport = {"triplets": 0, "exclus": [], "omis": [], "codes": [], "parentheses": [], "br": [], "doublons": [],
               "decalages": [], "retirees": [], "hors_motif": [], "pages_hors": [], "gras_lignes": 0, "article": [], "article_non": [], "lieux_non": []}
    pages = sorted(RAW.glob("*.html"))
    if not pages:
        sys.exit(f"aucun brut trouvé : {RAW}")
    tout = []
    for p in pages:
        if p.name in LIEUX_PAGES:
            tout.extend(lire_page_lieux(p, p.name, rapport))
        elif p.name in PAGES_NS:
            tout.extend(lire_page_ns(p, p.name, rapport))
        elif p.name in PAGES_PAIRES:
            tout.extend(lire_page_paires(p, p.name, PAGES_PAIRES[p.name], rapport))
        elif p.name in PAGES_HORS:
            rapport["pages_hors"].append(f"{p.name} : {PAGES_HORS[p.name]}")
        elif p.name in PAGES_GRAS:
            tout.extend(lire_page_gras(p, rapport))
        else:
            tout.extend(lire_page(p, rapport))

    manquantes = (set(NS_ECARTEES) | set(NS_COUPES) | NS_POINT_RETIRE | set(LIEUX_NON_CHARGES)
                  | set(LIEUX_NON_ECARTES)) - NS_APPLIQUEES
    if manquantes:
        sys.exit("références de table jamais rencontrées (arrêt) : " + ", ".join(sorted(manquantes)))

    vus, lignes = {}, []
    for e in tout:
        cle = (e["francais"], e["alsacien"], e["contexte"])
        if cle in vus:
            rapport["doublons"].append(f"{vus[cle]} gardé = {e['reference']} fusionné : {e['francais']} / {e['alsacien']}")
            continue
        vus[cle] = e["reference"]
        lignes.append(e)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", encoding="utf-8", newline="\n") as f:
        for e in lignes:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")
    for chemin, liste in ((OUT_DOU, rapport["doublons"]), (OUT_OMIS, rapport["omis"]),
                          (OUT_EXCL, rapport["exclus"]), (OUT_CODES, rapport["codes"]),
                          (OUT_PARENS, rapport["parentheses"]), (OUT_BR, rapport["br"]),
                          (OUT_DECAL, rapport["decalages"]), (OUT_RETIRE, rapport["retirees"]),
                          (OUT_HORS_MOTIF, rapport["hors_motif"]), (OUT_PAGES, rapport["pages_hors"]),
                          (OUT_ARTICLE, rapport["article"] + rapport["article_non"]),
                          (OUT_LIEUX_NON, rapport["lieux_non"])):
        with chemin.open("w", encoding="utf-8", newline="\n") as f:
            for x in liste:
                f.write(x + "\n")

    types = Counter(e["type"] for e in lignes)
    regions = Counter(e.get("region", "(aucune)") for e in lignes)
    print(f"pages lues : {len(pages)}")
    print(f"triplets lus : {rapport['triplets']}")
    print(f"blocs exclus (bandeaux, légendes) : {len(rapport['exclus'])}")
    print(f"décalages (blocs non multiples de 3, à relire) : {len(rapport['decalages'])}")
    print(f"légendes de fin de bloc retirées : {len(rapport['retirees'])}")
    print(f"omis (triplets vides) : {len(rapport['omis'])}")
    print(f"formes à code 67/68 : {len(rapport['codes'])}")
    print(f"parenthèses de chiffres retirées au français : {len(rapport['parentheses'])}")
    print(f"doublons fusionnés : {len(rapport['doublons'])}")
    print(f"<br> dans un triplet : {len(rapport['br'])}")
    print(f"attestations écrites : {len(lignes)} (mot {types['mot']}, expression {types['expression']})")
    print(f"régions : {dict(regions)}")
    print(f"écrit : {OUT}")


if __name__ == "__main__":
    main()
