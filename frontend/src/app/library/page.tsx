import type { Metadata } from 'next';
import { Library } from '@/views/Library';

export const metadata: Metadata = { title: 'Library' };

export default function Page() {
  return <Library />;
}
