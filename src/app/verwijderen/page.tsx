import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { DeletionForm } from "@/components/forms/DeletionForm";

export const metadata: Metadata = { title: "Gegevens laten verwijderen" };

export default function DeletionPage() {
  return (
    <PageShell eyebrow="Privacy" title="Gegevens laten verwijderen" intro="Wil je dat we je gegevens en foto verwijderen of je toestemming intrekken? Dien hier je verzoek in.">
      <div className="mx-auto max-w-xl"><DeletionForm /></div>
    </PageShell>
  );
}
