import type { Metadata } from 'next';
import { buildPaginatedMetadata } from '@/lib/seo';
import SearchPageClient from './SearchPageClient';

type PageProps = {
  searchParams: Promise<{ page?: string; q?: string }>;
};

/**
 * Generate SEO metadata for the search page with pagination support.
 * Canonical URLs point to page one and pagination gets prev/next links.
 */
export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const currentPage = params.page ? parseInt(params.page, 10) : 1;
  const query = params.q || '';
  const totalPages = 20;

  return buildPaginatedMetadata({
    title: query ? `Search: ${query}` : 'Search Courses',
    description: query
      ? `Search results for "${query}". Find courses across tailoring, baking, photography, and more.`
      : 'Search for courses across all categories. Learn practical skills from expert instructors.',
    basePath: '/search',
    currentPage,
    totalPages,
  });
}

export default function SearchPage() {
  return <SearchPageClient />;
}