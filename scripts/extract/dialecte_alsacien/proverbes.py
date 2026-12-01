#!/usr/bin/env python3
"""Parseur de la rubrique proverbes — source dialecte_alsacien.

Lit data/raw/dialecte_alsacien/proverbes.htm (JAMAIS le réseau) et produit
data/attestations/dialecte_alsacien__proverbes.jsonl.

Le brut est la capture Wayback du 07/12/2006 de la page « Proverbes -
Sprischworter » du site « Le Dialecte Alsacien » (dialecte.alsacien.free.fr),
téléchargée sans le bandeau de l'archive (suffixe id_ dans l'URL).

STRUCTURE DE LA PAGE (constatée sur le brut, jamais déduite)
------------------------------------------------------------
Après le tableau du titre, un bloc <FONT SIZE=4> contient les proverbes,
séparés par <P> :

    <alsacien> <I>(<français>)</I><P>

Le texte tient presque en entier sur une seule ligne physique : la
référence désigne donc le rang du proverbe dans la page (#P1, #P2…),
pas une ligne.

RÈGLES APPLIQUÉES (contrat data/README.md)
------------------------------------------
- Décodage iso-8859-1 strict (déclaré par la page), puis html.unescape.
  Aucune correction, aucune normalisation : « vieiles amours », « lex
  vieux » restent tels quels.
- alsacien = le texte avant <I>, espaces de bord retirées.
- francais = le texte du <I>, sans les parenthèses qui l'encadrent (des
  séparateurs, pas du texte), espaces de bord retirées.
- Un segment dont le français s'interrompt (P103 : « (ce qui atteint le
  coeur d'une mère ne » sans parenthèse fermante) n'est pas complété.
- Un segment qui n'a pas exactement un <I>(…)</I> en fin de segment est
  omis et listé dans le rapport : on ne devine pas où passe la frontière.
- graphie_origine = le segment entier, balises retirées, avant découpage.
- type = "proverbe", contexte = "", region ABSENTE (la page n'en porte
  pas ; « J'habite Strasbourg » sur l'accueil parle de l'auteur, pas des
  proverbes).

REJOUABILITÉ
------------
Deux exécutions successives sur le même brut produisent un JSONL identique.
"""

import html
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
RAW = REPO / "data" / "raw" / "dialecte_alsacien" / "proverbes.htm"
OUT = REPO / "data" / "attestations" / "dialecte_alsacien__proverbes.jsonl"

SOURCE_CODE = "dialecte_alsacien"
TYPE = "proverbe"
CONTEXTE = ""
URL = "https://web.archive.org/web/20061207062353/http://dialecte.alsacien.free.fr/proverbe/index.php"

DEBUT = "<FONT SIZE=4>"
FIN = "</FONT></BODY>"
SEPARATEUR = re.compile(r"<P>", re.IGNORECASE)
# « </> » : balise vide orpheline, présente une fois après </I> (P23). C'est
# du balisage, pas du texte : elle est tolérée, et rien d'autre.
SEGMENT = re.compile(r"^(?P<als>[^<]+)<I>\((?P<fr>[^<]*)\)</I>(?:</>)?$", re.IGNORECASE)
ENTITE_RESTANTE = re.compile(r"&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);")


class Arret(Exception):
    """Erreur qui arrête le parseur sans rien écrire."""


def extraire() -> tuple[list[dict], list[tuple[int, str, str]], int]:
    """Retourne (attestations, omissions, nombre de segments lus)."""
    texte = RAW.read_bytes().decode("iso-8859-1")
    if texte.count(DEBUT) != 1 or texte.count(FIN) != 1:
        raise Arret("bornes du bloc de proverbes introuvables ou multiples")
    bloc = texte[texte.index(DEBUT) + len(DEBUT):texte.index(FIN)]

    segments = [s.strip() for s in SEPARATEUR.split(bloc)]
    if segments[-1] != "":
        raise Arret("le bloc ne se termine pas par <P>")
    segments = segments[:-1]

    attestations, omissions = [], []
    for rang, seg in enumerate(segments, start=1):
        brut = " ".join(seg.split("\n")).strip()
        graphie = html.unescape(re.sub(r"<[^>]*>", "", brut)).strip()
        if ENTITE_RESTANTE.search(graphie):
            raise Arret(f"P{rang} : entité HTML non décodée : {graphie!r}")
        m = SEGMENT.match(brut)
        if not m:
            omissions.append((rang, "forme « alsacien <I>(français)</I> » non reconnue", graphie))
            continue
        alsacien = html.unescape(m.group("als")).strip()
        francais = html.unescape(m.group("fr")).strip()
        if not alsacien or not francais:
            omissions.append((rang, "alsacien ou français vide", graphie))
            continue
        attestations.append({
            "source_code": SOURCE_CODE,
            "francais": francais,
            "alsacien": alsacien,
            "graphie_origine": graphie,
            "type": TYPE,
            "contexte": CONTEXTE,
            "reference": f"{URL}#P{rang}",
        })
    return attestations, omissions, len(segments)


def main() -> int:
    if not RAW.exists():
        print(f"brut introuvable : {RAW}", file=sys.stderr)
        return 1
    try:
        attestations, omissions, nb = extraire()
    except Arret as e:
        print(f"ARRÊT, rien écrit : {e}", file=sys.stderr)
        return 1

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", encoding="utf-8", newline="\n") as f:
        for att in attestations:
            f.write(json.dumps(att, ensure_ascii=False) + "\n")

    print(f"proverbes lus : {nb}")
    print(f"attestations écrites : {len(attestations)}")
    print(f"omis : {len(omissions)}")
    for rang, raison, graphie in omissions:
        print(f"  P{rang} : {raison} : {graphie}")
    print(f"JSONL : {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
