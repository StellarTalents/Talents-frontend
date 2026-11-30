import type { Metadata } from 'next';
import { buildPaginatedMetadata } from '@/lib/seo';
import CoursesPageClient from './CoursesPageClient';

type PageProps = {
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const currentPage = params.page ? parseInt(params.page, 10) : 1;
  return buildPaginatedMetadata({
    title: 'Browse Courses',
    description: 'Discover skills from expert instructors across Africa and beyond. Learn tailoring, makeup, baking, photography, hairstyling, and more.',
    basePath: '/courses',
    currentPage,
    totalPages: 50,
  });
}

export default function CoursesPage() {
  return <CoursesPageClient />;
}