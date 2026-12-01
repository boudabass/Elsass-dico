#!/usr/bin/env python3
"""Fabrique `data/themes/ia.jsonl` : le classement par thème de l'IA.

Entrées, toutes dans le dépôt :
  - data/themes/a-classer.jsonl : la liste de référence (numéro = ligne, 1 à N) ;
  - data/themes/classement/lot-*.tsv : `numéro<TAB>thèmes` (thèmes = `-` ou clés
    séparées par une virgule, cf. data/themes/README.md) ;
  - documentation/themes-pilote/pilote-themes-v2.csv : le pilote, corrigé des six
    erreurs relevées dans son README. Ses lignes priment sur les lots.

Sortie : data/themes/ia.jsonl, une ligne par lemme de la liste, dans son ordre.
Lemme sans thème : `themes` vide. Rien n'est inventé : un lemme du pilote qui
ne retrouve pas sa clé dans la liste est compté et signalé.

    python scripts/fabriquer-ia-themes.py          # écrit, et affiche le bilan
    python scripts/fabriquer-ia-themes.py --verifier
    python scripts/fabriquer-ia-themes.py --dossier nouvelles-sources

`--dossier nouvelles-sources` (01/12/2026) : lit la liste et les lots de
data/themes/nouvelles-sources/ (numérotés dans CETTE liste), sans pilote (il ne
vaut que pour la liste de référence), et écrit data/themes/ia-nouvelles-sources.jsonl,
que l'importeur lit comme ia.jsonl.

Ce script ne touche pas à la base. Il ne vérifie pas le sens : c'est la relecture
qui le fait (voir data/themes/README.md).
"""
import csv
import glob
import json
import os
import re
import sys

RACINE = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
THEMES = os.path.join(RACINE, "data", "themes")
DOSSIER = sys.argv[sys.argv.index("--dossier") + 1] if "--dossier" in sys.argv else None
BASE = os.path.join(THEMES, DOSSIER) if DOSSIER else THEMES
LISTE = os.path.join(BASE, "a-classer.jsonl")
LOTS = os.path.join(BASE, "classement", "lot-*.tsv")
PILOTE = None if DOSSIER else os.path.join(RACINE, "documentation", "themes-pilote", "pilote-themes-v2.csv")
SORTIE = os.path.join(THEMES, f"ia-{DOSSIER}.jsonl" if DOSSIER else "ia.jsonl")

# Les 19 slugs, dans l'ordre des numéros (même liste que src/lib/themes.ts).
SLUGS = [
    "animaux", "argent-et-commerce", "armee", "caractere-et-sentiments", "corps-et-sante",
    "cuisine-et-nourriture", "ecole", "famille-et-gens", "ferme-et-campagne", "religion-et-fetes",
    "maison-et-objets", "metiers-et-travail", "nature-et-meteo", "nombres", "plantes-et-jardin",
    "sport-et-loisirs", "temps-et-calendrier", "transport", "vetements",
]
NOMS = [
    "Animaux", "Argent et commerce", "Armée", "Caractère et sentiments", "Corps et santé",
    "Cuisine et nourriture", "École", "Famille et gens", "Ferme et campagne", "Religion et fêtes",
    "Maison et objets", "Métiers et travail", "Nature et météo", "Nombres", "Plantes et jardin",
    "Sport et loisirs", "Temps et calendrier", "Transport", "Vêtements",
]
# Le pilote a écrit « Fêtes et religion » avant le renommage : on accepte les deux.
NUM_DE_NOM = {nom: i + 1 for i, nom in enumerate(NOMS)}
NUM_DE_NOM["Fêtes et religion"] = 10
MAX_THEMES = 2

# Les six corrections relevées à la relecture du pilote (documentation/themes-pilote/README.md).
# Clé : le libellé français. Valeur : les numéros à garder (liste vide = aucun thème).
CORRECTIONS = {
    "à votre santé": [],
    "largage": [],
    "maintien": [],
    "rue latérale": [],
}
# Retraits d'un seul thème, les autres sont gardés : « gangster » n'est pas « Famille et gens »,
# « lac glacière » n'est pas « Maison et objets ».
RETRAITS = {"gangster": 8, "lac glacière": 11}


def cle_francais(texte):
    """Miroir de cleFrancais() de src/lib/dictionnaire.ts : trim, minuscules, ponctuation finale ôtée."""
    return re.sub(r"[.;,\s]+$", "", texte.strip().lower())


def lire_liste():
    with open(LISTE, encoding="utf-8") as f:
        return [json.loads(ligne) for ligne in f if ligne.strip()]


