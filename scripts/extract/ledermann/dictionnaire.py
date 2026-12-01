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


def emettre(fr, als, ref, rapport):
    """Une ou plusieurs attestations pour un triplet ; un code 67/68 sépare les formes."""
    francais = fr
    m = PARENS_CHIFFRES.search(francais)
    if m:
        rapport["parentheses"].append(f"{ref} : « {francais} » → « {francais[:m.start()]} »")
        francais = francais[:m.start()]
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
               "decalages": [], "retirees": []}
    pages = sorted(RAW.glob("*.html"))
    if not pages:
        sys.exit(f"aucun brut trouvé : {RAW}")
    tout = []
    for p in pages:
        tout.extend(lire_page(p, rapport))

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
                          (OUT_DECAL, rapport["decalages"]), (OUT_RETIRE, rapport["retirees"])):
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
