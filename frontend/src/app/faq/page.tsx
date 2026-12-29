import type { Metadata } from 'next';
import { Faq } from '@/views/Faq';

export const metadata: Metadata = { title: 'FAQ' };

export default function Page() {
  return <Faq />;
}