def lire_lots(n_lignes):
    """Renvoie {numéro: [numéros de thème]} et la liste des erreurs."""
    attribue, erreurs = {}, []
    fichiers = sorted(glob.glob(LOTS))
    for chemin in fichiers:
        with open(chemin, encoding="utf-8") as f:
            for i, ligne in enumerate(f, 1):
                ligne = ligne.rstrip("\r\n")
                if not ligne.strip():
                    continue
                morceaux = ligne.split("\t")
                ou = f"{os.path.basename(chemin)}:{i}"
                if len(morceaux) != 2:
                    erreurs.append(f"{ou} : deux colonnes attendues (numéro, thèmes)")
                    continue
                try:
                    numero = int(morceaux[0])
                except ValueError:
                    erreurs.append(f"{ou} : numéro « {morceaux[0]} » invalide")
                    continue
                if not 1 <= numero <= n_lignes:
                    erreurs.append(f"{ou} : numéro {numero} hors de la liste (1 à {n_lignes})")
                    continue
                if numero in attribue:
                    erreurs.append(f"{ou} : numéro {numero} déjà classé dans un autre lot")
                    continue
                champ = morceaux[1].strip()
                if champ == "-" or champ == "":
                    attribue[numero] = []
                    continue
                try:
                    nums = [int(x) for x in champ.split(",")]
                except ValueError:
                    erreurs.append(f"{ou} : thèmes « {champ} » invalides")
                    continue
                if any(not 1 <= n <= 19 for n in nums):
                    erreurs.append(f"{ou} : thème hors de 1 à 19 dans « {champ} »")
                    continue
                if len(set(nums)) != len(nums):
                    erreurs.append(f"{ou} : thème répété dans « {champ} »")
                    continue
                if len(nums) > MAX_THEMES:
                    erreurs.append(f"{ou} : plus de {MAX_THEMES} thèmes dans « {champ} »")
                    continue
                attribue[numero] = nums
    return attribue, erreurs, fichiers


def lire_pilote():
    """Renvoie [(cle, contexte, type, [numéros])] corrigés, et la liste des erreurs."""
    lignes, erreurs = [], []
    if PILOTE is None:
        return lignes, erreurs
    with open(PILOTE, encoding="utf-8-sig", newline="") as f:
        for ligne in csv.DictReader(f, delimiter=";"):
            francais = ligne["francais"].strip()
            themes = []
            for col in ("theme1", "theme2"):
                nom = ligne[col].strip()
                if not nom:
                    continue
                if nom not in NUM_DE_NOM:
                    erreurs.append(f"pilote : thème inconnu « {nom} » pour « {francais} »")
                    continue
                themes.append(NUM_DE_NOM[nom])
            if francais.lower() in CORRECTIONS:
                themes = CORRECTIONS[francais.lower()]
            if francais.lower() in RETRAITS:
                themes = [n for n in themes if n != RETRAITS[francais.lower()]]
            lignes.append((cle_francais(francais), ligne["contexte"].strip(), ligne["type"].strip(), themes, francais))
    return lignes, erreurs


def main():
    verifier = "--verifier" in sys.argv
    liste = lire_liste()
    n = len(liste)
    index = {}
    for i, l in enumerate(liste, 1):
        index[(l["cle"], l["contexte"], l["type"])] = i

    lots, erreurs_lots, fichiers = lire_lots(n)
    pilote, erreurs_pilote = lire_pilote()
    erreurs = erreurs_lots + erreurs_pilote
    if erreurs:
        print(f"{len(erreurs)} erreur(s), rien n'est écrit :")
        for e in erreurs[:50]:
            print("  " + e)
        return 1

    # Le pilote prime : on repère les lignes du pilote dans la liste, par la clé de la base.
    priorite = {}
    introuvables_pilote = []
    for cle, contexte, typ, themes, francais in pilote:
        numero = index.get((cle, contexte, typ))
        if numero is None and typ == "mot":
            # Une locution écrite « mot » par une source et « expression » par une autre
            # devient une expression (deriver.mts, 16/10/2026). Le tirage du pilote ne le savait pas.
            numero = index.get((cle, contexte, "expression"))
        if numero is None:
            introuvables_pilote.append(f"{francais} [{contexte}] ({typ})")
            continue
        priorite[numero] = themes

    sans_lot = 0
    lignes_sortie = []
    par_theme = [0] * 20
    avec_theme = 0
    for i, l in enumerate(liste, 1):
        if i in priorite:
            nums = priorite[i]
            source = "pilote"
        elif i in lots:
            nums = lots[i]
            source = "lot"
        else:
            nums = []
            sans_lot += 1
            source = "non-classé"
        if nums:
            avec_theme += 1
            for k in nums:
                par_theme[k] += 1
        lignes_sortie.append({
            "cle": l["cle"],
            "contexte": l["contexte"],
            "type": l["type"],
            "themes": [SLUGS[k - 1] for k in nums],
            "origine": "ia",
        })

    print(f"fichiers de lots : {len(fichiers)}")
    print(f"lemmes dans la liste : {n}")
    print(f"  classés par un lot : {len(lots)} · par le pilote : {len(priorite)}")
    print(f"  non classés (aucune ligne dans un lot) : {sans_lot}")
    print(f"lemmes avec au moins un thème : {avec_theme} ({100 * avec_theme / n:.1f} %)")
    print(f"pilote : {len(pilote)} lignes, {len(introuvables_pilote)} sans lemme retrouvé")
    for x in introuvables_pilote[:20]:
        print(f"  - {x}")
    print("par thème :")
    for k in range(1, 20):
        print(f"  {NOMS[k - 1]:<26} {par_theme[k]}")

    if verifier:
        print("--verifier : rien n'est écrit.")
        return 0
    with open(SORTIE, "w", encoding="utf-8", newline="\n") as f:
        for l in lignes_sortie:
            f.write(json.dumps(l, ensure_ascii=False) + "\n")
    print(f"écrit : {SORTIE}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
