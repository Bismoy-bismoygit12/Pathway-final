import type { Metadata } from 'next';
import { Emergency } from '@/views/Emergency';

export const metadata: Metadata = { title: 'Get help now' };

export default function Page() {
  return <Emergency />;
}
