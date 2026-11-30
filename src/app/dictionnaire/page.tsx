"use client";

import { DictionnaireAZ } from "@/components/dictionnaire-az";

// Le dictionnaire A-Z : le composant est dans src/components/dictionnaire-az.tsx, où
// `/themes/[slug]` le réutilise avec un filtre fixe (30/11/2026).
export default function DictionnairePage() {
  return <DictionnaireAZ />;
}
