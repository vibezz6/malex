import type { Metadata } from "next";
import { MultistepPlayer } from "@/features/deltamu/MultistepPlayer";
import { getMultistepCatalogBySlug } from "@/features/deltamu/multistepRegistry";

interface MultistepSlugPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: MultistepSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = getMultistepCatalogBySlug(slug);
  return {
    title: item ? `${item.title} · Multi-Step` : "Multi-Step Practice",
  };
}

export default async function MultistepSlugPage({ params }: MultistepSlugPageProps) {
  const { slug } = await params;
  return <MultistepPlayer slug={slug} />;
}
