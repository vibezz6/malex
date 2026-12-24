import type { Metadata } from "next";
import { ClinicPlayer } from "@/features/deltamu/ClinicPlayer";
import { getClinicBySlug } from "@/features/deltamu/clinicRegistry";

interface ClinicSlugPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ClinicSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = getClinicBySlug(slug);
  return {
    title: item ? `${item.title} · Flaw Clinic` : "Algebraic Flaw Clinic",
  };
}

export default async function ClinicSlugPage({ params }: ClinicSlugPageProps) {
  const { slug } = await params;
  return <ClinicPlayer slug={slug} />;
}
