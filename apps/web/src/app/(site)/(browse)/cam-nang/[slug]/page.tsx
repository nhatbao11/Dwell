import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicPageMetadata } from '@/lib/seo';
import {
  getRelatedRentalGuides,
  getRentalGuideBySlug,
  getRentalGuides,
} from '@/features/guides/data/guides';
import { GuideDetailView } from '@/features/guides/GuideDetailView';

export const instant = false;

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getRentalGuides().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getRentalGuideBySlug(slug);
  if (!article) return { title: 'Dwell', robots: { index: false, follow: false } };
  return publicPageMetadata({
    title: article.seoTitle,
    description: article.description,
    path: `/cam-nang/${article.slug}`,
    image: article.heroImage.src,
    type: 'article',
  });
}

export default async function GuideDetailPage({ params }: GuidePageProps) {
  const { slug } = await params;
  const article = getRentalGuideBySlug(slug);
  if (!article) notFound();
  const relatedArticles = getRelatedRentalGuides(article.slug, 3);
  return <GuideDetailView article={article} relatedArticles={relatedArticles} />;
}
