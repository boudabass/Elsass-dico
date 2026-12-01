#!/usr/bin/env python3
"""Parseur de la rubrique lettres — source elsadico.

Lit data/raw/elsadico/lettre_<x>_pNN.htm (JAMAIS le réseau) et produit
data/attestations/elsadico__lettres.jsonl.

STRUCTURE DE LA PAGE (constatée sur le brut, jamais déduite)
------------------------------------------------------------
Une <li class="word-item"> par entrée, avec trois <span> :

    <span class="word-fr">    -> français
    <span class="word-als">   -> alsacien (espaces de bord possibles)
    <span class="word-meta">  -> nature (verbe, nom commun · masculin…),
                                 absente sur 366 entrées

Pagination : « Page i / M » sur les lettres paginées (20 mots par page).
Les lettres sans pagination (k, u, w, x, y, z) tiennent sur une page.

RÈGLES APPLIQUÉES (contrat data/README.md)
------------------------------------------
- Décodage UTF-8 strict, puis html.unescape. Seuls les espaces de bord
  (y compris insécables) se retirent. Rien d'autre.
- graphie_origine = « français  alsacien » (deux espaces), tels qu'ils
  figurent dans les <span> après html.unescape. Le brut HTML complet reste
  dans data/raw/elsadico/ pour la vérification.
- reference = lettre_<x>_pNN.htm#L<n>, n = ligne physique du <span> alsacien.
- contexte = "" : la page n'écrit aucun domaine dans un champ séparé.
- region ABSENTE : la page n'en porte pas.
- type, déduit de la nature (word-meta) :
    « prénom »                  -> prenom
    « locution … »              -> expression
    tout le reste, sans nature  -> mot
  Un nom propre suit le corpus Alsatext : mot.
- La nature n'entre dans aucune colonne d'attestation.
- Une entrée sans français ou sans alsacien est omise et listée.
- Deux entrées de même (français, alsacien, contexte) : la première est gardée
  (gardé = fusionné, avec référence, français et alsacien, dans le rapport),
  la seconde est écartée (contrainte d'unicité de la base).

CONTRÔLES (avant toute écriture)
--------------------------------
- Pour chaque lettre, le nombre d'entrées lues égale le « N mots » annoncé.
- Pour chaque lettre paginée, les pages 1..M sont toutes présentes.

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
RAW = REPO / "data" / "raw" / "elsadico"
OUT = REPO / "data" / "attestations" / "elsadico__lettres.jsonl"

SOURCE_CODE = "elsadico"
CONTEXTE = ""

ITEM = re.compile(r'<li class="word-item"[^>]*>(.*?)</li>', re.S)
FR = re.compile(r'<span class="word-fr">(.*?)</span>', re.S)
ALS = re.compile(r'<span class="word-als">(.*?)</span>', re.S)
META = re.compile(r'<span class="word-meta">(.*?)</span>', re.S)
ANNONCE = re.compile(r"Parcourez les (\d+) mots")
PAGE = re.compile(r"Page (\d+) / (\d+)")
NOM = re.compile(r"lettre_([a-z])_p(\d+)\.htm$")


def nature_vers_type(nature):
    if nature.startswith("prénom"):
        return "prenom"
    if nature.startswith("locution"):
        return "expression"
    return "mot"


def decoder(brut):
    """html.unescape puis retrait des seuls espaces de bord."""
    return html.unescape(brut).strip()


def lire_page(chemin, rapport):
    texte = chemin.read_text(encoding="utf-8")
    nom = chemin.name
    entrees = []
    for m in ITEM.finditer(texte):
        bloc = m.group(1)
        fr = FR.search(bloc)
        als = ALS.search(bloc)
        if fr is None or als is None:
            rapport["erreurs"].append(f"{nom} : entrée sans word-fr ou word-als")
            continue
        ligne = texte.count("\n", 0, m.start(1) + als.start(1)) + 1
        meta = META.search(bloc)
        nature = decoder(meta.group(1)) if meta else ""
        francais = decoder(fr.group(1))
        alsacien = decoder(als.group(1))
        rapport["lues"] += 1
        if not francais or not alsacien:
            rapport["omises"].append(f"{nom}#L{ligne} : français ou alsacien vide")
            continue
        entrees.append({
            "source_code": SOURCE_CODE,
            "francais": francais,
            "alsacien": alsacien,
            "graphie_origine": f"{francais}  {alsacien}",
            "type": nature_vers_type(nature),
            "contexte": CONTEXTE,
            "reference": f"{nom}#L{ligne}",
        })
    return entrees, texte


def main():
    rapport = {"lues": 0, "omises": [], "erreurs": [], "doublons": []}
    pages = sorted(RAW.glob("lettre_*_p*.htm"))
    if not pages:
        sys.exit(f"aucun brut trouvé : {RAW}")

    par_lettre = {}
    for p in pages:
        m = NOM.match(p.name)
        if not m:
            sys.exit(f"nom inattendu : {p.name}")
        lettre, numero = m.group(1), int(m.group(2))
        entrees, texte = lire_page(p, rapport)
        info = par_lettre.setdefault(lettre, {"pages": {}, "annonce": None, "m": None, "entrees": []})
        info["pages"][numero] = len(entrees)
        info["entrees"].extend(entrees)
        annonce = ANNONCE.search(texte)
        if annonce:
            info["annonce"] = int(annonce.group(1))
        pagination = PAGE.search(texte)
        if pagination:
            if int(pagination.group(1)) != numero:
                sys.exit(f"{p.name} : numéro de page incohérent")
            info["m"] = int(pagination.group(2))

    controle = []
    for lettre, info in sorted(par_lettre.items()):
        if info["m"] is not None and sorted(info["pages"]) != list(range(1, info["m"] + 1)):
            controle.append(f"lettre {lettre} : pages {sorted(info['pages'])}, attendu 1..{info['m']}")
        lu = sum(info["pages"].values())
        if info["annonce"] is not None and lu != info["annonce"]:
            controle.append(f"lettre {lettre} : {lu} entrées lues, {info['annonce']} annoncées")
    if controle or rapport["erreurs"]:
        for e in controle + rapport["erreurs"]:
            print(f"ERREUR {e}", file=sys.stderr)
        sys.exit("contrôle échoué, rien n'est écrit")

    vus = {}
    lignes = []
    for lettre in sorted(par_lettre):
        for e in par_lettre[lettre]["entrees"]:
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

    types = Counter(e["type"] for e in lignes)
    print(f"pages lues : {len(pages)}")
    print(f"entrées lues : {rapport['lues']}")
    print(f"omises : {len(rapport['omises'])}")
    for o in rapport["omises"]:
        print(f"  - {o}")
    print(f"doublons fusionnés : {len(rapport['doublons'])}")
    for d in rapport["doublons"]:
        print(f"  - {d}")
    print(f"attestations écrites : {len(lignes)} "
          f"(mot {types['mot']}, expression {types['expression']}, prenom {types['prenom']})")
    print(f"écrit : {OUT}")


if __name__ == "__main__":
    main()
