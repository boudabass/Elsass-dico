#!/usr/bin/env python3
"""Parseur de la rubrique dictionnaire — source alsatext.

Lit data/raw/alsatext/alsatext_dict.xml (JAMAIS le réseau) et produit
data/attestations/alsatext__dictionnaire.jsonl.

Le brut est le fichier https://www.alsatext.eu/alsatext_dict.xml, copié octet
pour octet (balise <generation>2026-10-27</generation>).

STRUCTURE DU FICHIER (constatée sur le brut, jamais déduite)
------------------------------------------------------------
Une racine <list>, puis des <categorie> (libellés) et des <wort>. Chaque
<wort> tient sur une ligne physique qui commence par <num> :

    <num>1</num><als>ahnlig</als><fr>semblable</fr><de>…</de><en>…</en><cat>adj</cat>…

Seuls <num>, <als>, <fr> et <cat> sont lus. <de>, <en>, le genre et la
conjugaison ne sont pas repris dans cette phase.

RÈGLES APPLIQUÉES (contrat data/README.md)
------------------------------------------
- alsacien = <als>, verbatim. francais = <fr>, verbatim, sauf la découpe
  mécanique ci-dessous. Une parenthèse du français (« dedans (dans quelque
  chose) ») fait partie du texte de la source : elle reste dans francais.
  contexte = "" partout : le fichier n'a pas de champ domaine ni article.
- « / » entre espaces dans le français sépare deux sens (« griller /
  brûler ») : une attestation par sens.
- Une parenthèse dans l'alsacien (« Schwüegera (pej.) ») n'est pas de
  l'alsacien : la ligne est omise et listée, on ne sépare pas la note de la
  forme à la place de la source.
- type : <cat>loc</cat> (« Lokution ») → expression ; toute autre catégorie →
  mot. <cat>nom_propre</cat> → mot, comme les pays de culture_alsace, SAUF
  les noms qui désignent une commune (Mulhouse, Hartmanswiller) : un
  toponyme est une commune, mais la source ne la rattache à rien. Ils sont
  omis et listés plutôt que typés au jugé.
- Deux <wort> qui donnent le même (francais, alsacien, contexte) ne font
  qu'une attestation (clé d'unicité de public.attestations) : la première
  est gardée, les suivantes sont listées.
- region = haut_rhin pour toutes les lignes : le site s'intitule
  « Ressources linguistiques pour l'alsacien de la région de Mulhouse ».
  Rien n'est déduit de la forme.
- graphie_origine = la ligne physique entière du <wort>.
- reference = alsatext_dict.xml#L<n>, n = ligne physique du <wort>.

REJOUABILITÉ
------------
Deux exécutions successives sur le même brut produisent un JSONL identique.
"""

import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
RAW = REPO / "data" / "raw" / "alsatext" / "alsatext_dict.xml"
OUT = REPO / "data" / "attestations" / "alsatext__dictionnaire.jsonl"

SOURCE_CODE = "alsatext"
REGION = "haut_rhin"
COMMUNES = {"Mulhouse", "Hartmanswiller"}


class Arret(Exception):
    """Erreur qui arrête le parseur sans rien écrire."""


def extraire():
    brut = RAW.read_bytes().decode("utf-8")
    lignes = brut.split("\n")
    racine = ET.fromstring(brut.encode("utf-8"))
    mots = racine.findall("wort")
    annonce = int(racine.findtext("nbr_mots"))

    # Ligne physique de chaque <wort>, par son <num> (unique, vérifié).
    ligne_de = {}
    for i, ligne in enumerate(lignes, start=1):
        m = re.match(r"^<num>(\d+)</num>", ligne)
        if m:
            if m.group(1) in ligne_de:
                raise Arret(f"<num>{m.group(1)}</num> présent deux fois")
            ligne_de[m.group(1)] = i
    if len(ligne_de) != len(mots):
        raise Arret(f"{len(mots)} <wort> mais {len(ligne_de)} lignes <num>")

    attestations, omissions, doublons, vus = [], [], [], {}
    candidats = 0
    for w in mots:
        num = w.findtext("num")
        als = w.findtext("als") or ""
        fr = w.findtext("fr") or ""
        cat = w.findtext("cat") or ""
        n = ligne_de[num]
        graphie = lignes[n - 1].rstrip("\r")
        if not als.strip() or not fr.strip():
            omissions.append((num, "alsacien ou français vide", als, fr))
            continue
        if "(" in als or ")" in als:
            omissions.append((num, "note entre parenthèses dans l'alsacien", als, fr))
            continue
        if cat == "nom_propre" and fr in COMMUNES:
            omissions.append((num, "nom de commune, sans rattachement dans la source", als, fr))
            continue
        type_ = "expression" if cat == "loc" else "mot"
        for sens in fr.split(" / "):
            candidats += 1
            contexte = ""
            cle = (sens, als, contexte)
            if cle in vus:
                doublons.append((num, cat, *vus[cle], als, sens))
                continue
            vus[cle] = (num, cat)
            attestations.append({
                "source_code": SOURCE_CODE,
                "francais": sens,
                "alsacien": als,
                "graphie_origine": graphie,
                "type": type_,
                "contexte": contexte,
                "region": REGION,
                "reference": f"alsatext_dict.xml#L{n}",
            })
    return attestations, omissions, doublons, len(mots), annonce, candidats


def main() -> int:
    if not RAW.exists():
        print(f"brut introuvable : {RAW}", file=sys.stderr)
        return 1
    try:
        attestations, omissions, doublons, nb, annonce, candidats = extraire()
    except Arret as e:
        print(f"ARRÊT, rien écrit : {e}", file=sys.stderr)
        return 1

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", encoding="utf-8", newline="\n") as f:
        for att in attestations:
            f.write(json.dumps(att, ensure_ascii=False) + "\n")

    print(f"mots annoncés par <nbr_mots> : {annonce}")
    print(f"<wort> lus : {nb}")
    print(f"attestations écrites : {len(attestations)}")
    print(f"omis : {len(omissions)}")
    for num, raison, als, fr in omissions:
        print(f"  num {num} : {raison} : {als} = {fr}")
    print(f"couples après découpe des « / » : {candidats} ({nb} - {len(omissions)} omis + {candidats - nb + len(omissions)} sens en plus)")
    print(f"doublons fusionnés : {len(doublons)}")
    for num, cat, premier, cat_premier, als, fr in doublons:
        print(f"  num {premier} ({cat_premier}) gardé = num {num} ({cat}) fusionné : {als} = {fr}")
    print(f"JSONL : {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
