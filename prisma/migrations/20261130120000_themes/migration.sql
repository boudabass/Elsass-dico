-- Thèmes : « Parcourir par thème » (30/11/2026). Additive : quatre tables neuves
-- et deux types, rien d'existant n'est modifié. Le code de main, qui ne lit pas
-- ces tables, continue de tourner sur la base migrée.
--
-- Les 19 thèmes sont semés ici, avec le même slug que celui de l'URL
-- `/themes/[slug]`. Un mot n'en prend jamais plus de deux (importer-themes.mts).

◇ injected env (7) from .env.local // tip: ⌘ suppress logs { quiet: true }
◇ injected env (0) from .env // tip: ⌘ multiple files { path: ['.env.local', '.env'] }
-- CreateEnum
CREATE TYPE "origine_theme" AS ENUM ('source', 'ia', 'admin');

-- CreateEnum
CREATE TYPE "type_geste_theme" AS ENUM ('retire', 'garde');

-- CreateTable
CREATE TABLE "themes" (
    "slug" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "ordre" INTEGER NOT NULL,

    CONSTRAINT "themes_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "lemme_themes" (
    "id" TEXT NOT NULL,
    "lemme_id" TEXT NOT NULL,
    "theme_slug" TEXT NOT NULL,
    "origine" "origine_theme" NOT NULL,
    "source" TEXT,

    CONSTRAINT "lemme_themes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "signalements_theme" (
    "id" TEXT NOT NULL,
    "lemme_id" TEXT NOT NULL,
    "theme_slug" TEXT NOT NULL,
    "membre_id" TEXT,
    "le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "traite_le" TIMESTAMP(3),

    CONSTRAINT "signalements_theme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gestes_theme" (
    "id" TEXT NOT NULL,
    "type" "type_geste_theme" NOT NULL,
    "lemme_id" TEXT NOT NULL,
    "theme_slug" TEXT NOT NULL,
    "acteur_id" TEXT,
    "le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gestes_theme_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lemme_themes_theme_slug_idx" ON "lemme_themes"("theme_slug");

-- CreateIndex
CREATE UNIQUE INDEX "lemme_themes_lemme_id_theme_slug_key" ON "lemme_themes"("lemme_id", "theme_slug");

-- CreateIndex
CREATE INDEX "signalements_theme_lemme_id_theme_slug_idx" ON "signalements_theme"("lemme_id", "theme_slug");

-- CreateIndex
CREATE INDEX "signalements_theme_le_idx" ON "signalements_theme"("le");

-- CreateIndex
CREATE UNIQUE INDEX "signalements_theme_membre_id_lemme_id_theme_slug_key" ON "signalements_theme"("membre_id", "lemme_id", "theme_slug");

-- CreateIndex
CREATE INDEX "gestes_theme_lemme_id_idx" ON "gestes_theme"("lemme_id");

-- CreateIndex
CREATE INDEX "gestes_theme_le_idx" ON "gestes_theme"("le");

-- AddForeignKey
ALTER TABLE "lemme_themes" ADD CONSTRAINT "lemme_themes_lemme_id_fkey" FOREIGN KEY ("lemme_id") REFERENCES "lemmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lemme_themes" ADD CONSTRAINT "lemme_themes_theme_slug_fkey" FOREIGN KEY ("theme_slug") REFERENCES "themes"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signalements_theme" ADD CONSTRAINT "signalements_theme_lemme_id_fkey" FOREIGN KEY ("lemme_id") REFERENCES "lemmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signalements_theme" ADD CONSTRAINT "signalements_theme_theme_slug_fkey" FOREIGN KEY ("theme_slug") REFERENCES "themes"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signalements_theme" ADD CONSTRAINT "signalements_theme_membre_id_fkey" FOREIGN KEY ("membre_id") REFERENCES "membres"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gestes_theme" ADD CONSTRAINT "gestes_theme_lemme_id_fkey" FOREIGN KEY ("lemme_id") REFERENCES "lemmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gestes_theme" ADD CONSTRAINT "gestes_theme_theme_slug_fkey" FOREIGN KEY ("theme_slug") REFERENCES "themes"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gestes_theme" ADD CONSTRAINT "gestes_theme_acteur_id_fkey" FOREIGN KEY ("acteur_id") REFERENCES "membres"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Les 19 thèmes du pilote v2, dans l'ordre de l'écran.
INSERT INTO "themes" ("slug", "nom", "ordre") VALUES
    ('animaux', 'Animaux', 1),
    ('argent-et-commerce', 'Argent et commerce', 2),
    ('armee', 'Armée', 3),
    ('caractere-et-sentiments', 'Caractère et sentiments', 4),
    ('corps-et-sante', 'Corps et santé', 5),
    ('cuisine-et-nourriture', 'Cuisine et nourriture', 6),
    ('ecole', 'École', 7),
    ('famille-et-gens', 'Famille et gens', 8),
    ('ferme-et-campagne', 'Ferme et campagne', 9),
    ('religion-et-fetes', 'Religion et fêtes', 10),
    ('maison-et-objets', 'Maison et objets', 11),
    ('metiers-et-travail', 'Métiers et travail', 12),
    ('nature-et-meteo', 'Nature et météo', 13),
    ('nombres', 'Nombres', 14),
    ('plantes-et-jardin', 'Plantes et jardin', 15),
    ('sport-et-loisirs', 'Sport et loisirs', 16),
    ('temps-et-calendrier', 'Temps et calendrier', 17),
    ('transport', 'Transport', 18),
    ('vetements', 'Vêtements', 19);
