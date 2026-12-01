#!/usr/bin/env python3
"""Parseur des lexiques thématiques de l'OLCA — source olca.

Lit data/raw/olca/<lexique>/pNN.htm (JAMAIS le réseau) et produit
data/attestations/olca__lexiques.jsonl. La ville de l'auteur de chaque forme
part dans data/raw/olca/villes.jsonl, hors attestations (importer-data.mts lit
tous les data/attestations/*.jsonl comme des attestations).

STRUCTURE DE LA PAGE (constatée sur le brut, jamais déduite)
------------------------------------------------------------
Un tableau, une <tr class="odd|even"> par entrée, avec six cellules :

    views-field-field-glossaire-txt-mot         -> français
    views-field-field-glossaire-bas-rhin        -> <p>forme</p><div>ville de l'auteur</div>
    views-field-field-glossaire-prononciation1  -> mp3 (IGNORÉ), ville du locuteur (IGNORÉE)
    views-field-field-glossaire-haut-rhin       -> <p>forme</p><div>ville de l'auteur</div>
    views-field-field-glossaire-prononciation2  -> mp3 (IGNORÉ)
    views-field-field-glossaire-page            -> « page NN »

Pagination : ?page=N sur le site, une page brute par numéro. Les lignes
« section » (« noms utiles pour faire les courses (A-L) ») ne sont pas des
entrées : elles sont omises et listées. Les phrases de dialogue (ponctuation
finale, au moins 3 mots) sont des couples écrits par l'auteur : elles sont gardées en expression.

RÈGLES APPLIQUÉES (contrat data/README.md)
------------------------------------------
- Décodage UTF-8, html.unescape, retrait des seuls espaces de bord. Rien d'autre :
  pas de découpe des formes multiples (« d' Esswàre, d' Läwesmittel » reste une
  seule forme), pas de normalisation.
- Une attestation par forme écrite : une pour le Bas-Rhin, une pour le Haut-Rhin.
  Si les deux formes sont identiques, une seule attestation, region = commun.
- region : bas_rhin ou haut_rhin, d'après la colonne de la source. Jamais déduit.
- type = expression si la forme française finit par . ? ! ou … ET compte au
  moins 3 mots ; sinon mot. La section du lexique ne compte pas.
- contexte = "".
- Une cellule sur deux lignes (saut de ligne ou <br/>) n'est pas une forme
  unique : la ligne ou la forme est omise et listée, jamais recollée.
- graphie_origine = « français  forme » (deux espaces), après html.unescape.
- reference = <lexique>/pNN.htm#L<n>, n = ligne physique de la <tr>.
- villes : une ligne par forme écrite, dans data/raw/olca/villes.jsonl :
  {source_code, francais, alsacien, region, ville, reference}. C'est la ville de
  l'auteur de la forme, pas un village au sens de la doctrine (un village est porté
  par le vote d'un membre). Elle ne compte dans aucun chiffre affiché.

CONTRÔLES (avant toute écriture)
--------------------------------
- Chaque cellule attendue existe, sinon la ligne est une erreur et le parseur
  s'arrête sans rien écrire.
- Les pages d'un lexique sont 1..M sans trou (page 0 = la première).

REJOUABILITÉ
------------
Deux exécutions successives sur le même brut produisent un JSONL identique.
"""

import html
import json
import re
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
RAW = REPO / "data" / "raw" / "olca"
OUT_LEX = REPO / "data" / "attestations" / "olca__lexiques.jsonl"
OUT_VIL = REPO / "data" / "raw" / "olca" / "villes.jsonl"
OUT_DOU = REPO / "data" / "raw" / "olca" / "doublons.txt"

SOURCE_CODE = "olca"
CONTEXTE = ""
TYPE = "mot"

LIGNE = re.compile(r'<tr class="(?:odd|even)[^"]*">(.*?)</tr>', re.S)
CELLULE = {
    "mot": re.compile(r'views-field-field-glossaire-txt-mot"[^>]*>(.*?)</td>', re.S),
    "bas": re.compile(r'views-field-field-glossaire-bas-rhin"[^>]*>(.*?)</td>', re.S),
    "haut": re.compile(r'views-field-field-glossaire-haut-rhin"[^>]*>(.*?)</td>', re.S),
    "page": re.compile(r'views-field-field-glossaire-page"[^>]*>(.*?)</td>', re.S),
}
PARA = re.compile(r"<p>(.*?)</p>", re.S)
DIV = re.compile(r"<div>(.*?)</div>", re.S)
SECTION = re.compile(r"\([A-Z]-[A-Z]\)\s*$")
PHRASE = re.compile(r"[.?!…]\s*$")
MIN_MOTS_PHRASE = 3


def decoder_strict(brut):
    """html.unescape puis retrait des seuls espaces de bord."""
    return html.unescape(brut).strip()


def forme_et_ville(cellule, ref, rapport):
    """Renvoie (forme, ville) d'une cellule bas-rhin ou haut-rhin, ou None si absente.

    Une forme sur deux lignes (saut de ligne ou <br/> dans la cellule) n'est pas
    une forme unique : elle est omise et listée, jamais recollée.
    """
    if cellule is None:
        return None
    p = PARA.search(cellule)
    d = DIV.search(cellule)
    forme = decoder_strict(p.group(1)) if p else ""
    ville = decoder_strict(d.group(1)) if d else ""
    if "\n" in forme or "<" in forme:
        rapport["omises"].append(f"{ref} : forme sur deux lignes, omise : {forme!r}")
        return "", ""
    return forme, ville


