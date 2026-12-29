import type { Metadata } from 'next';
import { ArticleDetail } from '@/views/ArticleDetail';

export const metadata: Metadata = { title: 'Article' };

export default function Page() {
  return <ArticleDetail />;
}