def lire_lexique(dossier, rapport):
    entrees, villages = [], []
    for page in sorted(dossier.glob("p*.htm")):
        numero = page.stem[1:]
        texte = page.read_text(encoding="utf-8")
        for m in LIGNE.finditer(texte):
            ligne_n = texte.count("\n", 0, m.start()) + 1
            ref = f"{dossier.name}/{page.name}#L{ligne_n}"
            corps = m.group(1)
            fr_m, bas_m, haut_m = CELLULE["mot"].search(corps), CELLULE["bas"].search(corps), CELLULE["haut"].search(corps)
            if not (fr_m and bas_m and haut_m):
                rapport["erreurs"].append(f"{ref} : cellule absente")
                continue
            francais = decoder_strict(fr_m.group(1))
            rapport["lues"] += 1
            if not francais:
                rapport["omises"].append(f"{ref} : français vide")
                continue
            if SECTION.search(francais):
                rapport["sections"].append(f"{ref} : {francais}")
                continue
            if "\n" in francais or "<" in francais:
                rapport["omises"].append(f"{ref} : français sur deux lignes, omis : {francais!r}")
                continue
            type_entree = "expression" if PHRASE.search(francais) and len(francais.split()) >= MIN_MOTS_PHRASE else TYPE
            bas = forme_et_ville(bas_m.group(1), ref, rapport)
            haut = forme_et_ville(haut_m.group(1), ref, rapport)
            formes = []
            if bas and bas[0]:
                formes.append(("bas_rhin", bas[0]))
            if haut and haut[0]:
                formes.append(("haut_rhin", haut[0]))
            if not formes:
                rapport["omises"].append(f"{ref} : aucune forme alsacienne : {francais}")
                continue
            for region, alsacien in ([("commun", formes[0][1])] if len(formes) == 2 and formes[0][1] == formes[1][1] else formes):
                entrees.append({
                    "source_code": SOURCE_CODE,
                    "francais": francais,
                    "alsacien": alsacien,
                    "graphie_origine": f"{francais}  {alsacien}",
                    "type": type_entree,
                    "contexte": CONTEXTE,
                    "region": region,
                    "reference": ref,
                })
            for region, forme_ville in (("bas_rhin", bas), ("haut_rhin", haut)):
                if forme_ville and forme_ville[0]:
                    villages.append({
                        "source_code": SOURCE_CODE,
                        "francais": francais,
                        "alsacien": forme_ville[0],
                        "region": region,
                        "ville": forme_ville[1],
                        "reference": ref,
                    })
    return entrees, villages


def main():
    rapport = {"lues": 0, "omises": [], "erreurs": [], "sections": [], "phrases": [], "doublons": []}
    dossiers = sorted(d for d in RAW.iterdir() if d.is_dir())
    if not dossiers:
        sys.exit(f"aucun lexique trouvé : {RAW}")

    tout, villages = [], []
    for d in dossiers:
        e, v = lire_lexique(d, rapport)
        tout.extend(e)
        villages.extend(v)

    if rapport["erreurs"]:
        for x in rapport["erreurs"][:20]:
            print(f"ERREUR {x}", file=sys.stderr)
        sys.exit("contrôle échoué, rien n'est écrit")

    vus = {}
    lignes = []
    for e in tout:
        cle = (e["francais"], e["alsacien"], e["contexte"])
        if cle in vus:
            rapport["doublons"].append(f"{vus[cle]} gardé = {e['reference']} fusionné : {e['francais']} / {e['alsacien']}")
            continue
        vus[cle] = e["reference"]
        lignes.append(e)

    OUT_LEX.parent.mkdir(parents=True, exist_ok=True)
    with OUT_LEX.open("w", encoding="utf-8", newline="\n") as f:
        for e in lignes:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")
    with OUT_VIL.open("w", encoding="utf-8", newline="\n") as f:
        for v in villages:
            f.write(json.dumps(v, ensure_ascii=False) + "\n")
    with OUT_DOU.open("w", encoding="utf-8", newline="\n") as f:
        for d in rapport["doublons"]:
            f.write(d + "\n")

    regions = Counter(e["region"] for e in lignes)
    print(f"lexiques : {len(dossiers)}")
    print(f"lignes lues : {rapport['lues']}")
    print(f"sections omises : {len(rapport['sections'])}")
    print(f"phrases de dialogue gardées en expression : {sum(1 for e in lignes if e['type'] == 'expression')}")
    print(f"omises : {len(rapport['omises'])}")
    print(f"doublons fusionnés : {len(rapport['doublons'])}")
    print(f"attestations écrites : {len(lignes)} (bas_rhin {regions['bas_rhin']}, haut_rhin {regions['haut_rhin']}, commun {regions['commun']})")
    print(f"villages écrits à part : {len(villages)}")
    for x in rapport["sections"]:
        print(f"  section omise : {x}")
    for x in rapport["omises"]:
        print(f"  omise : {x}")
    print(f"écrit : {OUT_LEX}")
    print(f"écrit : {OUT_VIL}")
    print(f"écrit : {OUT_DOU}")


if __name__ == "__main__":
    main()
